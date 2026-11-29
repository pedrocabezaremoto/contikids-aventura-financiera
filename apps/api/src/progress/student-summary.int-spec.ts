import { randomUUID } from 'node:crypto';
import { type INestApplication, VersioningType } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { ProfileData, RewardsData } from '@contikids/shared';
import { MODULES } from '../../prisma/seed-data';
import { TokensService } from '../auth/tokens.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createTestPrisma, truncateAll } from '../testing/test-db';
import { ProgressModule } from './progress.module';

const db = createTestPrisma();
let app: INestApplication;
let base: string;
let studentId: number, otherId: number, moduleId: number, badgeId: number;
let token: string;

beforeAll(async () => {
  const testing = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID() })],
      }),
      PrismaModule,
      ProgressModule,
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  app = testing.createNestApplication();
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  await app.listen(0, '127.0.0.1');
  base = (await app.getUrl()) + '/api/v1/me/';
});
afterAll(async () => {
  await app?.close();
  await db.$disconnect();
});

beforeEach(async () => {
  await truncateAll(db);
  const section = await db.section.create({
    data: {
      code: 'AULA-TEST',
      grade: '5',
      schoolTerm: '2026',
      teacher: { create: { fullName: 'Docente', email: 'test@example.test', passwordHash: 'x' } },
    },
  });
  const data = { sectionId: section.id, age: 10, pinHash: 'x', avatarColor: '#2e9ca3' };
  studentId = (await db.student.create({ data: { ...data, fullName: 'Sol', username: 'sol' } })).id;
  otherId = (await db.student.create({ data: { ...data, fullName: 'Luna', username: 'luna' } })).id;
  token = await app.get(TokensService).signAccess({ sub: studentId, role: 'STUDENT' });
  for (const { badge, ...m } of MODULES) {
    const created = await db.learningModule.create({
      data: {
        ...m,
        badge: { create: { name: badge, imagePath: '/badges/' + m.code.toLowerCase() + '.webp' } },
      },
      include: { badge: true },
    });
    if (m.code === 'M1') {
      moduleId = created.id;
      badgeId = created.badge!.id;
    }
  }
});

const read = (route: string, auth = token) =>
  fetch(base + route, {
    headers: auth ? { authorization: 'Bearer ' + auth } : {},
  });

it.each(['rewards', 'profile'])('exige rol STUDENT en %s', async (route) => {
  const teacher = await app.get(TokensService).signAccess({ sub: studentId, role: 'TEACHER' });
  expect((await read(route, '')).status).toBe(401);
  expect((await read(route, teacher)).status).toBe(403);
});

it('un alumno nuevo ve las cinco medallas pendientes y solo su sección, premios y progreso', async () => {
  await db.studentBadge.create({ data: { studentId: otherId, badgeId } });
  await db.rewardGrant.create({ data: { studentId: otherId, key: 'EXAM:M1', xp: 50, coins: 5 } });
  await db.submoduleProgress.create({
    data: { studentId: otherId, moduleId, type: 'QUIZ', bestStars: 3 },
  });
  const rewards = await read('rewards?studentId=' + otherId);
  expect(rewards.status).toBe(200);
  const r = (await rewards.json()) as RewardsData;
  expect(r).toMatchObject({ coins: 0, xp: 0, recent: [] });
  expect(r.badges.map((b) => [b.moduleCode, b.name, b.earnedAt])).toEqual(
    MODULES.map((m) => [m.code, m.badge, null]),
  );
  expect(r.stars.map((s) => [s.quiz, s.exam])).toEqual(MODULES.map(() => [null, null]));
  const profile = await read('profile?studentId=' + otherId);
  expect(profile.status).toBe(200);
  const p = (await profile.json()) as ProfileData;
  expect(p).toEqual({
    fullName: 'Sol',
    avatarColor: '#2e9ca3',
    coins: 0,
    xp: 0,
    section: { grade: '5', code: 'AULA-TEST' },
    badges: [],
    modules: expect.any(Array),
  });
  expect(p.modules.map(({ module: m }) => [m.code, m.percent, m.status])).toEqual(
    MODULES.map((m) => [m.code, 0, m.order === 1 ? 'IN_PROGRESS' : 'LOCKED']),
  );
});

it('con M1 completo devuelve la fecha, mejores estrellas, saldo, diez últimos premios y M2 abierto', async () => {
  const earnedAt = new Date('2026-11-01T12:00:00Z');
  await db.student.update({
    where: { id: studentId },
    data: {
      coins: 9,
      xp: 110,
      badges: { create: { badgeId, earnedAt } },
      submoduleProg: {
        create: [
          { moduleId, type: 'LESSON', status: 'COMPLETED' },
          { moduleId, type: 'QUIZ', status: 'COMPLETED', bestStars: 2 },
          { moduleId, type: 'EXAM', status: 'COMPLETED', bestStars: 3 },
        ],
      },
    },
  });
  const history = Array.from({ length: 11 }, (_, i) => ({
    studentId,
    key: i === 0 ? 'EXAM:M1' : 'TEST:' + i,
    xp: i === 0 ? 50 : 0,
    coins: i === 0 ? 5 : 0,
    createdAt: new Date(earnedAt.getTime() - i * 1000),
  }));
  await db.rewardGrant.createMany({ data: history });
  const r = (await (await read('rewards')).json()) as RewardsData;
  expect(r).toMatchObject({ coins: 9, xp: 110 });
  expect(r.badges.filter((b) => b.earnedAt)).toEqual([
    expect.objectContaining({
      name: 'Maestro del Dinero',
      imagePath: '/badges/m1.webp',
      earnedAt: earnedAt.toISOString(),
    }),
  ]);
  expect(r.stars[0]).toMatchObject({ moduleCode: 'M1', quiz: 2, exam: 3 });
  expect(r.recent.map((g) => g.key)).toEqual(history.slice(0, 10).map((g) => g.key));
  expect(r.recent[0]).toEqual({
    key: 'EXAM:M1',
    coins: 5,
    xp: 50,
    createdAt: earnedAt.toISOString(),
  });
  const p = (await (await read('profile')).json()) as ProfileData;
  expect(p).toMatchObject({
    coins: 9,
    xp: 110,
    badges: [{ id: badgeId, name: 'Maestro del Dinero' }],
  });
  expect(p.modules.map(({ module: m }) => [m.percent, m.status])).toEqual([
    [100, 'COMPLETED'],
    [0, 'IN_PROGRESS'],
    [0, 'LOCKED'],
    [0, 'LOCKED'],
    [0, 'LOCKED'],
  ]);
  expect(p.modules[0]?.submodules.map((s) => s.bestStars)).toEqual([null, 2, 3]);
});
