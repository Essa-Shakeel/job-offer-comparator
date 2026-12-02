// UI wiring for Job Offer Comparator.
import { $, money, num, kpis, table, rowEditor, onInput, readForm, ready } from './ui.js';
import { barChart } from './chart.js';
import { compare } from './calc.js';

const DEFAULTS = [
  { name: 'Brightpath Analytics (Windsor)', base: 78000, bonus: 5, equity: 0, match: 4, benefits: 3200, pto: 15, hours: 37.5, remote: 3, commute: 20, commuteCost: 6.5, signing: 0, growth: 4 },
  { name: 'Northline Freight (Toronto)', base: 84000, bonus: 8, equity: 2500, match: 5, benefits: 2400, pto: 10, hours: 40, remote: 1, commute: 65, commuteCost: 18.5, signing: 5000, growth: 3 },
];

const editor = rowEditor($('#offers'), {
  columns: [
    { key: 'name', label: 'Offer', type: 'text', placeholder: 'e.g. Brightpath Analytics' },
    { key: 'base', label: 'Base ($)', type: 'number', min: 0 },
    { key: 'bonus', label: 'Bonus (%)', type: 'number', min: 0 },
    { key: 'equity', label: 'Equity per year ($)', type: 'number', min: 0 },
    { key: 'match', label: 'Match (% of salary)', type: 'number', min: 0 },
    { key: 'benefits', label: 'Benefits per year ($)', type: 'number', min: 0 },
    { key: 'pto', label: 'PTO days', type: 'number', min: 0 },
    { key: 'hours', label: 'Hours per week', type: 'number', min: 0 },
    { key: 'remote', label: 'Remote days per week', type: 'number', min: 0 },
    { key: 'commute', label: 'Commute one way (min)', type: 'number', min: 0 },
    { key: 'commuteCost', label: 'Commute per office day ($)', type: 'number', min: 0 },
    { key: 'signing', label: 'Signing bonus ($)', type: 'number', min: 0 },
    { key: 'growth', label: 'Growth rating (1-5)', type: 'number', min: 1 },
  ],
  rows: DEFAULTS,
  blank: { name: '', base: 0, bonus: 0, equity: 0, match: 0, benefits: 0, pto: 15, hours: 40, remote: 0, commute: 0, commuteCost: 0, signing: 0, growth: 3 },
  addLabel: '+ Add offer',
  onChange: () => render(),
});

function render() {
  const f = readForm($('#inputs'));
  const r = compare({
    offers: editor.get(),
    matchCap: f.matchCap,
    signingYears: f.signingYears,
    weights: { money: f.weightMoney, time: f.weightTime, growth: f.weightGrowth },
  });
  const top = r.rows[0];

  kpis($('#kpis'), [
    { label: 'Offers compared', value: num(r.rows.length) },
    { label: 'Top pick', value: top ? top.name : 'None', tone: 'main' },
    { label: 'Top score (out of 100)', value: top ? num(top.score, 1) : 'n/a', tone: 'good' },
    { label: 'Pay per hour after commute', value: top ? money(top.effective) : 'n/a' },
  ]);

  const parts = [];
  if (!top) parts.push('Add an offer to compare it.');
  else {
    parts.push(`${top.name} ranks first with a score of ${num(top.score, 1)}.`);
    if (top.effective !== null) parts.push(`Counting the commute, it pays ${money(top.effective)} an hour.`);
  }
  if (r.extra) parts.push(`${num(r.extra)} more ${r.extra === 1 ? 'offer is' : 'offers are'} past the four-offer limit and not scored.`);
  $('#verdict').textContent = parts.join(' ');

  table($('#table'), ['Rank', 'Offer', 'Cash', 'Total comp', 'Net of commute', 'Commute hours a year', 'PTO value', 'Pay per hour', 'Score'],
    r.rows.map((x) => [x.rank, x.name, money(x.cash, 0), money(x.totalComp, 0), money(x.net, 0), num(x.commuteHours),
      money(x.ptoValue, 0), money(x.effective), num(x.score, 1)]),
    { num: [0, 2, 3, 4, 5, 6, 7, 8], highlight: r.rows.length ? [0] : [] });

  barChart($('#chart'), {
    labels: r.rows.map((x) => x.name),
    series: [{ name: 'Score', data: r.rows.map((x) => x.score) }],
    y: (v) => num(v, 0),
  });
}

onInput($('#inputs'), render);
render(); ready();
