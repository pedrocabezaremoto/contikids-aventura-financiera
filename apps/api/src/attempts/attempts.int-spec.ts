import { randomUUID } from 'node:crypto';
import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { QuizDetail, ModuleDetail, ExamResult } from '@contikids/shared';
import type { Prisma } from '@prisma/client';
import { QUIZZES } from '../../prisma/seed-data';
import { TokensService } from '../auth/tokens.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createTestPrisma, truncateAll } from '../testing/test-db';
import { AttemptsModule } from './attempts.module';

const db = createTestPrisma();
let app: INestApplication;
let base: string, token: string;
let studentId: number, moduleId: number, quizId: number, examId: number;
let questions: { id: number; right: number; wrong: number }[];

beforeAll(async () => {
  const module = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [
          () => ({
            JWT_ACCESS_SECRET: randomUUID(),
            JWT_REFRESH_SECRET: randomUUID(),
          }),
        ],
      }),
      PrismaModule,
      AttemptsModule,
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  app = module.createNestApplication();
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(0, '127.0.0.1');
  base = (await app.getUrl()) + '/v1';
});
afterAll(async () => {
  await app?.close();
  await db.$disconnect();
});
beforeEach(async () => {
  await truncateAll(db);
  const teacher = await db.teacher.create({
    data: { fullName: 'Docente', email: 'quiz@example.test', passwordHash: 'x' },
  });
  const section = await db.section.create({
    data: { teacherId: teacher.id, code: 'TEST', grade: '5', schoolTerm: '2026' },
  });
  const student = await db.student.create({
    data: {
      sectionId: section.id,
      username: 'test',
      fullName: 'Estudiante',
      pinHash: 'x',
      age: 10,
      avatarColor: '#fff',
      xp: 20,
    },
  });
  studentId = student.id;
  token = await app.get(TokensService).signAccess({ sub: studentId, role: 'STUDENT' });
  const module = await db.learningModule.create({
    data: { order: 1, code: 'M1', title: 'M1', color: '#fff' },
  });
  moduleId = module.id;
  const seed = QUIZZES[0]!;
  const quiz = await db.quiz.create({
    data: {
      moduleId,
      type: 'QUIZ',
      title: seed.title,
      questions: {
        create: seed.questions
          .map((q) => ({
            order: q.order,
            kind: q.kind,
            prompt: q.prompt,
            hint: q.hint,
            explanation: q.explanation,
            payload: q.payload as Prisma.InputJsonValue,
            options: { create: q.options!.map((o, i) => ({ ...o, order: i + 1 })).reverse() },
          }))
          .reverse(),
      },
    },
    include: { questions: { orderBy: { order: 'asc' }, include: { options: true } } },
  });
  quizId = quiz.id;
  questions = quiz.questions.map((q) => ({
    id: q.id,
    right: q.options.find((o) => o.isCorrect)!.id,
    wrong: q.options.find((o) => !o.isCorrect)!.id,
  }));
  examId = (await db.quiz.create({ data: { moduleId, type: 'EXAM', title: 'Prueba' } })).id;
  await db.submoduleProgress.createMany({
    data: [
      { moduleId, studentId, type: 'LESSON', status: 'COMPLETED' },
      { moduleId, studentId, type: 'QUIZ', status: 'IN_PROGRESS' },
    ],
  });
});

function request(path: string, method = 'GET', body?: unknown, auth = token) {
  return fetch(base + path, {
    method,
    headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function start(activityId = quizId) {
  const response = await request(`/quizzes/${activityId}/attempts`, 'POST');
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: number }).id;
}
function answer(id: number, index: number, right: boolean, expectedTry?: number) {
  const q = questions[index]!;
  return request(`/attempts/${id}/answers`, 'POST', {
    questionId: q.id,
    optionId: right ? q.right : q.wrong,
    timeSeconds: 700,
    expectedTry,
  });
}
function finish(id: number) {
  return request(`/attempts/${id}/finish`, 'POST');
}

it('ordena preguntas y opciones del seed y exige rol, propiedad y acceso en las cuatro rutas', async () => {
  const detail = (await (await request(`/quizzes/${quizId}`)).json()) as QuizDetail;
  expect(detail.questions.map((q) => q.prompt)).toEqual(QUIZZES[0]!.questions.map((q) => q.prompt));
  expect(detail.questions[0]!.options.map((o) => o.text)).toEqual(
    QUIZZES[0]!.questions[0]!.options!.map((o) => o.text),
  );
  const id = await start();
  const teacher = await app.get(TokensService).signAccess({ sub: studentId, role: 'TEACHER' });
  const other = await app.get(TokensService).signAccess({ sub: studentId + 1, role: 'STUDENT' });
  const body = { questionId: questions[0]!.id, optionId: questions[0]!.right, timeSeconds: 0 };
  await db.submoduleProgress.updateMany({
    where: { type: 'LESSON' },
    data: { status: 'IN_PROGRESS' },
  });
  for (const [path, method, data] of [
    [`/quizzes/${quizId}`, 'GET', undefined],
    [`/quizzes/${quizId}/attempts`, 'POST', undefined],
    [`/attempts/${id}/answers`, 'POST', body],
    [`/attempts/${id}/finish`, 'POST', undefined],
  ] as const) {
    expect((await request(path, method, data, '')).status).toBe(401);
    expect((await request(path, method, data, teacher)).status).toBe(403);
    if (path.startsWith('/attempts/'))
      expect((await request(path, method, data, other)).status).toBe(404);
    const locked = await request(path, method, data);
    expect(locked.status).toBe(403);
    expect(await locked.json()).toMatchObject({ code: 'CONTENT_LOCKED' });
  }
  for (const [path, method] of [
    [`/quizzes/${examId}`, 'GET'],
    [`/quizzes/${examId}/attempts`, 'POST'],
  ]) {
    const res = await request(path!, method);
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'CONTENT_LOCKED' });
  }
});

