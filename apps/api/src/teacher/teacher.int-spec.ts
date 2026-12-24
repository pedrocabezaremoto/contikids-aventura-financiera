import { randomUUID } from 'node:crypto';
import { type INestApplication, VersioningType } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { TokensService } from '../auth/tokens.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { createTestPrisma, truncateAll } from '../testing/test-db';
import { TeacherModule } from './teacher.module';

const db = createTestPrisma();
let app: INestApplication;
let base: string;

beforeAll(async () => {
  const testing = await Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        ignoreEnvFile: true,
        load: [() => ({ JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID() })],
      }),
      PrismaModule,
      TeacherModule,
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(db)
    .compile();
  app = testing.createNestApplication();
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  await app.listen(0, '127.0.0.1');
  base = (await app.getUrl()) + '/api/v1/teacher/';
});
afterAll(async () => {
  await app?.close();
  await db.$disconnect();
});

let teacher: string, student: string, sectionId: number, emptyId: number, foreignId: number;

beforeAll(async () => {
  await truncateAll(db);
  const createTeacher = (email: string) =>
    db.teacher.create({ data: { email, fullName: 'Docente', passwordHash: 'x' } });
  const owner = await createTeacher('a@example.test');
  const other = await createTeacher('b@example.test');
  const section = (code: string, teacherId: number) =>
    db.section.create({ data: { code, teacherId, grade: '5', schoolTerm: '2026' } });
  sectionId = (await section('A', owner.id)).id;
  emptyId = (await section('B', owner.id)).id;
  foreignId = (await section('C', other.id)).id;
  const enroll = (sectionId: number, username: string) =>
    db.student.create({
      data: { sectionId, username, fullName: 'Alumno', age: 10, avatarColor: 'blue', pinHash: 'x' },
    });
  const { id: studentId } = await enroll(sectionId, 'uno');
  await enroll(sectionId, 'dos');
  const foreign = await enroll(foreignId, 'otro');
  teacher = await app.get(TokensService).signAccess({ role: 'TEACHER', sub: owner.id });
  student = await app.get(TokensService).signAccess({ role: 'STUDENT', sub: studentId });
  for (const order of [1, 2, 3, 4, 5]) {
    const module = await db.learningModule.create({
      data: { order, code: 'M' + order, title: 'Tema ' + order, color: 'blue' },
    });
    if (order === 1)
      await db.submoduleProgress.create({
        data: { studentId, moduleId: module.id, type: 'LESSON', status: 'COMPLETED' },
      });
    if (order > 2) continue;
    const { id: quizId } = await db.quiz.create({
      data: { moduleId: module.id, type: 'QUIZ', title: 'Quiz' },
    });
    const finishedAt = new Date();
    await db.attempt.createMany({
      data: [
        { studentId, quizId, score: 60, finishedAt },
        { studentId, quizId, score: order === 1 ? 80 : 60, finishedAt },
        { studentId, quizId, score: order === 1 ? 0 : 100 },
        { studentId: foreign.id, quizId, score: order === 1 ? 0 : 100, finishedAt },
      ],
    });
  }
  await db.playSession.createMany({
    data: [
      { studentId, activeSecs: 120 },
      { studentId, activeSecs: 30 },
      { studentId, activeSecs: 1000, startedAt: new Date(0) },
      { studentId: foreign.id, activeSecs: 1000 },
    ],
  });
});

const get = (path: string, token?: string) =>
  fetch(base + path, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
const dashboard = (id: number) => get('dashboard?sectionId=' + id, teacher);

it.each(['sections', 'dashboard?sectionId=1'])('%s exige sesión docente', async (path) => {
  expect((await get(path)).status).toBe(401);
  expect((await get(path, 'invalid')).status).toBe(401);
  expect((await get(path, student)).status).toBe(403);
});
it('solo lista secciones propias con los campos permitidos', async () => {
  expect(await (await get('sections', teacher)).json()).toEqual([
    { id: sectionId, code: 'A', grade: '5', schoolTerm: '2026' },
    { id: emptyId, code: 'B', grade: '5', schoolTerm: '2026' },
  ]);
});
it('rechaza filtros inválidos y oculta aulas ajenas', async () => {
  for (const query of ['', '?sectionId=0', '?sectionId=1&sectionId=2', '?sectionId=2147483648']) {
    expect((await get('dashboard' + query, teacher)).status).toBe(400);
  }
  expect((await dashboard(foreignId)).status).toBe(404);
  expect((await dashboard(99999)).status).toBe(404);
});
it('aísla los cuatro indicadores sin exponer datos individuales', async () => {
  expect(await (await dashboard(sectionId)).json()).toEqual({
    totalStudents: 2,
    groupProgressPercent: 3,
    averageWeeklySeconds: 75,
    hardestModule: { code: 'M2', title: 'Tema 2' },
  });
  expect(await (await dashboard(emptyId)).json()).toEqual({
    totalStudents: 0,
    groupProgressPercent: 0,
    averageWeeklySeconds: 0,
    hardestModule: null,
  });
});
