import { expect, it } from 'vitest';
import { asAmount, editAmount } from './amount';

it('permite cero inicial, coma y como máximo dos céntimos', () => {
  const value = [...'000,055'].reduce(editAmount, '');
  expect(value).toBe('0,05');
  expect(asAmount(value)).toBe(0.05);
  expect(editAmount('', ',')).toBe('0,');
  expect(editAmount(value, ',')).toBe(value);
});
it('corrige un dígito y respeta el máximo de Decimal(10,2)', () => {
  expect(editAmount('30', '⌫')).toBe('3');
  expect(editAmount('99999999', '1')).toBe('99999999');
});
