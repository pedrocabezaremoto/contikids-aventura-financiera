import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { GAME_RULES } from '@contikids/shared';
import { assertTestDatabase } from './test-db-guard';
import { createTestPrisma, truncateAll } from './test-db';

// Dos ejecuciones completas del seed con Argon2 y PostgreSQL por caso.
jest.setTimeout(30_000);

const db = createTestPrisma();
const seedPassword = randomUUID();
function seed(reset = false) {
  const run = spawnSync('pnpm', ['db:seed'], {
    cwd: path.resolve(__dirname, '../..'),
    env: {
      ...process.env,
      DATABASE_URL: assertTestDatabase(process.env.TEST_DATABASE_URL),
      SEED_TEACHER_EMAIL: 'seed@example.test',
      SEED_TEACHER_PASSWORD: seedPassword,
      SEED_RESET_DEMO_PINS: '0',
      SEED_RESET_DEMO_PROGRESS: reset ? '1' : '0',
    },
    encoding: 'utf8',
  });
  // La salida normal del seed contiene los PIN nuevos. Nunca incluirla en los errores de Jest.
  if (run.status !== 0) throw new Error('Falló el seed en contikids_test: ' + run.stderr);
  return run.stderr;
}

function snapshot() {
  return db.student.findMany({
    orderBy: { username: 'asc' },
    include: {
      moduleProgress: { orderBy: { id: 'asc' } },
      submoduleProg: { orderBy: { id: 'asc' } },
      rewards: { orderBy: { id: 'asc' } },
      badges: { orderBy: { badgeId: 'asc' } },
      attempts: { orderBy: { id: 'asc' }, include: { answers: { orderBy: { id: 'asc' } } } },
    },
  });
}

beforeEach(() => truncateAll(db));
afterAll(() => db.$disconnect());

it('siembra los seis perfiles, califica con las reglas del juego y conserva todo al repetir', async () => {
  seed();
  const modules = await db.learningModule.findMany({ orderBy: { order: 'asc' } });
  const moduleId = modules[0]!.id;
  const quizzes = await db.quiz.findMany({
    where: { moduleId },
    include: { _count: { select: { questions: true } } },
  });
  expect(Object.fromEntries(quizzes.map((q) => [q.type, q._count.questions]))).toEqual({
    QUIZ: 5,
    EXAM: 6,
  });
  const students = await snapshot();
  expect(students).toHaveLength(6);
  expect(
    students.map((s) => [
      s.username,
      s.moduleProgress.find((m) => m.moduleId === moduleId)?.percent ?? 0,
      s.xp,
      s.coins,
      s.badges.length,
    ]),
  ).toEqual([
    ['andres_m', 66, 50, 5, 0],
    ['camila_s', 100, 100, 10, 1],
    ['diego_r', 66, 50, 4, 0],
    ['gabriel_l', 100, 100, 10, 1],
    ['luisa_p', 33, 20, 0, 0],
    ['paola_v', 0, 0, 0, 0],
  ]);
  for (const s of students) {
    expect(s.xp).toBe(s.rewards.reduce((n, r) => n + r.xp, 0));
    expect(s.coins).toBe(s.rewards.reduce((n, r) => n + r.coins, 0));
    for (const attempt of s.attempts) {
      const type = quizzes.find((q) => q.id === attempt.quizId)!.type;
      const sub = s.submoduleProg.find((p) => p.moduleId === moduleId && p.type === type)!;
      const hits = attempt.answers.filter((a) => a.isCorrect);
      const count = new Set(attempt.answers.map((a) => a.questionId)).size;
      expect(count).toBe(type === 'QUIZ' ? 5 : 6);
      const first = hits.filter((a) => a.tryNumber === 1).length;
      const points =
        first * GAME_RULES.points.firstTry + (hits.length - first) * GAME_RULES.points.secondTry;
      expect(attempt.score).toBe(Math.round((100 * points) / count));
      expect(attempt.stars).toBe(
        first === count
          ? 3
          : (count - first) / count <= GAME_RULES.stars.twoStarsMaxHintRatio
            ? 2
            : 1,
      );
      expect(sub).toMatchObject({
        bestScore: attempt.score,
        bestStars: attempt.stars,
        attempts: 1,
      });
      if (type === 'EXAM') expect(!!s.badges.length).toBe(attempt.passed);
    }
  }
  // Un intento real abierto y un PIN cambiado deben sobrevivir incluso sin haber ganado premios.
  await db.student.update({
    where: { username: 'paola_v' },
    data: {
      pinHash: randomUUID(),
      attempts: { create: { quizId: quizzes[0]!.id } },
    },
  });
  const before = await snapshot();
  seed();
  expect(JSON.stringify(await snapshot()) === JSON.stringify(before)).toBe(true);
});

