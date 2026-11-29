import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { GAME_RULES, type MapModule, type QuizResult, type ExamResult } from '@contikids/shared';
import { PrismaService } from '../prisma/prisma.service';
import { QuizzesService } from '../quizzes/quizzes.service';
import {
  feedback,
  gradeClassify,
  gradeSingleChoice,
  questionContent,
} from '../quizzes/quiz-content';
import { RewardsService } from '../rewards/rewards.service';
import { AnswerDto } from './answer.dto';
import { passesExam, summarizeQuiz } from './score';

@Injectable()
export class AttemptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quizzes: QuizzesService,
    private readonly rewards: RewardsService,
  ) {}

  private async ownedAttempt(tx: Prisma.TransactionClient, studentId: number, id: number) {
    // Una fila por alumno serializa respuestas, cierres y repasos simultáneos de ese alumno.
    const rows = await tx.$queryRaw<{ id: number }[]>`
      SELECT s.id FROM "Student" s JOIN "Attempt" a ON a."studentId" = s.id
      WHERE s.id = ${studentId} AND a.id = ${id} FOR UPDATE OF s`;
    if (!rows.length) throw new NotFoundException('Intento no encontrado');
    const attempt = await tx.attempt.findUniqueOrThrow({ where: { id } });
    const activity = await this.quizzes.accessible(studentId, attempt.quizId, tx);
    return { attempt, ...activity };
  }

  answer(studentId: number, id: number, body: AnswerDto) {
    return this.prisma.$transaction(async (tx) => {
      const { attempt } = await this.ownedAttempt(tx, studentId, id);
      if (attempt.finishedAt) throw new ConflictException('Este intento ya terminó');
      const question = await tx.question.findFirst({
        where: { id: body.questionId, quizId: attempt.quizId },
        include: {
          options: true,
          answers: { where: { attemptId: id }, orderBy: { tryNumber: 'asc' } },
        },
      });
      if (!question) throw new BadRequestException('Esta pregunta no pertenece al Quiz');
      const previous = question.answers.at(-1);
      const tryNumber = (previous?.tryNumber ?? 0) + 1;
      if (
        previous &&
        body.expectedTry === previous.tryNumber &&
        previous.selectedOptionId === (body.optionId ?? null) &&
        JSON.stringify(previous.freeAnswer) === JSON.stringify(body.items ?? null)
      ) {
        return feedback(question, previous.isCorrect, previous.tryNumber);
      }
      if (
        previous?.isCorrect ||
        tryNumber > GAME_RULES.maxTriesPerQuestion ||
        (body.expectedTry != null && body.expectedTry !== tryNumber)
      )
        throw new ConflictException('Esta respuesta ya fue registrada');

      let correct: boolean;
      if (question.kind === 'single_choice' && body.items == null) {
        correct = gradeSingleChoice(question.options, body.optionId);
      } else if (question.kind === 'classify' && body.optionId == null) {
        const { items, buckets } = questionContent(question);
        correct = gradeClassify(
          items.map((i) => i.bucket),
          body.items,
          buckets.length,
        );
      } else {
        throw new BadRequestException('Formato de respuesta no válido para esta pregunta');
      }
      await tx.attemptAnswer.create({
        data: {
          attemptId: id,
          questionId: question.id,
          tryNumber,
          selectedOptionId: body.optionId,
          freeAnswer: body.items,
          isCorrect: correct,
          timeSeconds: Math.min(body.timeSeconds, GAME_RULES.maxSecondsPerAnswer),
        },
      });
      return feedback(question, correct, tryNumber);
    });
  }

  finish(studentId: number, id: number): Promise<QuizResult | ExamResult> {
    return this.prisma.$transaction(async (tx) => {
      const { attempt, module, type } = await this.ownedAttempt(tx, studentId, id);
      const noAward = { xpAwarded: 0, coinsAwarded: 0 };
      if (attempt.finishedAt) {
        const result = { score: attempt.score!, stars: attempt.stars!, ...noAward };
        if (type === 'QUIZ') return result;
        if (!attempt.passed) return { ...result, passed: false };
        const badge = await tx.badge.findUniqueOrThrow({ where: { moduleId: module.id } });
        return { ...result, passed: true, badgeName: badge.name };
      }

      const questions = await tx.question.findMany({
        where: { quizId: attempt.quizId },
        select: {
          answers: {
            where: { attemptId: id },
            select: { isCorrect: true, tryNumber: true, timeSeconds: true },
          },
        },
      });
      const { score, stars, correctCount, timeSecs } = summarizeQuiz(
        questions.map((q) => q.answers),
      );
      let passed: boolean | null = null;
      if (type === 'EXAM') {
        const settings = await tx.systemSettings.findUniqueOrThrow({ where: { id: 1 } });
        passed = passesExam(score, settings.minPassingScore);
      }
      const closed = await tx.attempt.updateMany({
        where: { id, finishedAt: null },
        data: { finishedAt: new Date(), score, stars, passed },
      });
      if (!closed.count) throw new ConflictException('Este intento ya terminó');

      const ids = { studentId, moduleId: module.id };
      const subKey = { studentId_moduleId_type: { ...ids, type } };
      const previous = await tx.submoduleProgress.findUnique({ where: subKey });
      const alreadyCompleted = previous?.status === 'COMPLETED';
      const completed = type === 'QUIZ' || passed === true;
      const status = alreadyCompleted || completed ? 'COMPLETED' : 'IN_PROGRESS';
      const award =
        completed && !alreadyCompleted
          ? await this.rewards.grant(
              tx,
              studentId,
              `${type}:${module.code}`,
              type === 'EXAM' ? GAME_RULES.xp.exam : GAME_RULES.xp.quiz,
              type === 'EXAM'
                ? GAME_RULES.coins.examPassBonus
                : correctCount * GAME_RULES.coins.quizPerCorrect,
            )
          : noAward;
      const best = {
        bestScore: Math.max(score, previous?.bestScore ?? 0),
        bestStars: Math.max(stars, previous?.bestStars ?? 0),
      };
      await tx.submoduleProgress.upsert({
        where: subKey,
        create: { ...ids, type, status, attempts: 1, timeSecs, ...best },
        update: {
          status,
          attempts: { increment: 1 },
          timeSecs: { increment: timeSecs },
          ...best,
        },
      });
      const result = { score, stars, ...award };
      if (type === 'EXAM') {
        if (!passed) return { ...result, passed: false };
        const badge = await tx.badge.findUniqueOrThrow({ where: { moduleId: module.id } });
        const progress = {
          status: 'COMPLETED' as const,
          percent: GAME_RULES.modulePercent.exam,
          bestScore: best.bestScore,
        };
        await tx.moduleProgress.upsert({
          where: { studentId_moduleId: ids },
          create: { ...ids, ...progress },
          update: progress,
        });
        if (!alreadyCompleted) {
          await tx.studentBadge.createMany({
            data: { studentId, badgeId: badge.id },
            skipDuplicates: true,
          });
          await this.openNextModule(tx, studentId, module);
        }
        return { ...result, passed: true, badgeName: badge.name };
      }

      await this.openSubmodule(tx, studentId, module.id, 'EXAM');
      const progress = { status: 'IN_PROGRESS' as const, percent: GAME_RULES.modulePercent.quiz };
      await tx.moduleProgress.upsert({
        where: { studentId_moduleId: ids },
        create: { ...ids, ...progress },
        update: {},
      });
      await tx.moduleProgress.updateMany({
        where: { ...ids, status: { not: 'COMPLETED' }, percent: { lt: progress.percent } },
        data: progress,
      });
      return result;
    });
  }

  private async openSubmodule(
    tx: Prisma.TransactionClient,
    studentId: number,
    moduleId: number,
    type: 'EXAM' | 'LESSON',
  ) {
    const key = { studentId, moduleId, type };
    await tx.submoduleProgress.upsert({
      where: { studentId_moduleId_type: key },
      create: { ...key, status: 'IN_PROGRESS' },
      update: {},
    });
    await tx.submoduleProgress.updateMany({
      where: { ...key, status: 'LOCKED' },
      data: { status: 'IN_PROGRESS' },
    });
  }

  private async openNextModule(tx: Prisma.TransactionClient, studentId: number, module: MapModule) {
    const next = await tx.learningModule.findUnique({
      where: { order: module.order + 1 },
      select: { id: true },
    });
    if (!next) return;
    const key = { studentId, moduleId: next.id };
    await tx.moduleProgress.upsert({
      where: { studentId_moduleId: key },
      create: { ...key, status: 'IN_PROGRESS' },
      update: {},
    });
    await tx.moduleProgress.updateMany({
      where: { ...key, status: 'LOCKED' },
      data: { status: 'IN_PROGRESS' },
    });
    await this.openSubmodule(tx, studentId, next.id, 'LESSON');
  }
}
