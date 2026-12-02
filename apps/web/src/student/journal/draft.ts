export type Side = 'debit' | 'credit';
export const sideNames = { debit: 'Debe', credit: 'Haber' } as const;
export type DraftLine = { accountCode: string; side: Side; amount: string };
