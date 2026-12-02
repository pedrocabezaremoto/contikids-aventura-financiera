import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { ProfileData, RewardsData } from '@contikids/shared';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  computeMap,
  type MapModuleInput,
  type ModuleState,
  type SubmoduleRow,
} from './compute-map';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  /** Todos los módulos con el estado de este alumno (calculado al leer). */
  async getModuleStates(
    studentId: number,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<ModuleState[]> {
    const [modules, rows] = await Promise.all([
      db.learningModule.findMany({
        orderBy: { order: 'asc' },
        select: {
          id: true,
          code: true,
          order: true,
          title: true,
          color: true,
          lessons: { select: { id: true }, orderBy: { order: 'asc' }, take: 1 },
          quizzes: { select: { id: true, type: true } },
        },
      }),
      db.submoduleProgress.findMany({
        where: { studentId },
        select: { moduleId: true, type: true, status: true, bestScore: true, bestStars: true },
      }),
    ]);

    const inputs: MapModuleInput[] = modules.map((m) => ({
      id: m.id,
      code: m.code,
      order: m.order,
      title: m.title,
      color: m.color,
      lessonId: m.lessons[0]?.id ?? null,
      quizId: m.quizzes.find((q) => q.type === 'QUIZ')?.id ?? null,
      examId: m.quizzes.find((q) => q.type === 'EXAM')?.id ?? null,
    }));
    return computeMap(inputs, rows satisfies SubmoduleRow[]);
  }

  /** GET /me/map: los 5 módulos + monedas y XP actuales. */
  async getMap(studentId: number) {
    const [student, states] = await Promise.all([
      this.prisma.student.findUnique({
        where: { id: studentId },
        select: { coins: true, xp: true },
      }),
      this.getModuleStates(studentId),
    ]);
    if (!student) throw new NotFoundException('Alumno no encontrado');
    return { coins: student.coins, xp: student.xp, modules: states.map((s) => s.module) };
  }

  async getRewards(studentId: number): Promise<RewardsData> {
    // Una lectura coherente aunque el alumno termine la prueba en otra pestaña.
    return this.prisma.$transaction(
      async (db) => {
        const student = await db.student.findUnique({
          where: { id: studentId },
          select: {
            coins: true,
            xp: true,
            rewards: {
              orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
              take: 10,
              select: { key: true, xp: true, coins: true, createdAt: true },
            },
          },
        });
        if (!student) throw new NotFoundException('Alumno no encontrado');
        const catalog = await db.badge.findMany({
          orderBy: [{ module: { order: 'asc' } }, { id: 'asc' }],
          select: {
            id: true,
            name: true,
            imagePath: true,
            module: { select: { code: true, color: true } },
            owners: { where: { studentId }, select: { earnedAt: true } },
          },
        });
        const modules = await this.getModuleStates(studentId, db);
        return {
          coins: student.coins,
          xp: student.xp,
          badges: catalog.map(({ module, owners, ...badge }) => ({
            ...badge,
            moduleCode: module?.code ?? null,
            moduleColor: module?.color ?? null,
            earnedAt: owners[0]?.earnedAt.toISOString() ?? null,
          })),
          stars: modules.map(({ module, submodules }) => ({
            moduleCode: module.code,
            title: module.title,
            quiz: submodules.find((s) => s.type === 'QUIZ')?.bestStars ?? null,
            exam: submodules.find((s) => s.type === 'EXAM')?.bestStars ?? null,
          })),
          recent: student.rewards.map((reward) => ({
            ...reward,
            createdAt: reward.createdAt.toISOString(),
          })),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async getProfile(studentId: number): Promise<ProfileData> {
    return this.prisma.$transaction(
      async (db) => {
        const student = await db.student.findUnique({
          where: { id: studentId },
          select: {
            fullName: true,
            avatarColor: true,
            coins: true,
            xp: true,
            section: { select: { code: true, grade: true } },
            badges: {
              orderBy: [{ earnedAt: 'desc' }, { badgeId: 'asc' }],
              select: { badge: { select: { id: true, name: true } } },
            },
          },
        });
        if (!student) throw new NotFoundException('Alumno no encontrado');
        return {
          ...student,
          badges: student.badges.map(({ badge }) => badge),
          modules: await this.getModuleStates(studentId, db),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  /** GET /modules/:ref — `ref` = id numérico o código ("M1"). Módulo cerrado → 403 CONTENT_LOCKED. */
  async getModule(studentId: number, ref: string, db: Prisma.TransactionClient = this.prisma) {
    const states = await this.getModuleStates(studentId, db);
    const found = /^\d+$/.test(ref)
      ? states.find((s) => s.module.id === Number(ref))
      : states.find((s) => s.module.code === ref.toUpperCase());
    if (!found) throw new NotFoundException('No encontramos ese módulo');
    if (found.module.status === 'LOCKED') {
      throw new ForbiddenException({
        message: 'Este módulo todavía está cerrado. ¡Sigue avanzando para abrirlo!',
        code: 'CONTENT_LOCKED',
      });
    }
    return found;
  }
}
