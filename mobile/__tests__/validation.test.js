import { validateLogin, validatePlan, validateReview } from '../src/validation';

test.each([
  ['salah', 'demo123', false],
  ['wisatawan@demo.test', '', false],
  [' wisatawan@demo.test ', 'demo123', true],
])('validasi login %s', (email, password, valid) => {
  expect(validateLogin(email, password) === '').toBe(valid);
});

test.each([
  ['2026/12/13', '', false],
  ['2026-02-30', '', false],
  ['2026-11-30', '', false],
  ['2026-12-13', 'a'.repeat(301), false],
  ['2026-12-13', 'Berangkat pagi', true],
])('validasi tanggal rencana %s', (date, note, valid) => {
  expect(validatePlan(date, note, '2026-12-06') === '').toBe(valid);
});

test.each([[0, '', false], [3.5, '', false], [5, 'a'.repeat(1001), false], [5, 'Asri', true]])(
  'validasi rating %s', (rating, comment, valid) => {
    expect(validateReview(rating, comment) === '').toBe(valid);
  },
);
