export interface JournalAccount {
  code: string;
  name: string;
}

export interface JournalExercise {
  id: number;
  order: number;
  dayLabel: string;
  statement: string;
  hint: string;
  registered: boolean;
}

export interface JournalScenario {
  ledgerReady?: boolean;
  trialBalanceReady?: boolean;
  id: number;
  title: string;
}

export interface JournalDetail extends JournalScenario {
  exercises: JournalExercise[];
  accounts: JournalAccount[];
}

export interface JournalLineInput {
  accountCode: string;
  debit?: number;
  credit?: number;
}

export interface JournalRow {
  exerciseId: number;
  number: number;
  dayLabel: string;
  statement: string;
  lines: { account: JournalAccount; debit: number; credit: number }[];
}

export type JournalErrorCode =
  | 'MISSING_ACCOUNT'
  | 'MISSING_SIDE'
  | 'WRONG_ACCOUNT'
  | 'WRONG_SIDE'
  | 'UNBALANCED'
  | 'WRONG_AMOUNT';

export type JournalReview =
  | { correct: false; errorCode: JournalErrorCode; message: string }
  | { correct: true; xpAwarded: number };
