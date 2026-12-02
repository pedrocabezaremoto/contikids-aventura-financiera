import type { JournalLineInput } from '@contikids/shared';
import { LEMONADE_SCENARIO } from '../../prisma/seed-data';
import { checkEntry } from './check-entry';

const expected = [
  { accountCode: '1.1', debit: 100 },
  { accountCode: '3.1', credit: 100 },
];
it.each(LEMONADE_SCENARIO.exercises)(
  'acepta los importes y cuentas aprobados del día $order en cualquier orden',
  (ex) => {
    expect(checkEntry([...ex.solution].reverse(), ex.solution)).toBeNull();
  },
);
it.each<[JournalLineInput[], string]>([
  [[], 'MISSING_ACCOUNT'],
  [[expected[0]!], 'MISSING_SIDE'],
  [[{ accountCode: '1.2', debit: 100 }, expected[1]!], 'WRONG_ACCOUNT'],
  [
    [
      { accountCode: '3.1', debit: 100 },
      { accountCode: '1.1', credit: 100 },
    ],
    'WRONG_SIDE',
  ],
  [[{ accountCode: '1.1', debit: 99 }, expected[1]!], 'UNBALANCED'],
  [
    [
      { accountCode: '1.1', debit: 10 },
      { accountCode: '3.1', credit: 10 },
    ],
    'WRONG_AMOUNT',
  ],
  [[{ accountCode: '1.1', debit: 100.001 }, expected[1]!], 'WRONG_AMOUNT'],
  [[{ accountCode: '1.1', debit: -1 }, expected[1]!], 'WRONG_AMOUNT'],
  [[{ accountCode: '1.1', debit: 100, credit: 1 }, expected[1]!], 'WRONG_SIDE'],
  [
    [{ accountCode: '1.1', debit: 50 }, { accountCode: '1.1', debit: 50 }, expected[1]!],
    'WRONG_ACCOUNT',
  ],
])('explica el primer error de %j', (lines, error) =>
  expect(checkEntry(lines, expected)).toBe(error),
);