it('actualiza saldos del seed antiguo, respeta una sección ajena y conserva preguntas con historial', async () => {
  const teacher = await db.teacher.create({
    data: { fullName: 'Demo', email: 'seed@example.test', passwordHash: 'test' },
  });
  const createSection = (code: string) =>
    db.section.create({ data: { code, grade: '5', schoolTerm: '2026', teacherId: teacher.id } });
  const demo = await createSection('DEMO-5A');
  const other = await createSection('OTRA');
  const student = { fullName: 'Demo', age: 10, avatarColor: '#fff', pinHash: randomUUID() };
  await db.student.createMany({
    data: [
      { ...student, username: 'luisa_p', sectionId: demo.id, coins: 12, xp: 120 },
      { ...student, username: 'andres_m', sectionId: demo.id, coins: 5, xp: 70 },
      { ...student, username: 'otro', sectionId: other.id, coins: 15, xp: 30 },
    ],
  });
  seed();
  expect(await db.student.findUniqueOrThrow({ where: { username: 'luisa_p' } })).toMatchObject({
    xp: 20,
    coins: 0,
  });
  expect(await db.student.findUniqueOrThrow({ where: { username: 'andres_m' } })).toMatchObject({
    xp: 70,
    coins: 5,
  });
  expect(await db.student.findUniqueOrThrow({ where: { username: 'camila_s' } })).toMatchObject({
    xp: 100,
    coins: 10,
  });
  const outside = await db.student.findUniqueOrThrow({ where: { username: 'otro' } });
  const quiz = await db.quiz.findFirstOrThrow({ where: { type: 'QUIZ' } });
  const obsolete = {
    quizId: quiz.id,
    kind: 'single_choice',
    prompt: 'Anterior',
    hint: 'H',
    explanation: 'E',
  };
  const answered = await db.question.create({ data: { ...obsolete, order: 7 } });
  await db.question.create({
    data: {
      ...obsolete,
      order: 8,
      options: { create: { order: 1, text: 'Antes', isCorrect: true } },
    },
  });
  const outsideAttempt = await db.attempt.create({
    data: {
      studentId: outside.id,
      quizId: quiz.id,
      answers: {
        create: { questionId: answered.id, tryNumber: 1, isCorrect: true, timeSeconds: 2 },
      },
    },
  });
  const lesson = await db.lesson.findFirstOrThrow();
  await db.contentBlock.create({
    data: { lessonId: lesson.id, kind: 'text', order: 99, text: 'Sobrante' },
  });
  const journalStudent = await db.student.findUniqueOrThrow({ where: { username: 'camila_s' } });
  const exercise = await db.practiceExercise.findFirstOrThrow();
  const entry = await db.journalEntry.create({
    data: { studentId: journalStudent.id, exerciseId: exercise.id },
  });
  await db.rewardGrant.create({
    data: {
      studentId: journalStudent.id,
      key: 'JOURNAL:' + exercise.id,
      xp: GAME_RULES.journalEntryXp,
    },
  });
  expect(seed(true)).toContain('preguntas retiradas con historial');
  expect(await db.student.findUniqueOrThrow({ where: { username: 'andres_m' } })).toMatchObject({
    xp: 50,
    coins: 5,
    pinHash: student.pinHash,
  });
  expect(await db.student.findUniqueOrThrow({ where: { username: 'luisa_p' } })).toMatchObject({
    xp: 20,
    coins: 0,
    pinHash: student.pinHash,
  });
  expect(await db.journalEntry.findUnique({ where: { id: entry.id } })).toEqual(entry);
  expect(await db.student.findUniqueOrThrow({ where: { id: journalStudent.id } })).toMatchObject({
    xp: 100 + GAME_RULES.journalEntryXp,
  });
  expect(await db.student.findUniqueOrThrow({ where: { id: outside.id } })).toEqual(outside);
  expect(
    await db.attemptAnswer.count({
      where: { attemptId: outsideAttempt.id, questionId: answered.id },
    }),
  ).toBe(1);
  expect(await db.question.count({ where: { ...obsolete, order: 8 } })).toBe(0);
  expect(await db.contentBlock.count({ where: { order: 99 } })).toBe(0);
});
