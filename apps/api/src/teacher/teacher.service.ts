import { Injectable, NotFoundException } from '@nestjs/common';
import type { TeacherDashboard, TeacherSection } from '@contikids/shared';
import { PrismaService } from '../prisma/prisma.service';
import { computeMap } from '../progress/compute-map';

interface ModuleScores {
  code: string;
  title: string;
  count: number;
  sum: number;
}

export function hardestModule(scores: ModuleScores[]): TeacherDashboard['hardestModule'] {
  const ranked = scores
    .filter((m) => m.count >= 2)
    .sort((a, b) => a.sum * b.count - b.sum * a.count);
  const [first, second] = ranked;
  if (!first || !second || first.sum * second.count === second.sum * first.count) return null;
  return { code: first.code, title: first.title };
}

@Injectable()
export class TeacherService {
  constructor(private readonly db: PrismaService) {}

  sections(teacherId: number): Promise<TeacherSection[]> {
    return this.db.section.findMany({
      where: { teacherId },
      select: { id: true, code: true, grade: true, schoolTerm: true },
      orderBy: [{ schoolTerm: 'desc' }, { grade: 'asc' }, { code: 'asc' }],
    });
  }

  async dashboard(teacherId: number, sectionId: number): Promise<TeacherDashboard> {
    const section = { id: sectionId, teacherId };
    const now = new Date();
    const since = new Date(now.getTime() - 7 * 86400000);
    const groupedAttempts = this.db.attempt.groupBy({
      by: ['quizId'],
      where: { student: { section }, finishedAt: { not: null }, score: { not: null } },
      _sum: { score: true },
      _count: { _all: true },
    });
    const [group, modules, sessions, attempts] = await this.db.$transaction(
      [
        this.db.section.findFirst({
          where: section,
          select: {
            students: {
              select: {
                submoduleProg: {
                  select: {
                    moduleId: true,
                    type: true,
                    status: true,
                    bestScore: true,
                    bestStars: true,
                  },
                },
              },
            },
          },
        }),
        this.db.learningModule.findMany({
          where: { order: { gte: 1, lte: 5 } },
          select: {
            id: true,
            order: true,
            code: true,
            title: true,
            color: true,
            quizzes: { select: { id: true } },
          },
        }),
        this.db.playSession.aggregate({
          where: { student: { section }, startedAt: { gte: since, lte: now } },
          _sum: { activeSecs: true },
        }),
        groupedAttempts,
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    if (!group) throw new NotFoundException('Sección no disponible');

    const totalStudents = group.students.length;
    // Las referencias de contenido no intervienen en el porcentaje del mapa.
    const inputs = modules.map((m) => ({ ...m, lessonId: null, quizId: null, examId: null }));
    let progress = 0;
    for (const student of group.students) {
      for (const state of computeMap(inputs, student.submoduleProg))
        progress += state.module.percent;
    }
    const scores = modules.map(({ code, title, quizzes }) => {
      let count = 0,
        sum = 0;
      for (const row of attempts) {
        if (quizzes.some((q) => q.id === row.quizId)) {
          count += row._count._all;
          sum += row._sum.score ?? 0;
        }
      }
      return { code, title, count, sum };
    });
    return {
      totalStudents,
      groupProgressPercent:
        totalStudents && modules.length
          ? Math.round(progress / (totalStudents * modules.length))
          : 0,
      averageWeeklySeconds: totalStudents
        ? Math.round((sessions._sum.activeSecs ?? 0) / totalStudents)
        : 0,
      hardestModule: hardestModule(scores),
    };
  }
}
