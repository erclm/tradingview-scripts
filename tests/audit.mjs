// Read the checksum-verified Binance fixtures produced by btc.py.
// node audit.mjs [btc-audit|eth-audit|btc-earlier|eth-earlier] [15|60|240|1440] [--json]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate, replay } from './pine.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const args = process.argv.slice(2).filter(a => a !== '--json');
const [sample = 'btc-audit', interval = '60'] = args;
assert.ok(['btc-audit', 'eth-audit', 'btc-earlier', 'eth-earlier'].includes(sample));
assert.ok(['15', '60', '240', '1440'].includes(interval));
const { candles, funding } = JSON.parse(read(sample + '.json'));
const bars = aggregate(candles, Number(interval));
const code = read('../crayon.pine');
const start = sample.endsWith('earlier') ? 10 : bars.findIndex(b => b.openTime >= Date.UTC(2024, 0, 1));
assert.ok(start >= 10 && start + 6 < bars.length);
const events = [], age = [], unit = [], extremes = [];
for (let i = 0; i < bars.length; i += 16000) {
  const from = Math.max(0, i - 750);
  const block = bars.slice(from, i + 16000);
  const out = await replay(code, block, {}, interval === '1440' ? '1D' : interval,
    'crypto', undefined, sample.startsWith('btc') ? 10 : 100);
  const codes = out.series('Closed event');
  assert.deepEqual(out.calls.map(a => a.bar_index), codes.flatMap((v, j) => v ? [j] : []));
  assert.deepEqual(out.colors('Candle tint'), out.colors('Crayon'));
  if (from) assert.deepEqual(codes.slice(i - from - 20, i - from), events.slice(-20));
  for (const [list, key] of [[events, 'Closed event'], [age, 'Two-bar turn'],
    [unit, 'Typical range'], [extremes, 'Failed extreme']]) {
    list.push(...out.series(key).slice(i - from));
  }
}
assert.equal(events.length, bars.length);
let k = 0, accrued = 0;
const carry = bars.map(b => {
  while (k < funding.length && funding[k][0] <= b.openTime) accrued += funding[k++][1];
  return accrued;
});
const pivots = [-1, 1].flatMap(side => [0, 1].map(lag =>
  ({ side, lag, turns: 0, held: 0, fresh: 0, freshHeld: 0, far: 0, farHeld: 0 })));
const names = { '-1': 'pink', '1': 'mint', '2': 'blue', '-2': 'orange' };
const paint = { pink: 0, mint: 0, blue: 0, orange: 0 };
const families = Object.fromEntries(['turn', 'break', 'combined'].map(name =>
  [name, { last: -Infinity, net: 0, n: 0, sumSide: 0 }]));
let allMoves = 0, breakMoves = 0, breaks = 0, grossSum = 0;
const fees = 20000 * Math.log1p(-.001);
for (let i = start; i < bars.length; i++) {
  const event = events[i];
  if (event) paint[names[event]]++;
  // Keep all six following opens available for the common evaluation sample.
  if (i + 6 >= bars.length) continue;
  assert.ok(unit[i] > 0);
  const future = bars.slice(i + 1, i + 6);
  const entry = future[0].open;
  const moved = future.some(b => Math.abs(b.close - entry) >= 2 * unit[i] - 1e-9);
  allMoves += +moved;
  if (Math.abs(event) === 2) {
    breaks++;
    breakMoves += +moved;
  }
  for (const p of pivots) {
    const j = i - p.lag;
    const price = p.side < 0 ? b => b.high : b => -b.low;
    const pivot = price(bars[j]);
    const turn = event === p.side && age[i] === p.lag;
    const fresh = j >= 10 && bars.slice(j - 10, j).every(b => price(b) < pivot)
      && price(bars[i]) <= pivot;
    if (turn) assert.ok(fresh && Math.abs(extremes[i] + p.side * pivot) < 1e-7);
    if (!fresh) continue;
    const held = Number(future.every(b => price(b) <= pivot));
    p.fresh++;
    p.freshHeld += held;
    if (pivot + p.side * bars[i].close >= unit[j] - 1e-9) {
      p.far++;
      p.farHeld += held;
    }
    if (turn) {
      p.turns++;
      p.held += held;
    }
  }
  // Exclude funding at entry, include it at exit. Skipping overlapping
  // five-bar trades is separate for each family and the combined simulation.
  const bp = 10000 * (Math.log(bars[i + 6].open / entry) - (carry[i + 6] - carry[i + 1]));
  grossSum += bp;
  if (!event) continue;
  for (const key of ['combined', Math.abs(event) === 1 ? 'turn' : 'break']) {
    const book = families[key];
    if (i - book.last < 5) continue;
    book.last = i;
    book.n++;
    book.sumSide += Math.sign(event);
    book.net += Math.sign(event) * bp + fees;
  }
}
const n = bars.length - start - 6;
const count = key => pivots.reduce((sum, p) => sum + p[key], 0);
const weighted = (a, b) => pivots.reduce((sum, p) => sum + p.turns * p[a] / p[b], 0) / count('turns');
const trades = Object.fromEntries(Object.entries(families).map(([name, b]) =>
  [name, { n: b.n, netBp: b.net / b.n, sameSignBaselineBp: grossSum / n * b.sumSide / b.n + fees }]));
const report = {
  sample, minutes: Number(interval), firstOpen: new Date(bars[start].openTime).toISOString(),
  lastClose: new Date(bars.at(-1).closeTime).toISOString(), scored: bars.length - start, paint,
  eligible: n, turns: count('turns'), held: count('held'), ageMatched: weighted('freshHeld', 'fresh'),
  distanceMatched: weighted('farHeld', 'far'), breaks, breakMoves, allMoves, trades, pivots,
};
if (process.argv.includes('--json')) console.log(JSON.stringify(report));
else {
  const { trades, pivots, ...summary } = report;
  console.log(summary);
  console.table(trades);
  console.table(pivots);
}
