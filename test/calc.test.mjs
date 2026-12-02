import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, compare } from '../js/calc.js';

const near = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

test('base 80000 with a 5% bonus is 84000 cash', () => {
  near(evaluate({ base: 80000, bonus: 5 }).cash, 84000);
});

test('employer match is capped: 6% asked, 4% cap on 80000 = 3200', () => {
  const r = evaluate({ base: 80000, match: 6 }, { matchCap: 4 });
  near(r.match, 3200);
  near(r.totalComp, 83200);
});

test('a 20000 signing bonus spread over 4 years adds 5000 a year', () => {
  near(evaluate({ base: 80000, signing: 20000 }, { signingYears: 4 }).cash, 85000);
});

test('commute: 30 min each way, 3 office days x 52 weeks = 156 days, 156 hours and 1872 dollars', () => {
  const r = evaluate({ base: 80000, hours: 40, remote: 2, commute: 30, commuteCost: 12, pto: 0 });
  near(r.commuteHours, 156, 1e-9);
  near(r.commuteCost, 1872, 1e-9);
  near(r.workHours, 2080, 1e-9);
  near(r.allHours, 2236, 1e-9);
  // 80000 / 2236 = 35.78 an hour, counting the commute as time you give up
  near(r.effective, 80000 / 2236, 1e-9);
});

test('15 PTO days: worth 15 x 80000 / 260 = 4615.38 and cut 3 weeks from the work year', () => {
  const r = evaluate({ base: 80000, pto: 15, hours: 40, remote: 5 });
  near(r.ptoValue, 4615.38, 0.01);
  near(r.workHours, 1960, 1e-9);
  near(r.commuteHours, 0, 1e-9);
});

test('weights on money only rank the offer with more net pay first, and score it against the best', () => {
  const r = compare({
    offers: [
      { name: 'Windsor hybrid', base: 80000 },
      { name: 'Toronto', base: 75000, bonus: 20 },
    ],
    weights: { money: 1, time: 0, growth: 0 },
  });
  assert.deepEqual(r.rows.map((x) => x.name), ['Toronto', 'Windsor hybrid']);
  near(r.rows[0].score, 100, 1e-9);
  near(r.rows[1].score, 100 * 80000 / 90000, 0.001);
});

test('growth weight only: a rating of 5 scores 100, a rating of 3 scores 60', () => {
  const r = compare({
    offers: [{ name: 'A', base: 80000, growth: 3 }, { name: 'B', base: 80000, growth: 5 }],
    weights: { money: 0, time: 0, growth: 1 },
  });
  assert.equal(r.rows[0].name, 'B');
  near(r.rows[0].score, 100, 1e-9);
  near(r.rows[1].score, 60, 1e-9);
});

test('no hours gives a null hourly rate, empty input gives no rows, and a fifth offer is ignored', () => {
  assert.equal(evaluate({ base: 50000 }).effective, null);
  const empty = compare({});
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.extra, 0);
  const five = compare({ offers: [1, 2, 3, 4, 5].map((i) => ({ name: `O${i}`, base: 50000 + i })) });
  assert.equal(five.rows.length, 4);
  assert.equal(five.extra, 1);
});
