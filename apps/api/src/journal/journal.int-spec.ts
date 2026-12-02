import type { JournalDetail } from '@contikids/shared';
import { randomUUID } from 'node:crypto';
import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { ACCOUNTS, LEMONADE_SCENARIO, MODULES } from '../../prisma/seed-data';
import { TokensService } from '../auth/tokens.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createTestPrisma, truncateAll } from '../testing/test-db';
import { JournalModule } from './journal.module';

const db = createTestPrisma();
let app: INestApplication;
let url: string, token: string, otherToken: string, teacherToken: string;
let studentId: number, scenarioId: number, exerciseId: number;
const correct = LEMONADE_SCENARIO.exercises[0]!.solution;
const wrong = [
  { accountCode: '1.2', debit: 100 },
  { accountCode: '4.1', credit: 100 },
];

beforeAll(async () => {
  const mod = await Test.createTestingModule({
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
      JournalModule,
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  app = mod.createNestApplication();
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.listen(0, '127.0.0.1');
  url = (await app.getUrl()) + '/api/v1';
});
afterAll(async () => {
  await app?.close();
  await db.$disconnect();
});
beforeEach(async () => {
  await truncateAll(db);
  app.get(ConfigService).set('JOURNAL_DEMO_ENABLED', '1');
  const teacher = await db.teacher.create({
    data: { email: 'demo@example.test', fullName: 'Demo', passwordHash: 'x' },
  });
  const section = await db.section.create({
    data: { teacherId: teacher.id, code: 'DEMO-5A', grade: '5', schoolTerm: '2026' },
  });
  const base = {
    sectionId: section.id,
    fullName: 'Demo',
    pinHash: 'x',
    age: 10,
    avatarColor: '#fff',
  };
  const demo = await db.student.create({ data: { ...base, username: 'camila_s' } });
  studentId = demo.id;
  const other = await db.student.create({ data: { ...base, username: 'paola_v' } });
  const tokens = app.get(TokensService);
  token = await tokens.signAccess({ sub: demo.id, role: 'STUDENT' });
  otherToken = await tokens.signAccess({ sub: other.id, role: 'STUDENT' });
  teacherToken = await tokens.signAccess({ sub: teacher.id, role: 'TEACHER' });
  await db.ledgerAccount.createMany({ data: [...ACCOUNTS] });
  await db.learningModule.createMany({
    data: MODULES.map(({ code, title, color, order }) => ({ code, title, color, order })),
  });
  const m5 = await db.learningModule.findUniqueOrThrow({ where: { code: 'M5' } });
  const scenario = await db.scenario.create({
    data: {
      code: LEMONADE_SCENARIO.code,
      title: LEMONADE_SCENARIO.title,
      moduleId: m5.id,
      exercises: { create: LEMONADE_SCENARIO.exercises },
    },
    include: { exercises: { orderBy: { order: 'asc' } } },
  });
  scenarioId = scenario.id;
  exerciseId = scenario.exercises[0]!.id;
});
function request(path: string, auth = token, body?: unknown) {
  return fetch(url + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { authorization: 'Bearer ' + auth, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const detail = () => '/scenarios/' + scenarioId;
const entries = () => '/me/scenarios/' + scenarioId + '/journal';
const review = () => '/exercises/' + exerciseId + '/journal-attempts';

it('ofrece la demo solo al perfil elegido y omite las soluciones', async () => {
  expect(await (await request('/me/scenarios')).json()).toEqual([
    { id: scenarioId, title: LEMONADE_SCENARIO.title },
  ]);
  const data = (await (await request(detail())).json()) as JournalDetail;
  expect(data.accounts).toHaveLength(7);
  expect(data.exercises).toHaveLength(6);
  expect(JSON.stringify(data)).not.toContain('solution');
  expect(await (await request('/me/scenarios', otherToken)).json()).toEqual([]);
  for (const [path, body] of [
    [detail(), undefined],
    [entries(), undefined],
    [review(), { lines: correct }],
  ] as const) {
    for (const auth of [otherToken, teacherToken])
      expect((await request(path, auth, body)).status).toBe(403);
    expect((await request(path, '', body)).status).toBe(401);
  }
  expect((await request('/me/scenarios', teacherToken)).status).toBe(403);
  expect(await db.journalAttempt.count()).toBe(0);
});

it('respeta la revocación, la sección y el desbloqueo académico ordinario', async () => {
  await db.section.updateMany({ data: { code: 'OTRA' } });
  expect((await request(detail())).status).toBe(403);
  await db.section.updateMany({ data: { code: 'DEMO-5A' } });
  app.get(ConfigService).set('JOURNAL_DEMO_ENABLED', '0');
  expect((await request(review(), token, { lines: correct })).status).toBe(403);
  expect(await (await request('/me/scenarios')).json()).toEqual([]);
  for (const m of await db.learningModule.findMany({ where: { order: { lt: 5 } } })) {
    await db.submoduleProgress.createMany({
      data: (['LESSON', 'QUIZ', 'EXAM'] as const).map((type) => ({
        studentId,
        moduleId: m.id,
        type,
        status: 'COMPLETED',
      })),
    });
  }
  expect((await request(detail())).status).toBe(200);
});

it('registra el asiento cuadrado con cuentas equivocadas y conserva un solo asiento y premio tras corregirlo', async () => {
  const res = await request(review(), token, { lines: wrong });
  expect(await res.json()).toMatchObject({
    correct: false,
    errorCode: 'WRONG_ACCOUNT',
    message: expect.any(String),
  });
  expect(await db.journalAttempt.findMany()).toMatchObject([
    { studentId, exerciseId, isCorrect: false, errorCode: 'WRONG_ACCOUNT', submitted: wrong },
  ]);
  expect(await db.journalEntry.count()).toBe(0);
  expect(await db.journalLine.count()).toBe(0);
  expect(await db.rewardGrant.count()).toBe(0);
  const post = () => request(review(), token, { lines: correct }).then((r) => r.json());
  const concurrent = await Promise.all([post(), post()]);
  expect(concurrent).toEqual(
    expect.arrayContaining([
      { correct: true, xpAwarded: 10 },
      { correct: true, xpAwarded: 0 },
    ]),
  );
  expect(await post()).toEqual({ correct: true, xpAwarded: 0 });
  expect(await db.journalAttempt.count()).toBe(4);
  expect(await db.journalEntry.count()).toBe(1);
  expect(await db.journalLine.count()).toBe(2);
  expect(await db.rewardGrant.count()).toBe(1);
  expect(await db.student.findUnique({ where: { id: studentId } })).toMatchObject({
    xp: 10,
    coins: 0,
  });
  expect(await (await request(entries())).json()).toMatchObject([
    { number: 1, exerciseId, lines: [{ debit: 100 }, { credit: 100 }] },
  ]);
  expect(await (await request(detail())).json()).toMatchObject({
    exercises: expect.arrayContaining([
      expect.objectContaining({ id: exerciseId, registered: true }),
    ]),
  });
  expect(await db.moduleProgress.count()).toBe(0);
});
