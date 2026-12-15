import { z } from 'zod';

const side = z.enum(['DEBIT', 'CREDIT']);
const code = z.string().min(1).max(32);
const id = z.number().int().positive();
const amount = z.number().finite().nonnegative();
const placement = z.object({ lineId: id, accountCode: code, side }).strict();
const balance = z.object({ accountCode: code, balanceSide: side.nullable() }).strict();

export const ledgerSubmission = z
  .object({
    movements: z.array(placement).max(192),
    balances: z.array(balance).max(32),
  })
  .strict();
export const ledgerMovement = placement.extend({
  entryId: id,
  number: id,
  dayLabel: z.string(),
  amount,
});
export const ledgerAccount = balance.extend({
  name: z.string(),
  movements: z.array(ledgerMovement),
  debit: amount,
  credit: amount,
  balance: amount,
});
export const ledgerDetail = z.object({
  accounts: z.array(ledgerAccount),
  ready: z.boolean(),
  completed: z.boolean(),
});
export const ledgerResult = z.discriminatedUnion('correct', [
  z.object({ correct: z.literal(true), xpAwarded: z.number().int().nonnegative() }),
  z.object({ correct: z.literal(false), message: z.string() }),
]);
export type LedgerSubmission = z.infer<typeof ledgerSubmission>;
export type LedgerMovement = z.infer<typeof ledgerMovement>;
export type LedgerAccount = z.infer<typeof ledgerAccount>;
export type LedgerDetail = z.infer<typeof ledgerDetail>;
export type LedgerResult = z.infer<typeof ledgerResult>;
