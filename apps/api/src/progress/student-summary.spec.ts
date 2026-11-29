import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from './progress.service';

const db = {
  student: { findUnique: jest.fn() },
  badge: { findMany: jest.fn() },
  learningModule: { findMany: jest.fn() },
  submoduleProgress: { findMany: jest.fn() },
};
const service = new ProgressService({
  $transaction: (read: (client: typeof db) => unknown) => read(db),
} as unknown as PrismaService);

beforeEach(() => {
  jest.resetAllMocks();
  db.learningModule.findMany.mockResolvedValue([
    {
      id: 1,
      code: 'M1',
      title: 'Mi alcancía',
      order: 1,
      color: '#ff5757',
      lessons: [],
      quizzes: [],
    },
  ]);
  db.submoduleProgress.findMany.mockResolvedValue([]);
});

it('conserva los saldos y distingue estrellas ausentes de una marca guardada de cero', async () => {
  db.student.findUnique.mockResolvedValue({ coins: 5, xp: 40, rewards: [] });
  db.badge.findMany.mockResolvedValue([
    { id: 2, name: 'Especial', imagePath: '', module: null, owners: [] },
  ]);
  db.submoduleProgress.findMany.mockResolvedValue([
    { moduleId: 1, type: 'QUIZ', status: 'COMPLETED', bestStars: 0, bestScore: 0 },
  ]);
  expect(await service.getRewards(1)).toEqual({
    coins: 5,
    xp: 40,
    recent: [],
    badges: [
      {
        id: 2,
        name: 'Especial',
        imagePath: '',
        moduleCode: null,
        moduleColor: null,
        earnedAt: null,
      },
    ],
    stars: [{ moduleCode: 'M1', title: 'Mi alcancía', quiz: 0, exam: null }],
  });
});

it('el perfil inicial muestra M1 abierto incluso sin filas de progreso', async () => {
  db.student.findUnique.mockResolvedValue({
    fullName: 'Sol',
    section: { code: 'TEST', grade: '5' },
    avatarColor: '#fff',
    coins: 0,
    xp: 0,
    badges: [],
  });
  expect(await service.getProfile(1)).toMatchObject({
    fullName: 'Sol',
    coins: 0,
    xp: 0,
    badges: [],
    modules: [{ module: { code: 'M1', status: 'IN_PROGRESS', percent: 0 } }],
  });
});

it.each(['getRewards', 'getProfile'] as const)(
  '%s rechaza un alumno inexistente',
  async (method) => {
    db.student.findUnique.mockResolvedValue(null);
    await expect(service[method](42)).rejects.toThrow(NotFoundException);
  },
);
