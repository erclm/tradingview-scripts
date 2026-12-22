// Run python3 tests/equities.py first. Use --json for the underlying counts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { booksFor, record, shades as names } from './paired.mjs';
import { candle, replay } from './legacy.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const prices = JSON.parse(read('equities-data.json'));
const crayon = read('../crayon.pine'), ribbon = read('../cold-ribbon.pine');
const day = 86_400_000, start = Date.parse('2015-01-01');
const percent = (k, n) => n ? +(100 * k / n).toFixed(2) : null;
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[Math.floor(sorted.length / 2)] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
};

// Label weeks by Friday even on holidays. Preserve the first adjusted open
// and last adjusted close. Raw OHLC, including gaps, drives both Pine scripts.
function series(symbol, weekly) {
  const bars = [];
  for (const [date, o, h, l, c, v, adjOpen, adjClose] of prices[symbol]) {
    const t = Date.parse(date);
    const label = weekly ? t + (5 - new Date(t).getUTCDay()) * day : t;
    const last = bars.at(-1);
    if (weekly && last?.openTime === label) {
      last.high = Math.max(last.high, h);
      last.low = Math.min(last.low, l);
      last.close = c;
      last.adjClose = adjClose;
      last.volume += v;
    } else {
      bars.push({ ...candle([o, h, l, c, v], label, day), adjOpen, adjClose });
    }
  }
  return bars;
}

async function audit(symbol, type, weekly) {
  const tf = weekly ? '1W' : '1D', bars = series(symbol, weekly);
  const first = bars.findIndex(b => b.openTime >= start);
  assert.ok(first >= 100);
  const sample = { symbol, tf, bars: bars.length - first, recentBars: weekly ? 52 : 250 };
  assert.equal(sample.bars, weekly ? 625 : 3009);
  const paint = await replay(crayon, bars, {}, tf, type);
  const band = await replay(ribbon, bars, {}, tf, type);
  const events = paint.series('Closed event'), lag = paint.series('Two-bar turn');
  const follow = paint.series('Follow-through');
  const unit = paint.series('Typical range'), levels = paint.series('Failed extreme');
  const trend = band.series('Trend state'), range = band.series('In range');
  assert.deepEqual(paint.colors('Candle tint'), paint.colors('Crayon'));
  assert.deepEqual(paint.calls.map(a => a.bar_index), events.flatMap((v, i) => v ? [i] : []));
  const opens = new Map((symbol === 'SPX' ? series('SPY', weekly) : bars).map(b => [b.openTime, b.adjOpen]));
  const counts = {}, returns = {};
  for (const [code, color] of Object.entries(names)) {
    counts[color] = events.slice(-sample.recentBars).filter(v => v === Number(code)).length;
    returns[color] = [];
  }
  const risk = Object.fromEntries(['teal', 'rose', 'chop', 'range', 'all'].map(k => [k, { n: 0, hits: 0 }]));
  const pivots = [-1, 1].flatMap(side => [0, 1].map(age =>
    ({ side, age, n: 0, held: 0, all: 0, allHeld: 0, far: 0, farHeld: 0 })));
  const threshold = weekly ? .07 : .03;
  const captured = { pivots: 0, same: 0, next: 0, spent: [] };
  const books = booksFor('turn', 'break', 'combined', 'follow');
  let breaks = 0, moved = 0, ordinary = 0;
  for (let i = first; i + 5 < bars.length; i++) {
    const future = bars.slice(i + 1, i + 6), entry = future[0];
    const shade = range[i] ? 'range' : trend[i] > 0 ? 'teal' : trend[i] < 0 ? 'rose' : 'chop';
    const loss = future.some(b => b.adjClose / entry.adjOpen - 1 <= -threshold);
    for (const row of [risk[shade], risk.all]) {
      row.n++;
      row.hits += Number(loss);
    }
    // Reverse the question. Count all local extrema surviving five future wicks
    // from the pivot, including those for which Crayon gave no signal.
    for (const side of [-1, 1]) {
      const price = b => side < 0 ? b.high : -b.low;
      const pivot = price(bars[i]);
      if (bars.slice(i - 5, i).some(b => price(b) >= pivot) || future.some(b => price(b) > pivot)) continue;
      captured.pivots++;
      const j = events[i] === side && !lag[i] ? i : events[i + 1] === side && lag[i + 1] ? i + 1 : -1;
      if (j < 0) continue;
      captured[j === i ? 'same' : 'next']++;
      const bestDistance = Math.max(...future.map(b => pivot + side * b.close));
      if (bestDistance > 0) captured.spent.push((pivot + side * bars[j].close) / bestDistance);
    }
    // Crayon uses one common sample for pivots, movement and next-open returns.
    if (i + 6 >= bars.length) continue;
    const event = events[i];
    const change = Math.log(opens.get(bars[i + 6].openTime) / opens.get(entry.openTime));
    assert.ok(Number.isFinite(change));
    const net = side => 1e4 * (Math.sign(side) * change + 2 * Math.log1p(-.0005));
    const positions = { turn: Math.abs(event) === 1 && event, break: Math.abs(event) === 2 && event,
      combined: event, follow: follow[i] };
    for (const [kind, signal] of Object.entries(positions)) {
      record(books[kind], i, signal, change * 1e4, 5);
    }
    if (event) {
      // SPY represents SPX for returns only. Each color's cooldown prevents overlapping holds.
      returns[names[event]].push(net(event));
    }
    const wide = future.some(b => Math.abs(b.close - entry.open) >= 2 * unit[i] - 1e-9);
    ordinary += Number(wide);
    if (Math.abs(event) === 2) {
      breaks++;
      moved += Number(wide);
    }
    for (const p of pivots) {
      // A two-bar signal can only be compared to levels still intact at the second close.
      const j = i - p.age, price = p.side < 0 ? b => b.high : b => -b.low;
      const pivot = price(bars[j]);
      const actual = event === p.side && lag[i] === p.age;
      const fresh = bars.slice(j - 5, j).every(b => price(b) < pivot) && price(bars[i]) <= pivot;
      if (actual) assert.ok(fresh && Math.abs(levels[i] + p.side * pivot) < 1e-7);
      if (!fresh) continue;
      const held = Number(future.every(b => price(b) <= pivot));
      p.all++;
      p.allHeld += held;
      if (pivot + p.side * bars[i].close >= unit[j] - 1e-9) {
        p.far++;
        p.farHeld += held;
      }
      if (actual) {
        p.n++;
        p.held += held;
      }
    }
  }
  const turns = pivots.reduce((n, p) => n + p.n, 0), held = pivots.reduce((n, p) => n + p.held, 0);
  const weighted = (hits, total) => percent(pivots.reduce((n, p) => n + p.n * p[hits] / p[total], 0), turns);
  const netBp = Object.fromEntries(Object.entries(returns).map(([color, values]) => [color,
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : null]));
  const recentColored = events.slice(-sample.recentBars).filter(Boolean).length;
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), recentColored);
  return { ...sample, recentColored, ...counts, colored: events.slice(first).filter(Boolean).length,
    turns, held, heldPct: percent(held, turns), naivePct: weighted('allHeld', 'all'),
    distancePct: weighted('farHeld', 'far'), breaks, moved, ordinary, eligible: sample.bars - 6,
    pivots, netBp, threshold, risk, captured, books };
}

