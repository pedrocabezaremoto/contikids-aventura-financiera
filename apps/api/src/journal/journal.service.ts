import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import {
  GAME_RULES,
  type JournalDetail,
  type JournalLineInput,
  type JournalReview,
  type JournalRow,
} from '@contikids/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from '../progress/progress.service';
import { RewardsService } from '../rewards/rewards.service';
import { checkEntry, feedback } from './check-entry';

const lemonade = 'M5_LEMONADE_WEEK';
const accountFields = { code: true, name: true } as const;

@Injectable()
export class JournalService {
  constructor(
    private readonly db: PrismaService,
    private readonly progress: ProgressService,
    private readonly rewards: RewardsService,
    private readonly config: ConfigService,
  ) {}

  private async available(studentId: number, db: Prisma.TransactionClient) {
    const scenario = await db.scenario.findUnique({
      where: { code: lemonade },
      select: { id: true, title: true, moduleId: true },
    });
    if (!scenario) return [];
    const states = await this.progress.getModuleStates(studentId, db);
    if (states.some((s) => s.module.id === scenario.moduleId && s.module.status !== 'LOCKED'))
      return [scenario];
    if (this.config.get('JOURNAL_DEMO_ENABLED', '1') !== '1') return [];
    const demo = await db.student.findFirst({
      where: {
        id: studentId,
        username: 'camila_s',
        section: { code: 'DEMO-5A' },
      },
      select: { id: true },
    });
    return demo ? [scenario] : [];
  }

  async list(studentId: number) {
    return (await this.available(studentId, this.db)).map(({ id, title }) => ({ id, title }));
  }

  private async authorize(studentId: number, id: number, db: Prisma.TransactionClient) {
    const allowed = (await this.available(studentId, db)).find((s) => s.id === id);
    if (!allowed)
      throw new ForbiddenException({
        code: 'CONTENT_LOCKED',
        message: 'Este escenario todavía está cerrado.',
      });
    return allowed;
  }

  async detail(studentId: number, id: number): Promise<JournalDetail> {
    const { title } = await this.authorize(studentId, id, this.db);
    const [accounts, exercises] = await Promise.all([
      this.db.ledgerAccount.findMany({ select: accountFields, orderBy: { code: 'asc' } }),
      this.db.practiceExercise.findMany({
        where: { scenarioId: id },
        orderBy: { order: 'asc' },
        select: {
          id: true,
          order: true,
          statement: true,
          hint: true,
          dayLabel: true,
          entries: { where: { studentId }, select: { id: true } },
        },
      }),
    ]);
    return {
      id,
      title,
      accounts,
      exercises: exercises.map(({ entries, ...ex }) => ({ ...ex, registered: entries.length > 0 })),
    };
  }

  async entries(studentId: number, id: number): Promise<JournalRow[]> {
    await this.authorize(studentId, id, this.db);
    const entries = await this.db.journalEntry.findMany({
      where: { studentId, exercise: { scenarioId: id } },
      orderBy: { id: 'asc' },
      include: {
        exercise: { select: { dayLabel: true, statement: true } },
        lines: {
          orderBy: [{ debit: 'desc' }, { id: 'asc' }],
          include: { account: { select: accountFields } },
        },
      },
    });
    return entries.map((entry, i) => ({
      number: i + 1,
      exerciseId: entry.exerciseId,
      ...entry.exercise,
      lines: entry.lines.map((l) => ({
        account: l.account,
        debit: l.debit.toNumber(),
        credit: l.credit.toNumber(),
      })),
    }));
  }

  async review(
    studentId: number,
    exerciseId: number,
    lines: JournalLineInput[],
  ): Promise<JournalReview> {
    return this.db.$transaction(async (tx) => {
      const exercise = await tx.practiceExercise.findUnique({
        where: { id: exerciseId },
        select: { scenarioId: true, solution: true },
      });
      if (!exercise) throw new NotFoundException('Operación no encontrada');
      await this.authorize(studentId, exercise.scenarioId, tx);
      const solution = exercise.solution as unknown as JournalLineInput[];
      const errorCode = checkEntry(lines, solution);
      await tx.journalAttempt.create({
        data: {
          studentId,
          exerciseId,
          submitted: lines.map((l) => ({ ...l })),
          isCorrect: !errorCode,
          errorCode,
        },
      });
      if (errorCode) return { correct: false, errorCode, message: feedback[errorCode] };
      // ON CONFLICT espera al ganador concurrente. Solo el ganador escribe líneas y paga.
      const [entry] = await tx.journalEntry.createManyAndReturn({
        data: { studentId, exerciseId },
        skipDuplicates: true,
        select: { id: true },
      });
      if (!entry) return { correct: true, xpAwarded: 0 };
      for (const { accountCode, debit, credit } of solution) {
        await tx.journalLine.create({
          data: {
            entry: { connect: { id: entry.id } },
            account: { connect: { code: accountCode } },
            debit,
            credit,
          },
        });
      }
      const { xpAwarded } = await this.rewards.grant(
        tx,
        studentId,
        'JOURNAL:' + exerciseId,
        GAME_RULES.journalEntryXp,
      );
      return { correct: true, xpAwarded };
    });
  }
}
