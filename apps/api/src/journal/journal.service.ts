import { groupLedger, verifyLedger } from './ledger';
import { calculateTrial, hideAnswers, verifyTrial } from './trial-balance';
import { trialSubmission, type TrialDetail, type TrialResult } from '@contikids/shared';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import {
  GAME_RULES,
  type LedgerDetail,
  type LedgerSubmission,
  type LedgerResult,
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
    const scenarios = await this.available(studentId, this.db);
    return Promise.all(
      scenarios.map(async ({ id, title }) => {
        const ready = await this.ready(studentId, id, this.db);
        const closed =
          ready &&
          (await this.db.rewardGrant.findUnique({
            where: { studentId_key: { studentId, key: 'LEDGER:' + id } },
            select: { id: true },
          }));
        return {
          id,
          title,
          ...(ready ? { ledgerReady: true } : {}),
          ...(closed ? { trialBalanceReady: true } : {}),
        };
      }),
    );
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

  private async ready(studentId: number, scenarioId: number, db: Prisma.TransactionClient) {
    const exercises = await db.practiceExercise.findMany({
      where: { scenarioId },
      select: { entries: { where: { studentId }, select: { id: true } } },
    });
    return exercises.length === 6 && exercises.every((e) => e.entries.length === 1);
  }

  async ledger(
    studentId: number,
    id: number,
    db: Prisma.TransactionClient = this.db,
  ): Promise<LedgerDetail> {
    await this.authorize(studentId, id, db);
    const entries = await db.journalEntry.findMany({
      where: { studentId, exercise: { scenarioId: id } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        exercise: { select: { dayLabel: true } },
        lines: { orderBy: { id: 'asc' }, include: { account: { select: accountFields } } },
      },
    });
    const accounts = groupLedger(
      entries.flatMap((e, i) =>
        e.lines.map((l) => ({
          entryId: e.id,
          number: i + 1,
          dayLabel: e.exercise.dayLabel,
          lineId: l.id,
          accountCode: l.account.code,
          name: l.account.name,
          side: l.debit.gt(0) ? ('DEBIT' as const) : ('CREDIT' as const),
          amount: l.debit.plus(l.credit).toNumber(),
        })),
      ),
    );
    const completed = await db.rewardGrant.findUnique({
      where: { studentId_key: { studentId, key: 'LEDGER:' + id } },
    });
    const ready =
      entries.length === 6 &&
      entries.every((e) => e.lines.length > 0) &&
      (await this.ready(studentId, id, db));
    return { accounts, ready, completed: !!completed };
  }

  async complete(studentId: number, id: number, input: LedgerSubmission): Promise<LedgerResult> {
    return this.db.$transaction(async (tx) => {
      const ledger = await this.ledger(studentId, id, tx);
      if (!ledger.ready)
        return { correct: false, message: 'Primero registra los seis días en el Diario.' };
      const message = verifyLedger(ledger.accounts, input);
      if (message) return { correct: false, message };
      const { xpAwarded } = await this.rewards.grant(
        tx,
        studentId,
        'LEDGER:' + id,
        GAME_RULES.ledgerCompletionXp,
      );
      return { correct: true, xpAwarded };
    });
  }

  private async requireTrial(studentId: number, id: number, db: Prisma.TransactionClient) {
    const ledger = await this.ledger(studentId, id, db);
    if (!ledger.ready || !ledger.completed)
      throw new ForbiddenException({
        code: 'LEDGER_REQUIRED',
        message: 'Completa primero las cajas T del Libro Mayor.',
      });
    return calculateTrial(ledger.accounts);
  }

  async trialBalance(studentId: number, id: number): Promise<TrialDetail> {
    const { rows, summary } = await this.requireTrial(studentId, id, this.db);
    const grant = await this.db.rewardGrant.findUnique({
      where: { studentId_key: { studentId, key: 'TRIAL_BALANCE:' + id } },
    });
    return {
      rows: grant ? rows : hideAnswers(rows),
      completed: !!grant,
      summary: grant ? summary : null,
    };
  }

  async completeTrial(studentId: number, id: number, body: unknown): Promise<TrialResult> {
    return this.db.$transaction(async (tx) => {
      const expected = await this.requireTrial(studentId, id, tx);
      const parsed = trialSubmission.safeParse(body);
      if (!parsed.success)
        throw new BadRequestException('Completa las tres casillas y revisa los totales.');
      const issues = verifyTrial(expected, parsed.data);
      if (issues.length) return { correct: false, issues };
      const { xpAwarded } = await this.rewards.grant(
        tx,
        studentId,
        'TRIAL_BALANCE:' + id,
        GAME_RULES.trialBalanceCompletionXp,
      );
      return { correct: true, xpAwarded, summary: expected.summary, totals: expected.totals };
    });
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
