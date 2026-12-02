/**
 * Seed idempotente de CONTIKIDS: correrlo varias veces NO duplica nada.
 *
 * - Modelos con clave única → upsert.
 * - Desde §8 v1.2, Lesson / ContentBlock / Quiz / Question también usan upsert por su
 *   clave única. Desde v1.3 AnswerOption también: (pregunta, order).
 * - Los PIN de demo se generan al crear cada alumno y se imprimen SOLO en consola.
 *   Con SEED_RESET_DEMO_PINS=1 se regeneran.
 */
import { canInitialize, seedDemoProgress } from './seed-demo-progress';
import { randomInt } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import {
  ACCOUNTS,
  DEMO_SECTION,
  DEMO_STUDENTS,
  LEMONADE_SCENARIO,
  LESSONS,
  MODULES,
  QUIZZES,
  type ModuleCode,
} from './seed-data';

const prisma = new PrismaClient();

const newPin = () => randomInt(0, 10_000).toString().padStart(4, '0');

async function seedSettings() {
  // Solo crea los valores por defecto; no pisa lo que el docente cambie después.
  await prisma.systemSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

async function seedModules(): Promise<Record<ModuleCode, number>> {
  const ids = {} as Record<ModuleCode, number>;
  for (const m of MODULES) {
    const mod = await prisma.learningModule.upsert({
      where: { code: m.code },
      update: { title: m.title, color: m.color, order: m.order },
      create: { code: m.code, title: m.title, color: m.color, order: m.order },
    });
    ids[m.code] = mod.id;

    const badge = {
      name: m.badge,
      imagePath: `/badges/${m.code.toLowerCase()}.webp`, // TODO diseño: arte de cada medalla
    };
    await prisma.badge.upsert({
      where: { moduleId: mod.id },
      update: badge,
      create: { ...badge, moduleId: mod.id },
    });
  }
  return ids;
}

async function seedLessons(moduleIds: Record<ModuleCode, number>) {
  for (const l of LESSONS) {
    const moduleId = moduleIds[l.module];
    const lesson = await prisma.lesson.upsert({
      where: { moduleId_order: { moduleId, order: l.order } },
      update: { title: l.title },
      create: { moduleId, order: l.order, title: l.title },
    });

    for (const [i, b] of l.blocks.entries()) {
      const order = i + 1;
      await prisma.contentBlock.upsert({
        where: { lessonId_order: { lessonId: lesson.id, order } },
        update: { kind: b.kind, text: b.text },
        create: { lessonId: lesson.id, order, kind: b.kind, text: b.text },
      });
    }
    await prisma.contentBlock.deleteMany({
      where: { lessonId: lesson.id, order: { gt: l.blocks.length } },
    });
  }
}

async function seedQuizzes(moduleIds: Record<ModuleCode, number>) {
  for (const q of QUIZZES) {
    const moduleId = moduleIds[q.module];
    const quiz = await prisma.quiz.upsert({
      where: { moduleId_type: { moduleId, type: q.type } },
      update: { title: q.title },
      create: { moduleId, type: q.type, title: q.title },
    });

    for (const qs of q.questions) {
      const data = {
        kind: qs.kind,
        prompt: qs.prompt,
        hint: qs.hint,
        explanation: qs.explanation,
        payload: qs.payload ? (qs.payload as Prisma.InputJsonValue) : Prisma.JsonNull,
      };
      const question = await prisma.question.upsert({
        where: { quizId_order: { quizId: quiz.id, order: qs.order } },
        update: data,
        create: { ...data, quizId: quiz.id, order: qs.order },
      });

      // Desde §8 v1.3 AnswerOption tiene clave única (questionId, order): upsert como el resto.
      // Si Contenido recorta las opciones de una pregunta, las sobrantes (order > N) se borran.
      const options = qs.options ?? [];
      for (const [i, opt] of options.entries()) {
        const order = i + 1;
        await prisma.answerOption.upsert({
          where: { questionId_order: { questionId: question.id, order } },
          update: { text: opt.text, isCorrect: opt.isCorrect },
          create: { questionId: question.id, order, text: opt.text, isCorrect: opt.isCorrect },
        });
      }
      await prisma.answerOption.deleteMany({
        where: { questionId: question.id, order: { gt: options.length } },
      });
    }
    // Una pregunta retirada puede formar parte de un intento ya registrado.
    const obsolete = { quizId: quiz.id, order: { notIn: q.questions.map((item) => item.order) } };
    await prisma.$transaction(async (tx) => {
      const unused = await tx.question.findMany({
        where: { ...obsolete, answers: { none: {} } },
        select: { id: true },
      });
      const ids = unused.map((question) => question.id);
      await tx.answerOption.deleteMany({ where: { questionId: { in: ids } } });
      await tx.question.deleteMany({ where: { id: { in: ids }, answers: { none: {} } } });
      const kept = await tx.question.count({ where: obsolete });
      if (kept)
        console.warn(`Se conservan ${kept} preguntas retiradas con historial en ${q.title}.`);
    });
  }
}

async function seedAccounts() {
  for (const a of ACCOUNTS) {
    await prisma.ledgerAccount.upsert({
      where: { code: a.code },
      update: { name: a.name, type: a.type, nature: a.nature },
      create: { ...a },
    });
  }
}

async function seedLemonadeScenario(moduleIds: Record<ModuleCode, number>) {
  const s = LEMONADE_SCENARIO;
  const scenario = await prisma.scenario.upsert({
    where: { code: s.code },
    update: { title: s.title, description: s.description, moduleId: moduleIds[s.module] },
    create: {
      code: s.code,
      title: s.title,
      description: s.description,
      moduleId: moduleIds[s.module],
    },
  });

  for (const ex of s.exercises) {
    const data = {
      dayLabel: ex.dayLabel,
      statement: ex.statement,
      hint: ex.hint,
      solution: ex.solution as unknown as Prisma.InputJsonValue,
    };
    await prisma.practiceExercise.upsert({
      where: { scenarioId_order: { scenarioId: scenario.id, order: ex.order } },
      update: data,
      create: { ...data, scenarioId: scenario.id, order: ex.order },
    });
  }
}

async function seedDemo(moduleIds: Record<ModuleCode, number>) {
  const email = process.env.SEED_TEACHER_EMAIL ?? 'docente@contikids.test';
  const password = process.env.SEED_TEACHER_PASSWORD;
  if (!password) throw new Error('Falta SEED_TEACHER_PASSWORD en .env');
  const resetPins = process.env.SEED_RESET_DEMO_PINS === '1';

  const existingTeacher = await prisma.teacher.findUnique({ where: { email } });
  const teacher =
    existingTeacher ??
    (await prisma.teacher.create({
      data: { email, fullName: 'Docente Demo', passwordHash: await argon2.hash(password) },
    }));
  console.log(
    `  Docente: ${email} (${existingTeacher ? 'ya existía' : 'creado'}; contraseña = SEED_TEACHER_PASSWORD del .env)`,
  );

  const section = await prisma.section.upsert({
    where: { code: DEMO_SECTION.code },
    update: {
      grade: DEMO_SECTION.grade,
      schoolTerm: DEMO_SECTION.schoolTerm,
      teacherId: teacher.id,
    },
    create: { ...DEMO_SECTION, teacherId: teacher.id },
  });

  const reset = process.env.SEED_RESET_DEMO_PROGRESS === '1';
  const roster = await prisma.student.findMany({
    where: { username: { in: DEMO_STUDENTS.map((s) => s.username) } },
    include: { _count: true },
  });
  // Paola empieza desde cero. Si ya jugó, conservar su historial y reservar otra demo.
  // Camila sigue siendo el perfil avanzado del Diario.
  const starter = DEMO_STUDENTS.filter((s) => s.username !== 'camila_s')
    // Preferir otro perfil de Prueba para conservar el ejemplo con solo la Lección.
    .sort((a, b) => Number(a.lesson) - Number(b.lesson) || Number(!!b.exam) - Number(!!a.exam))
    .find((s) => {
      const existing = roster.find((student) => student.username === s.username);
      return (
        !existing || (existing.sectionId === section.id && (reset || canInitialize(existing, s)))
      );
    });
  console.log(`  Sección ${section.code} — PIN de los alumnos demo (solo se muestran aquí):`);
  for (const s of DEMO_STUDENTS) {
    const message = await prisma.$transaction(async (tx) => {
      // Serializa incluso la creación inicial, cuando todavía no hay fila para bloquear.
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${s.username}))`;
      await tx.$queryRaw`SELECT id FROM "Student" WHERE username = ${s.username} FOR UPDATE`;
      const existing = await tx.student.findUnique({ where: { username: s.username } });
      if (existing && existing.sectionId !== section.id) {
        return `${s.username}: pertenece a otra sección; se conserva`;
      }
      const pin = !existing || resetPins ? newPin() : undefined;
      const base = {
        fullName: s.fullName,
        age: s.age,
        avatarColor: s.avatarColor,
        sectionId: section.id,
      };
      const pinHash = pin ? await argon2.hash(pin) : undefined;
      const student = existing
        ? await tx.student.update({
            where: { id: existing.id },
            data: { ...base, ...(pinHash && { pinHash, failedPinCount: 0, lockedUntil: null }) },
          })
        : await tx.student.create({ data: { ...base, username: s.username, pinHash: pinHash! } });
      // Las instalaciones anteriores podían reservar a Andrés como alumno inicial.
      const keepPreviousStarter = !reset && s.username === 'andres_m' && existing?.xp === 0;
      await seedDemoProgress(
        tx,
        student.id,
        s.username === starter?.username || keepPreviousStarter ? { ...s, lesson: false } : s,
        moduleIds,
        reset,
      );
      return pin
        ? `${s.username.padEnd(10)} PIN ${pin}`
        : `${s.username.padEnd(10)} ya existía (PIN sin cambios)`;
    });
    console.log('    ' + message);
  }
}

async function main() {
  console.log('Seed CONTIKIDS…');
  await seedSettings();
  const moduleIds = await seedModules();
  await seedLessons(moduleIds);
  await seedQuizzes(moduleIds);
  await seedAccounts();
  await seedLemonadeScenario(moduleIds);
  await seedDemo(moduleIds);

  const counts = {
    módulos: await prisma.learningModule.count(),
    medallas: await prisma.badge.count(),
    lecciones: await prisma.lesson.count(),
    bloques: await prisma.contentBlock.count(),
    quizzes: await prisma.quiz.count(),
    preguntas: await prisma.question.count(),
    opciones: await prisma.answerOption.count(),
    cuentas: await prisma.ledgerAccount.count(),
    escenarios: await prisma.scenario.count(),
    ejercicios: await prisma.practiceExercise.count(),
    docentes: await prisma.teacher.count(),
    secciones: await prisma.section.count(),
    alumnos: await prisma.student.count(),
  };
  console.log('Totales:', counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