it('rechaza módulo cerrado, opciones ajenas y respuestas incompletas sin consumir el intento', async () => {
  const locked = await db.learningModule.create({
    data: {
      code: 'M2',
      title: 'M2',
      order: 2,
      color: '#fff',
      quizzes: { create: { title: 'M2', type: 'QUIZ' } },
    },
    include: { quizzes: true },
  });
  expect((await request(`/quizzes/${locked.quizzes[0]!.id}`)).status).toBe(403);
  const id = await start();
  for (const fields of [
    {},
    { optionId: questions[1]!.right },
    { questionId: 999, optionId: 1 },
    { optionId: questions[0]!.right, timeSeconds: -1 },
  ]) {
    const res = await request(`/attempts/${id}/answers`, 'POST', {
      questionId: questions[0]!.id,
      timeSeconds: 5,
      ...fields,
    });
    expect(res.status).toBe(400);
  }
  expect(await db.attemptAnswer.count()).toBe(0);
  expect((await finish(id)).status).toBe(409);
});

it('devuelve pista, admite el reenvío de red, explica el segundo fallo y cierra solo una vez', async () => {
  const id = await start();
  const first = await Promise.all([answer(id, 0, false, 1), answer(id, 0, false, 1)]);
  for (const res of first)
    expect(await res.json()).toEqual({
      correct: false,
      tryNumber: 1,
      questionDone: false,
      hint: QUIZZES[0]!.questions[0]!.hint,
    });
  expect((await finish(id)).status).toBe(409);
  const retry = await answer(id, 0, true, 2);
  expect(await retry.json()).toMatchObject({
    correct: true,
    tryNumber: 2,
    questionDone: true,
    result: expect.any(String),
  });
  expect((await answer(id, 1, false)).status).toBe(200);
  expect((await finish(id)).status).toBe(409);
  expect(await (await answer(id, 1, false)).json()).toMatchObject({
    correct: false,
    questionDone: true,
    tryNumber: 2,
    correctOptionId: questions[1]!.right,
    explanation: QUIZZES[0]!.questions[1]!.explanation,
  });
  expect((await answer(id, 1, true)).status).toBe(409);
  for (let i = 2; i < questions.length; i++) expect((await answer(id, i, true)).status).toBe(200);
  const responses = await Promise.all([finish(id), finish(id)]);
  expect(responses.map((r) => r.status)).toEqual([200, 200]);
  expect(await Promise.all(responses.map((r) => r.json()))).toEqual(
    expect.arrayContaining([
      { score: 70, stars: 1, coinsAwarded: 4, xpAwarded: 30 },
      { score: 70, stars: 1, coinsAwarded: 0, xpAwarded: 0 },
    ]),
  );
  expect((await answer(id, 0, true, 2)).status).toBe(409);
  expect(await db.attemptAnswer.count()).toBe(7);
  expect(await db.attempt.findUniqueOrThrow({ where: { id } })).toMatchObject({
    finishedAt: expect.any(Date),
    score: 70,
    stars: 1,
  });
  expect(await db.submoduleProgress.findFirstOrThrow({ where: { type: 'QUIZ' } })).toMatchObject({
    status: 'COMPLETED',
    attempts: 1,
    bestScore: 70,
    bestStars: 1,
    timeSecs: 4200,
  });
  expect(await db.submoduleProgress.findFirstOrThrow({ where: { type: 'EXAM' } })).toMatchObject({
    status: 'IN_PROGRESS',
  });
  expect(await db.moduleProgress.findFirstOrThrow()).toMatchObject({ percent: 66 });
  expect(await db.student.findFirstOrThrow()).toMatchObject({ xp: 50, coins: 4 });
  expect(await db.rewardGrant.findMany()).toMatchObject([{ key: 'QUIZ:M1', xp: 30, coins: 4 }]);
});

