import {
  sumTrialRows,
  trialColumns,
  totalKeys,
  trialLabels,
  type LedgerAccount,
  type TrialColumn,
  type TrialSubmission,
  type TrialResult,
  type TrialRow,
} from '@contikids/shared';

// Dos saldos del mismo lado permiten practicar que cuadrar no basta.
const blanks: Record<string, TrialColumn> = {
  '1.1': 'debitBalance',
  '1.3': 'debitBalance',
  '4.1': 'sumCredit',
};

export function calculateTrial(accounts: LedgerAccount[]) {
  const rows = accounts.map((a) => ({
    accountCode: a.accountCode,
    name: a.name,
    sumDebit: a.debit,
    sumCredit: a.credit,
    debitBalance: a.balanceSide === 'DEBIT' ? a.balance : 0,
    creditBalance: a.balanceSide === 'CREDIT' ? a.balance : 0,
  }));
  const netCredit = (code: string) => {
    const row = rows.find((r) => r.accountCode === code);
    return row ? Math.round(row.sumCredit * 100) - Math.round(row.sumDebit * 100) : 0;
  };
  const sales = netCredit('4.1'),
    expenses = -netCredit('5.1');
  return {
    rows,
    totals: sumTrialRows(rows),
    summary: { sales: sales / 100, expenses: expenses / 100, profit: (sales - expenses) / 100 },
  };
}

export function hideAnswers(rows: TrialRow[]) {
  return rows.map((row) => {
    const column = blanks[row.accountCode];
    return column ? { ...row, [column]: null } : row;
  });
}

export function verifyTrial(expected: ReturnType<typeof calculateTrial>, input: TrialSubmission) {
  const issues: Extract<TrialResult, { correct: false }>['issues'] = [];
  for (const [accountCode, column] of Object.entries(blanks)) {
    const row = expected.rows.find((r) => r.accountCode === accountCode);
    const answers = input.cells.filter((c) => c.accountCode === accountCode && c.column === column);
    if (!row || answers.length !== 1 || answers[0]!.amount !== row[column]) {
      const hint =
        column === 'sumCredit'
          ? 'Busca cuánto entró en el Haber de esta cuenta en el Mayor.'
          : 'Resta el Haber al Debe de esta cuenta.';
      issues.push({
        accountCode,
        column,
        message:
          'Revisa ' + (row?.name ?? accountCode) + ' en ' + trialLabels[column] + '. ' + hint,
      });
    }
  }
  for (const column of trialColumns) {
    const key = totalKeys[column];
    if (input.totals[key] !== expected.totals[key])
      issues.push({
        accountCode: null,
        column,
        message: 'Suma otra vez la columna ' + trialLabels[column] + ', de arriba abajo.',
      });
  }
  return issues;
}
