import type { LedgerAccount, LedgerMovement, LedgerSubmission } from '@contikids/shared';

export function groupLedger(lines: (LedgerMovement & { name: string })[]): LedgerAccount[] {
  const groups = new Map<string, LedgerAccount>();
  for (const { name, ...line } of lines) {
    const { accountCode } = line;
    const account: LedgerAccount = groups.get(accountCode) ?? {
      accountCode,
      name,
      movements: [],
      debit: 0,
      credit: 0,
      balance: 0,
      balanceSide: null,
    };
    account.movements.push(line);
    groups.set(accountCode, account);
  }
  for (const a of groups.values()) {
    const total = (side: LedgerMovement['side']) =>
      a.movements.reduce((sum, m) => sum + (m.side === side ? Math.round(m.amount * 100) : 0), 0);
    const debit = total('DEBIT'),
      credit = total('CREDIT');
    a.debit = debit / 100;
    a.credit = credit / 100;
    a.balance = Math.abs(debit - credit) / 100;
    a.balanceSide = debit === credit ? null : debit > credit ? 'DEBIT' : 'CREDIT';
  }
  return [...groups.values()].sort((a, b) => a.accountCode.localeCompare(b.accountCode));
}

export function verifyLedger(accounts: LedgerAccount[], input: LedgerSubmission) {
  const movements = new Map(input.movements.map((m) => [m.lineId, m]));
  const balances = new Map(input.balances.map((b) => [b.accountCode, b.balanceSide]));
  const expected = accounts.flatMap((a) => a.movements);
  if (
    input.movements.length !== expected.length ||
    expected.some((m) => {
      const placed = movements.get(m.lineId);
      return placed?.accountCode !== m.accountCode || placed.side !== m.side;
    })
  )
    return 'Revisa cada renglón del Diario. Busca su cuenta y conserva el lado que tenía.';
  if (
    input.balances.length !== accounts.length ||
    accounts.some((a) => balances.get(a.accountCode) !== a.balanceSide)
  )
    return 'Compara las dos sumas de cada cuenta. ¿Cuál es mayor o son iguales?';
  return null;
}
