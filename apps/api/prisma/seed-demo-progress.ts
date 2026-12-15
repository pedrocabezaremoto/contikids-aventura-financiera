import { GAME_RULES, scoreCompletedQuiz } from '@contikids/shared';
import type { Prisma } from '@prisma/client';
import type { DemoStudent, ModuleCode } from './seed-data';

type Db = Prisma.TransactionClient;
type Question = Prisma.QuestionGetPayload<{ include: { options: true } }>;

function demoAnswers(question: Question, hitOn: number) {
  const tries = hitOn || GAME_RULES.maxTriesPerQuestion;
  return Array.from({ length: tries }, (_, index) => {
    const tryNumber = index + 1;
    const isCorrect = tryNumber === hitOn;
    const answer = { questionId: question.id, tryNumber, isCorrect, timeSeconds: 8 };
    if (question.kind === 'single_choice') {
      const option = question.options.find((o) => o.isCorrect === isCorrect);
      if (!option) throw new Error('Falta una opción para la respuesta demo');
      return { ...answer, selectedOptionId: option.id };
    }
    if (question.kind !== 'classify') throw new Error('Tipo de pregunta demo desconocido');
    const { items, buckets } = question.payload as {
      items: { bucket: number }[];
      buckets: string[];
    };
    const freeAnswer = items.map(({ bucket }, i) =>
      !isCorrect && i === 0 ? (bucket + 1) % buckets.length : bucket,
    );
    return { ...answer, freeAnswer };
  });
}

async function seedAttempt(
  db: Db,
  ids: { studentId: number; moduleId: number },
  type: 'QUIZ' | 'EXAM',
  hits: number[],
  startedAt: Date,
) {
  const quiz = await db.quiz.findUniqueOrThrow({
    where: { moduleId_type: { moduleId: ids.moduleId, type } },
    include: {
      questions: {
        where: { order: { lte: hits.length } },
        orderBy: { order: 'asc' },
        include: { options: { orderBy: { order: 'asc' } } },
      },
    },
  });
  if (quiz.questions.length !== hits.length) throw new Error('Faltan preguntas de M1 para la demo');
  const groups = quiz.questions.map((q) => {
    const hit = hits[q.order - 1];
    if (hit === undefined) throw new Error('La actividad demo no coincide con el contenido de M1');
    return demoAnswers(q, hit);
  });
  const { score, stars, correctCount, timeSecs } = scoreCompletedQuiz(groups);
  const finishedAt = new Date(startedAt.getTime() + timeSecs * 1000);
  const passed =
    type === 'QUIZ'
      ? null
      : score >= (await db.systemSettings.findUniqueOrThrow({ where: { id: 1 } })).minPassingScore;
  await db.attempt.create({
    data: {
      studentId: ids.studentId,
      quizId: quiz.id,
      startedAt,
      finishedAt,
      passed,
      stars,
      score,
      answers: { createMany: { data: groups.flat() } },
    },
  });
  const progress = {
    bestScore: score,
    bestStars: stars,
    attempts: 1,
    timeSecs,
    status: passed === false ? ('IN_PROGRESS' as const) : ('COMPLETED' as const),
  };
  await db.submoduleProgress.create({ data: { ...ids, type, ...progress } });
  return { score, passed, correctCount, finishedAt };
}

async function resetProgress(db: Db, studentId: number) {
  const where = { studentId };
  await db.attemptAnswer.deleteMany({ where: { attempt: where } });
  await db.attempt.deleteMany({ where });
  await db.studentBadge.deleteMany({ where });
  await db.rewardGrant.deleteMany({
    where: {
      ...where,
      NOT: [{ key: { startsWith: 'JOURNAL:' } }, { key: { startsWith: 'LEDGER:' } }],
    },
  });
  await db.submoduleProgress.deleteMany({ where });
  await db.moduleProgress.deleteMany({ where });
}

type WithActivity = Prisma.StudentGetPayload<{ include: { _count: true } }>;

export function canInitialize(student: WithActivity, demo: DemoStudent) {
  const pristineBalance =
    (student.coins === 0 && student.xp === 0) ||
    (student.coins === demo.legacy[0] && student.xp === demo.legacy[1]);
  return pristineBalance && !student.totalPlaySecs && !Object.values(student._count).some(Boolean);
}

/** En la misma transacción que bloquea la fila del alumno de DEMO-5A. */
export async function seedDemoProgress(
  db: Db,
  studentId: number,
  demo: DemoStudent,
  modules: Record<ModuleCode, number>,
  reset: boolean,
) {
  const student = await db.student.findUniqueOrThrow({
    where: { id: studentId },
    include: { _count: true },
  });
  if (reset) await resetProgress(db, studentId);
  else if (!canInitialize(student, demo)) return;

  const ids = { studentId, moduleId: modules.M1 };
  const grants: Prisma.RewardGrantCreateManyInput[] = [];
  if (demo.lesson) {
    // Fechas relativas a la primera siembra, en el mismo orden que el historial de juego.
    let at = new Date(Date.now() - 3600_000);
    let percent: number = GAME_RULES.modulePercent.lesson;
    let bestScore: number | null = null;
    await db.submoduleProgress.create({
      data: { ...ids, type: 'LESSON', status: 'COMPLETED', timeSecs: 60 },
    });
    grants.push({ studentId, key: 'LESSON:M1', xp: GAME_RULES.xp.lesson, coins: 0, createdAt: at });
    if (demo.quiz) {
      const quiz = await seedAttempt(db, ids, 'QUIZ', demo.quiz, at);
      at = quiz.finishedAt;
      percent = GAME_RULES.modulePercent.quiz;
      grants.push({
        studentId,
        key: 'QUIZ:M1',
        xp: GAME_RULES.xp.quiz,
        coins: quiz.correctCount * GAME_RULES.coins.quizPerCorrect,
        createdAt: at,
      });
    }
    if (demo.exam) {
      const exam = await seedAttempt(db, ids, 'EXAM', demo.exam, at);
      if (exam.passed) {
        percent = GAME_RULES.modulePercent.exam;
        bestScore = exam.score;
        grants.push({
          studentId,
          key: 'EXAM:M1',
          xp: GAME_RULES.xp.exam,
          coins: GAME_RULES.coins.examPassBonus,
          createdAt: exam.finishedAt,
        });
        const badge = await db.badge.findUniqueOrThrow({ where: { moduleId: modules.M1 } });
        await db.studentBadge.create({
          data: { studentId, badgeId: badge.id, earnedAt: exam.finishedAt },
        });
        await db.moduleProgress.create({
          data: { studentId, moduleId: modules.M2, status: 'IN_PROGRESS' },
        });
        await db.submoduleProgress.create({
          data: { studentId, moduleId: modules.M2, type: 'LESSON', status: 'IN_PROGRESS' },
        });
      }
    } else {
      await db.submoduleProgress.create({
        data: { ...ids, type: demo.quiz ? 'EXAM' : 'QUIZ', status: 'IN_PROGRESS' },
      });
    }
    await db.moduleProgress.create({
      data: {
        ...ids,
        percent,
        bestScore,
        status: bestScore === null ? 'IN_PROGRESS' : 'COMPLETED',
      },
    });
    await db.rewardGrant.createMany({ data: grants });
  }
  // El reinicio de M1 conserva los asientos del Diario y sus premios.
  const totals = await db.rewardGrant.aggregate({
    where: { studentId },
    _sum: { coins: true, xp: true },
  });
  await db.student.update({
    where: { id: studentId },
    data: { coins: totals._sum.coins ?? 0, xp: totals._sum.xp ?? 0 },
  });
}
