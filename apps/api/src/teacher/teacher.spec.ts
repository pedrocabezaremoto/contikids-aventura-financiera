import { hardestModule } from './teacher.service';

const a = { code: 'M1', title: 'Uno', sum: 90, count: 2 };
const b = { code: 'M2', title: 'Dos', sum: 120, count: 3 };

it('compara medias y devuelve solo el módulo de menor nota', () => {
  expect(hardestModule([a, b])).toEqual({ code: 'M2', title: 'Dos' });
});
it('omite módulos con un solo intento y exige dos comparables', () => {
  expect(hardestModule([a, { ...b, count: 1, sum: 10 }])).toBeNull();
});
it('no desempata arbitrariamente', () => {
  expect(hardestModule([a, { ...b, sum: 135 }])).toBeNull();
});
