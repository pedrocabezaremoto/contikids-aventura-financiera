import { z } from 'zod';

const money = z
  .number()
  .nonnegative()
  .max(99999999.99)
  .refine((n) => Math.round(n * 100) / 100 === n);
export const trialColumns = ['sumDebit', 'sumCredit', 'debitBalance', 'creditBalance'] as const;
export type TrialColumn = (typeof trialColumns)[number];
export const trialLabels = {
  sumDebit: 'Suma Debe',
  sumCredit: 'Suma Haber',
  debitBalance: 'Saldo deudor',
  creditBalance: 'Saldo acreedor',
} as const;
export const totalKeys = {
  sumDebit: 'totalSumDebit',
  sumCredit: 'totalSumCredit',
  debitBalance: 'totalDebitBalance',
  creditBalance: 'totalCreditBalance',
} as const;
export const trialTotals = z
  .object({
    totalSumDebit: money,
    totalSumCredit: money,
    totalDebitBalance: money,
    totalCreditBalance: money,
  })
  .strict();
const code = z.string().min(1).max(32);
const cell = z.object({ accountCode: code, column: z.enum(trialColumns) });
export const trialRow = z.object({
  accountCode: code,
  name: z.string(),
  sumDebit: money.nullable(),
  sumCredit: money.nullable(),
  debitBalance: money.nullable(),
  creditBalance: money.nullable(),
});
export const weeklySummary = z.object({
  sales: money,
  expenses: money,
  profit: z.number().finite(),
});
export const trialDetail = z.object({
  rows: z.array(trialRow),
  completed: z.boolean(),
  summary: weeklySummary.nullable(),
});
export const trialSubmission = z
  .object({
    cells: z.array(cell.extend({ amount: money }).strict()).length(3),
    totals: trialTotals,
  })
  .strict();
export const trialResult = z.discriminatedUnion('correct', [
  z.object({
    correct: z.literal(false),
    issues: z
      .array(
        z.object({
          accountCode: code.nullable(),
          column: z.enum(trialColumns),
          message: z.string(),
        }),
      )
      .min(1),
  }),
  z.object({
    correct: z.literal(true),
    xpAwarded: z.number().int().nonnegative(),
    summary: weeklySummary,
    totals: trialTotals,
  }),
]);
export type TrialRow = z.infer<typeof trialRow>;
export type TrialTotals = z.infer<typeof trialTotals>;
export type WeeklySummary = z.infer<typeof weeklySummary>;
export type TrialDetail = z.infer<typeof trialDetail>;
export type TrialSubmission = z.infer<typeof trialSubmission>;
export type TrialResult = z.infer<typeof trialResult>;

// Cada celda vacía aporta cero al indicador mientras se completa la tabla.
export function sumTrialRows(rows: TrialRow[]): TrialTotals {
  const sum = (column: TrialColumn) =>
    rows.reduce((n, row) => n + Math.round((row[column] ?? 0) * 100), 0) / 100;
  return {
    totalSumDebit: sum('sumDebit'),
    totalSumCredit: sum('sumCredit'),
    totalDebitBalance: sum('debitBalance'),
    totalCreditBalance: sum('creditBalance'),
  };
}
