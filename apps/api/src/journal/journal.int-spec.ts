import {
  GAME_RULES,
  trialDetail,
  trialResult,
  ledgerDetail,
  ledgerResult,
} from '@contikids/shared';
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

it('protege el Mayor, ignora intentos y valida los doce traslados y seis saldos una sola vez', async () => {
  const path = '/me/scenarios/' + scenarioId + '/ledger';
  const empty = { movements: [], balances: [] };
  const post = (body: unknown, auth = token) => request(path + '/complete', auth, body);
  for (const auth of [otherToken, teacherToken]) {
    expect((await request(path, auth)).status).toBe(403);
    expect((await post(empty, auth)).status).toBe(403);
  }
  expect((await post({})).status).toBe(400);
  await request(review(), token, { lines: wrong });
  expect(await (await request(path)).json()).toEqual({
    ready: false,
    accounts: [],
    completed: false,
  });
  expect(await (await post(empty)).json()).toMatchObject({ correct: false });
  const exercises = await db.practiceExercise.findMany({ where: { scenarioId } });
  for (const ex of exercises)
    await request('/exercises/' + ex.id + '/journal-attempts', token, { lines: ex.solution });
  const data = ledgerDetail.parse(await (await request(path)).json());
  expect(data.ready).toBe(true);
  expect(
    data.accounts.map((a) => [a.accountCode, a.debit, a.credit, a.balance, a.balanceSide]),
  ).toEqual([
    ['1.1', 230, 100, 130, 'DEBIT'],
    ['1.3', 30, 0, 30, 'DEBIT'],
    ['2.1', 50, 50, 0, null],
    ['3.1', 0, 100, 100, 'CREDIT'],
    ['4.1', 0, 80, 80, 'CREDIT'],
    ['5.1', 20, 0, 20, 'DEBIT'],
  ]);
  const movements = data.accounts.flatMap((a) =>
    a.movements.map(({ lineId, accountCode, side }) => ({ lineId, accountCode, side })),
  );
  const balances = data.accounts.map(({ accountCode, balanceSide }) => ({
    accountCode,
    balanceSide,
  }));
  const valid = { movements, balances };
  expect(movements).toHaveLength(12);
  for (const bad of [
    { ...valid, movements: movements.slice(1) },
    { ...valid, movements: [movements[1], ...movements.slice(1)] },
    { ...valid, movements: [{ ...movements[0], side: 'CREDIT' }, ...movements.slice(1)] },
    { ...valid, movements: [{ ...movements[0], accountCode: '4.1' }, ...movements.slice(1)] },
    { ...valid, balances: balances.map((b) => ({ ...b, balanceSide: 'DEBIT' })) },
  ])
    expect(await (await post(bad)).json()).toMatchObject({ correct: false });
  expect(await db.rewardGrant.count()).toBe(6);
  const results = await Promise.all(
    [post(valid), post(valid)].map(async (r) => ledgerResult.parse(await (await r).json())),
  );
  expect(results).toEqual(
    expect.arrayContaining([
      { correct: true, xpAwarded: 0 },
      { correct: true, xpAwarded: GAME_RULES.ledgerCompletionXp },
    ]),
  );
  expect(await db.rewardGrant.count()).toBe(7);
  expect(await (await request(path)).json()).toMatchObject({ completed: true });
  expect((await db.student.findUniqueOrThrow({ where: { id: studentId } })).xp).toBe(
    6 * GAME_RULES.journalEntryXp + GAME_RULES.ledgerCompletionXp,
  );
});

it('exige el Mayor incluso en demo, revisa el Balance y premia un único cierre concurrente', async () => {
  const base = '/me/scenarios/' + scenarioId;
  const path = base + '/trial-balance';
  const cells = [
    { accountCode: '1.1', column: 'debitBalance', amount: 130 },
    { accountCode: '1.3', column: 'debitBalance', amount: 30 },
    { accountCode: '4.1', column: 'sumCredit', amount: 80 },
  ];
  const totals = {
    totalSumDebit: 330,
    totalSumCredit: 330,
    totalDebitBalance: 180,
    totalCreditBalance: 180,
  };
  const valid = { cells, totals };
  const post = (body: unknown, auth = token) => request(path + '/complete', auth, body);
  await request(review(), token, { lines: wrong });
  for (const ex of await db.practiceExercise.findMany({ where: { scenarioId } }))
    await request('/exercises/' + ex.id + '/journal-attempts', token, { lines: ex.solution });
  for (const response of [await request(path), await post(valid)]) {
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'LEDGER_REQUIRED' });
  }
  const ledger = ledgerDetail.parse(await (await request(base + '/ledger')).json());
  await request(base + '/ledger/complete', token, {
    movements: ledger.accounts.flatMap((a) =>
      a.movements.map(({ lineId, accountCode, side }) => ({ lineId, accountCode, side })),
    ),
    balances: ledger.accounts.map(({ accountCode, balanceSide }) => ({ accountCode, balanceSide })),
  });
  for (const auth of [otherToken, teacherToken]) {
    expect((await request(path, auth)).status).toBe(403);
    expect((await post(valid, auth)).status).toBe(403);
  }
  const get = async () => trialDetail.parse(await (await request(path)).json());
  const initial = await get();
  expect(initial.summary).toBeNull();
  expect(
    initial.rows.map((r) => [
      r.accountCode,
      r.sumDebit,
      r.sumCredit,
      r.debitBalance,
      r.creditBalance,
    ]),
  ).toEqual([
    ['1.1', 230, 100, null, 0],
    ['1.3', 30, 0, null, 0],
    ['2.1', 50, 50, 0, 0],
    ['3.1', 0, 100, 0, 100],
    ['4.1', 0, null, 0, 80],
    ['5.1', 20, 0, 20, 0],
  ]);
  expect((await post({ cells: [], totals })).status).toBe(400);
  const submit = async (body: unknown) => trialResult.parse(await (await post(body)).json());
  expect(await submit({ cells: [cells[0], cells[0], cells[2]], totals })).toMatchObject({
    correct: false,
  });
  expect(
    await submit({
      cells: cells.map((c, i) => ({ ...c, amount: c.amount + [1, -1, 0][i]! })),
      totals,
    }),
  ).toMatchObject({
    correct: false,
    issues: [
      { accountCode: '1.1', column: 'debitBalance' },
      { accountCode: '1.3', column: 'debitBalance' },
    ],
  });
  for (const key of Object.keys(totals))
    expect(await submit({ cells, totals: { ...totals, [key]: 0 } })).toMatchObject({
      correct: false,
      issues: [{ accountCode: null }],
    });
  expect(await db.rewardGrant.count()).toBe(7);
  const summary = { sales: 80, expenses: 20, profit: 60 };
  const success = { correct: true, summary, totals, xpAwarded: 0 };
  expect(await Promise.all([submit(valid), submit(valid)])).toEqual(
    expect.arrayContaining([
      success,
      { ...success, xpAwarded: GAME_RULES.trialBalanceCompletionXp },
    ]),
  );
  expect(await submit(valid)).toEqual(success);
  expect(await get()).toMatchObject({ completed: true, summary });
  expect(await db.rewardGrant.count()).toBe(8);
  expect(await db.studentBadge.count()).toBe(0);
  expect((await db.student.findUniqueOrThrow({ where: { id: studentId } })).xp).toBe(
    6 * GAME_RULES.journalEntryXp +
      GAME_RULES.ledgerCompletionXp +
      GAME_RULES.trialBalanceCompletionXp,
  );
});
