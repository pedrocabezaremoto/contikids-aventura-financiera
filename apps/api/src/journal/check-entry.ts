import type { JournalErrorCode, JournalLineInput } from '@contikids/shared';

export const feedback: Record<JournalErrorCode, string> = {
  MISSING_ACCOUNT: 'Fíjate en lo que entra y lo que sale. ¿Qué cuenta te falta?',
  MISSING_SIDE:
    'Coloca una cuenta en el Debe y otra en el Haber para contar los dos lados de la operación.',
  WRONG_ACCOUNT:
    'Una de las cuentas no participa en esta operación. Lee la pista y prueba con otra ficha.',
  WRONG_SIDE: 'Revisa dónde pusiste la cuenta. ¿Recibe en el Debe o entrega en el Haber?',
  UNBALANCED:
    'Los dos lados suman cantidades distintas. Revisa los importes para nivelar la balanza.',
  WRONG_AMOUNT:
    'Mira el importe de la operación y escribe esa cantidad en cada cuenta que corresponda.',
};

function validAmount(n: number) {
  return Number.isFinite(n) && n >= 0 && n <= 99999999.99 && Math.round(n * 100) / 100 === n;
}

/** Compara líneas completas, sin redondear una respuesta para convertirla en acierto. */
export function checkEntry(
  lines: JournalLineInput[],
  solution: JournalLineInput[],
): JournalErrorCode | null {
  if (!lines.length || lines.some((l) => !l.accountCode)) return 'MISSING_ACCOUNT';
  let debitTotal = 0;
  let creditTotal = 0;
  for (const { debit = 0, credit = 0 } of lines) {
    if (!validAmount(debit) || !validAmount(credit)) return 'WRONG_AMOUNT';
    if (debit > 0 && credit > 0) return 'WRONG_SIDE';
    if (debit === 0 && credit === 0) return 'WRONG_AMOUNT';
    debitTotal += Math.round(debit * 100);
    creditTotal += Math.round(credit * 100);
  }
  if (!debitTotal || !creditTotal) return 'MISSING_SIDE';
  const remaining = [...solution];
  for (const line of lines) {
    const index = remaining.findIndex((expected) => expected.accountCode === line.accountCode);
    if (index < 0) return 'WRONG_ACCOUNT';
    const [expected] = remaining.splice(index, 1);
    if (Boolean(expected!.debit) !== Boolean(line.debit)) return 'WRONG_SIDE';
  }
  if (remaining.length) return 'MISSING_ACCOUNT';
  if (debitTotal !== creditTotal) return 'UNBALANCED';
  return lines.some(
    (l) =>
      !solution.some(
        (s) =>
          s.accountCode === l.accountCode &&
          (s.debit ?? 0) === (l.debit ?? 0) &&
          (s.credit ?? 0) === (l.credit ?? 0),
      ),
  )
    ? 'WRONG_AMOUNT'
    : null;
}