it('abre la Prueba con cero aciertos y conserva las mejores marcas y el avance en repasos concurrentes', async () => {
  async function play(right: boolean) {
    const id = await start();
    for (const index of questions.keys()) {
      if (!right) await answer(id, index, false);
      expect((await answer(id, index, right)).status).toBe(200);
    }
    return id;
  }
  const first = await finish(await play(false));
  expect(await first.json()).toMatchObject({ score: 0, stars: 1, xpAwarded: 30, coinsAwarded: 0 });
  const map = (await (await request('/modules/m1')).json()) as ModuleDetail;
  expect(map.module.percent).toBe(66);
  expect(map.submodules[2]).toMatchObject({ type: 'EXAM', status: 'IN_PROGRESS' });
  await db.moduleProgress.updateMany({ data: { status: 'COMPLETED', percent: 100 } });
  await db.submoduleProgress.updateMany({ where: { type: 'EXAM' }, data: { status: 'COMPLETED' } });
  const reviews = await Promise.all([play(true), play(false)]);
  for (const r of await Promise.all(reviews.map(finish)))
    expect(await r.json()).toMatchObject({ xpAwarded: 0, coinsAwarded: 0 });
  expect(await db.rewardGrant.count()).toBe(1);
  expect(await db.student.findFirstOrThrow()).toMatchObject({ xp: 50, coins: 0 });
  expect(await db.submoduleProgress.findFirstOrThrow({ where: { type: 'QUIZ' } })).toMatchObject({
    attempts: 3,
    bestScore: 100,
    bestStars: 3,
  });
  expect(await db.moduleProgress.findFirstOrThrow()).toMatchObject({
    status: 'COMPLETED',
    percent: 100,
  });
  expect(await db.submoduleProgress.findFirstOrThrow({ where: { type: 'EXAM' } })).toMatchObject({
    status: 'COMPLETED',
  });
});

