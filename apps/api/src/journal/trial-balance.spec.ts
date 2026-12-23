import { calculateTrial } from './trial-balance';
import { groupLedger } from './ledger';

it('calcula los importes desde los movimientos, incluso con céntimos y saldos en cero', () => {
  const accounts = groupLedger(
    (
      [
        ['4.1', 'CREDIT', 80.2],
        ['5.1', 'DEBIT', 20.1],
        ['1.1', 'DEBIT', 60.1],
        ['2.1', 'DEBIT', 10],
        ['2.1', 'CREDIT', 10],
      ] as const
    ).map(([accountCode, side, amount], lineId) => ({
      accountCode,
      side,
      amount,
      lineId,
      name: accountCode,
      entryId: 1,
      dayLabel: 'Día 1',
      number: 1,
    })),
  );
  const result = calculateTrial(accounts);
  expect(result.summary).toEqual({ sales: 80.2, expenses: 20.1, profit: 60.1 });
  expect(result.rows[1]).toMatchObject({ accountCode: '2.1', debitBalance: 0, creditBalance: 0 });
  expect(result.totals).toEqual({
    totalSumDebit: 90.2,
    totalSumCredit: 90.2,
    totalDebitBalance: 80.2,
    totalCreditBalance: 80.2,
  });
});