const rows = [];
for (const [symbol, type] of [['SPX', 'index'], ['QQQ', 'fund'], ['NVDA', 'stock']]) {
  for (const weekly of [false, true]) rows.push(await audit(symbol, type, weekly));
}
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log('Crayon through 2026-12-18. Shade counts cover the last 250 days or 52 weeks. Total colored starts in 2015.');
  console.log('Five-bar wick holds vs fresh extremes matched by side and age, then by a one-range minimum retreat.');
  console.table(rows.map(({ pivots, netBp, threshold, risk, eligible, breaks, moved, ordinary, captured, books, ...summary }) => summary));
  console.log('Exact local turns captured. Spent is the median fraction of the best five-close move already traveled.');
  console.log('Each trade family skips overlaps independently. The pooled row combines SPX and QQQ observations.');
  const groups = rows.map(r => [r]);
  for (const tf of ['1D', '1W']) groups.push(rows.filter(r => r.tf === tf && r.symbol !== 'NVDA'));
  console.table(groups.map(group => {
    const sum = fn => group.reduce((total, row) => total + fn(row), 0);
    const net = (key, field = 'totalBp') => (sum(r => r.books[key][field]) / sum(r => r.books[key].n)).toFixed(2);
    const same = sum(r => r.captured.same), next = sum(r => r.captured.next), n = sum(r => r.captured.pivots);
    return { symbol: group.map(r => r.symbol).join('+'), tf: group[0].tf, pivots: n, same, next,
      capturedPct: percent(same + next, n), spentPct: percent(median(group.flatMap(r => r.captured.spent)), 1),
      turns: sum(r => r.books.turn.n), turnBp: net('turn'), inverseTurnBp: net('turn', 'inverseTotalBp'),
      breakBp: net('break'), inverseBreakBp: net('break', 'inverseTotalBp'),
      allBp: net('combined'), inverseAllBp: net('combined', 'inverseTotalBp'), followBp: net('follow') };
  }));
  console.log('Moves of two typical ranges either way within five closes after breaks vs all eligible bars.');
  console.log('Signed five-bar log returns in bp after 5 bp per side. SPY tracks returns for SPX signals.');
  console.table(rows.map(({ symbol, tf, breaks, moved, ordinary, eligible, netBp }) =>
    ({ symbol, tf, breaks, moved, breakPct: percent(moved, breaks), allPct: percent(ordinary, eligible),
      ...Object.fromEntries(Object.entries(netBp).map(([k, value]) => [k, value?.toFixed(2)])) })));
  console.log('Cold Ribbon. Percent reaching a 3% daily or 7% weekly loss from next open at any of five closes.');
  console.table(rows.map(({ symbol, tf, risk }) => ({ symbol, tf,
    ...Object.fromEntries(Object.entries(risk).map(([k, v]) => [k, percent(v.hits, v.n)])) })));
}
