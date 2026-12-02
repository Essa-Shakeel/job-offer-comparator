// Pure math for Job Offer Comparator. No DOM: unit-tested in Node.
// Percent inputs (5 = 5%) are divided by 100 here. A work year is 52 weeks minus PTO weeks (5-day weeks).

export const MAX_OFFERS = 4;
const WORKDAYS = 260; // 52 weeks x 5 days, used to value one PTO day
const n0 = (x) => Math.max(0, Number(x) || 0);
const pct = (x) => n0(x) / 100;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/**
 * One offer, in dollars and hours per year.
 * Match = base x min(match %, cap %). Signing bonus is spread evenly over signingYears.
 * Commute: round trip minutes x office days x weeks worked. Office days = 5 minus remote days.
 * Effective hourly = total comp / (work hours + commute hours), the spec's formula.
 */
export function evaluate(o, { matchCap = 6, signingYears = 2 } = {}) {
  const base = n0(o.base);
  const bonus = base * pct(o.bonus);
  const match = base * Math.min(pct(o.match), pct(matchCap));
  const signing = n0(o.signing) / Math.max(1, n0(signingYears));
  const cash = base + bonus + signing;
  const totalComp = cash + n0(o.equity) + match + n0(o.benefits);

  const weeks = Math.max(0, 52 - n0(o.pto) / 5);
  const officeDays = clamp(5 - n0(o.remote), 0, 5) * weeks;
  const commuteHours = (n0(o.commute) * 2 / 60) * officeDays;
  const commuteCost = n0(o.commuteCost) * officeDays;
  const workHours = n0(o.hours) * weeks;
  const allHours = workHours + commuteHours;

  return {
    cash,
    bonus,
    match,
    signing,
    ptoValue: n0(o.pto) * base / WORKDAYS,
    totalComp,
    commuteHours,
    commuteCost,
    net: totalComp - commuteCost,
    workHours,
    allHours,
    effective: allHours > 0 ? totalComp / allHours : null,
    growth: clamp(Number(o.growth) || 1, 1, 5),
  };
}

/**
 * Compare up to four offers with user weights for money, time and growth.
 * Scores run 0 to 100. Money: net comp against the best offer. Time: fewest total hours against this one.
 * Growth: rating / 5. Weights are relative and need not add to 100.
 */
export function compare({ offers = [], matchCap = 6, signingYears = 2, weights = {} } = {}) {
  const named = offers.filter((o) => String(o.name ?? '').trim());
  const list = named
    .slice(0, MAX_OFFERS)
    .map((o) => ({ name: String(o.name).trim(), ...evaluate(o, { matchCap, signingYears }) }));
  const wM = n0(weights.money), wT = n0(weights.time), wG = n0(weights.growth);
  const wSum = wM + wT + wG;
  const bestNet = Math.max(0, ...list.map((x) => x.net));
  const hrs = list.map((x) => x.allHours).filter((h) => h > 0);
  const fewest = hrs.length ? Math.min(...hrs) : 0;

  const rows = list.map((x) => {
    const money = bestNet > 0 ? Math.max(0, x.net) / bestNet : 0;
    const time = x.allHours > 0 ? fewest / x.allHours : 0;
    const score = wSum > 0 ? (100 * (wM * money + wT * time + wG * (x.growth / 5))) / wSum : 0;
    return { ...x, score };
  }).sort((a, b) => b.score - a.score).map((x, i) => ({ ...x, rank: i + 1 }));

  return { rows, extra: Math.max(0, named.length - MAX_OFFERS) };
}