describe('Prueba final de M1', () => {
  let questionId: number, nextId: number;
  const solution = [0, 1, 0, 1];
  const incorrect = [1, 1, 1, 1];
  beforeEach(async () => {
    const seed = QUIZZES.find((q) => q.type === 'EXAM')!.questions[0]!;
    questionId = (
      await db.question.create({
        data: {
          quizId: examId,
          order: seed.order,
          kind: seed.kind,
          prompt: seed.prompt,
          hint: seed.hint,
          explanation: seed.explanation,
          payload: seed.payload as Prisma.InputJsonValue,
        },
      })
    ).id;
    await db.systemSettings.create({ data: { id: 1 } });
    await db.badge.create({
      data: { moduleId, name: 'Maestro del Dinero', imagePath: '/badges/m1.webp' },
    });
    nextId = (
      await db.learningModule.create({
        data: {
          order: 2,
          code: 'M2',
          title: 'La balanza mágica',
          color: '#7ed957',
          lessons: { create: { order: 1, title: 'Lección en preparación' } },
        },
      })
    ).id;
  });

  async function completeQuiz() {
    const quiz = await start();
    for (const index of questions.keys())
      expect((await answer(quiz, index, true)).status).toBe(200);
    expect((await finish(quiz)).status).toBe(200);
  }

  function classify(id: number, items: number[], expectedTry = 1) {
    return request(`/attempts/${id}/answers`, 'POST', {
      questionId,
      items,
      expectedTry,
      timeSeconds: 4,
    });
  }

  it('guarda el fallo, permite reintentar y conserva M1, M2 y la medalla tras un repaso fallido', async () => {
    expect((await request(`/quizzes/${examId}`)).status).toBe(403);
    await completeQuiz();
    const content = (await (await request(`/quizzes/${examId}`)).json()) as QuizDetail;
    expect(content.questions[0]!.items).toHaveLength(4);
    expect(content.questions[0]!.items![0]).toEqual({ text: 'Mesada semanal' });
    const fail = await start(examId);
    expect((await classify(fail, [1, 0])).status).toBe(400);
    expect((await finish(fail)).status).toBe(409);
    expect(await (await classify(fail, incorrect)).json()).toEqual({
      correct: false,
      tryNumber: 1,
      questionDone: false,
      hint: expect.any(String),
    });
    expect(await (await classify(fail, solution, 2)).json()).toMatchObject({
      correctBuckets: solution,
      questionDone: true,
    });
    const failed = { passed: false, score: 50, stars: 1, xpAwarded: 0, coinsAwarded: 0 };
    expect(await (await finish(fail)).json()).toEqual(failed);
    expect(await (await finish(fail)).json()).toEqual(failed);
    expect(await db.attempt.findUniqueOrThrow({ where: { id: fail } })).toMatchObject({
      score: 50,
      passed: false,
      finishedAt: expect.any(Date),
    });
    expect(await db.studentBadge.count()).toBe(0);
    expect(await db.rewardGrant.count({ where: { key: 'EXAM:M1' } })).toBe(0);
    expect(await db.moduleProgress.findFirstOrThrow({ where: { moduleId } })).toMatchObject({
      percent: 66,
    });
    expect((await request('/modules/m2')).status).toBe(403);

    // Con el umbral del docente en 50, la misma nota sí aprueba.
    await db.systemSettings.update({ where: { id: 1 }, data: { minPassingScore: 50 } });
    const retry = await start(examId);
    await classify(retry, incorrect);
    await classify(retry, solution, 2);
    expect(await (await finish(retry)).json()).toMatchObject({
      passed: true,
      score: 50,
      xpAwarded: 50,
      coinsAwarded: 5,
      badgeName: 'Maestro del Dinero',
    });
    const review = await start(examId);
    await classify(review, incorrect);
    await classify(review, incorrect, 2);
    expect(await (await finish(review)).json()).toMatchObject({
      passed: false,
      score: 0,
      xpAwarded: 0,
      coinsAwarded: 0,
    });
    expect(await db.moduleProgress.findFirstOrThrow({ where: { moduleId } })).toMatchObject({
      status: 'COMPLETED',
      percent: 100,
      bestScore: 50,
    });
    expect(
      await db.submoduleProgress.findFirstOrThrow({ where: { moduleId, type: 'EXAM' } }),
    ).toMatchObject({ status: 'COMPLETED', bestScore: 50, attempts: 3, timeSecs: 24 });
    expect(await db.studentBadge.count()).toBe(1);
    expect(await db.student.findUniqueOrThrow({ where: { id: studentId } })).toMatchObject({
      xp: 100,
      coins: 10,
    });
    expect((await request('/modules/m2')).status).toBe(200);
  });

  it('serializa clasificaciones y cierres concurrentes de dos intentos y concede un solo premio', async () => {
    await completeQuiz();
    const ids = await Promise.all([start(examId), start(examId)]);
    for (const id of ids) {
      for (const r of await Promise.all([classify(id, solution), classify(id, solution)])) {
        expect(r.status).toBe(200);
        expect(await r.json()).toMatchObject({ correct: true, tryNumber: 1 });
      }
    }
    const closures = await Promise.all([finish(ids[0]), finish(ids[1]), finish(ids[0])]);
    const results = await Promise.all(closures.map((r) => r.json() as Promise<ExamResult>));
    for (const result of results)
      expect(result).toMatchObject({
        passed: true,
        score: 100,
        stars: 3,
        badgeName: 'Maestro del Dinero',
      });
    expect(results.map((r) => r.xpAwarded).sort((a, b) => a - b)).toEqual([0, 0, 50]);
    expect(results.map((r) => r.coinsAwarded).sort((a, b) => a - b)).toEqual([0, 0, 5]);
    expect(await db.studentBadge.count()).toBe(1);
    expect(await db.rewardGrant.count({ where: { key: 'EXAM:M1' } })).toBe(1);
    expect(await db.attemptAnswer.count({ where: { questionId } })).toBe(2);
    expect(await db.submoduleProgress.findFirstOrThrow({ where: { type: 'EXAM' } })).toMatchObject({
      attempts: 2,
      timeSecs: 8,
      bestStars: 3,
    });
    expect(await db.moduleProgress.findFirstOrThrow({ where: { moduleId } })).toMatchObject({
      percent: 100,
      bestScore: 100,
      status: 'COMPLETED',
    });
    expect(await db.moduleProgress.findFirstOrThrow({ where: { moduleId: nextId } })).toMatchObject(
      { status: 'IN_PROGRESS', percent: 0 },
    );
    expect(
      await db.submoduleProgress.findFirstOrThrow({ where: { moduleId: nextId, type: 'LESSON' } }),
    ).toMatchObject({ status: 'IN_PROGRESS' });
    const next = (await (await request('/modules/m2')).json()) as ModuleDetail;
    expect(next.module).toMatchObject({ status: 'IN_PROGRESS', comingSoon: true });
    expect(next.submodules).toMatchObject([
      { type: 'LESSON', status: 'IN_PROGRESS', refId: expect.any(Number) },
      { type: 'QUIZ', refId: null },
      { type: 'EXAM', refId: null },
    ]);
  });
});
