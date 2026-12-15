import type { JournalErrorCode, JournalLineInput } from '@contikids/shared';

export const feedback: Record<JournalErrorCode, string> = {
  MISSING_ACCOUNT:
    'Cuenta la historia en dos partes. ¿Qué recibes o qué deuda baja? ¿De dónde sale el dinero? Busca la ficha que falta.',
  MISSING_SIDE:
    'Mira el lado vacío. En el Debe va lo que recibes o la deuda que baja. En el Haber, lo que sale o de dónde viene. ¿Qué falta contar?',
  WRONG_ACCOUNT:
    'Imagina el puesto antes y después. ¿Qué cambió? Busca una ficha para ese cambio y otra para explicar de dónde vino.',
  WRONG_SIDE:
    'Sigue el recorrido del dinero. ¿Qué recibes o qué deuda baja? Mira el Debe. Luego revisa en el Haber qué sale o de dónde viene.',
  UNBALANCED:
    'Compara las dos sumas. ¿Qué lado pesa más? Vuelve a leer la cantidad y revisa una ficha a la vez.',
  WRONG_AMOUNT:
    'Busca el precio o la cantidad en la historia. Compara sus cifras con las del Debe y después con las del Haber.',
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
