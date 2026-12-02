/** Texto del teclado propio: conserva la coma mientras el alumno escribe céntimos. */
export function editAmount(value: string, key: string) {
  if (key === '⌫') return value.slice(0, -1);
  if (key === ',') return value.includes(',') ? value : (value || '0') + ',';
  const next = (value + key).replace(/^0+(?=\d)/, '');
  return /^\d{1,8}(,\d{0,2})?$/.test(next) ? next : value;
}

export function asAmount(value: string) {
  return Number(value.replace(',', '.'));
}
