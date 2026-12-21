// BTCUSDT and ETHUSDT perpetuals. Historical diagnostics only. All decisions use closed bars.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate, replay } from './pine.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const sample = process.argv[2] ?? 'btc-audit';
assert.ok(['btc-audit', 'eth-audit', 'btc-earlier', 'eth-earlier'].includes(sample));
const { candles, funding } = JSON.parse(read(sample + '.json'));
const symbol = sample.split('-')[0].toUpperCase() + 'USDT';
const bars = aggregate(candles, 60);
const rates = new Map(funding);
const code = read('../crayon.pine') + `
// Unpainted comparison groups exist only in this audit.
plot(failedSelloff ? 1 : failedRally ? -1 : 0, "Side")
plot(paired ? 1 : 0, "Two bars")
plot(falling[1] ? -1 : rising[1] ? 1 : 0, "Prior trend")
plot(heat, "Prior heat")
plot(probeHeat, "Pre-probe heat")
plot(nearHigh and not nearHigh[1] ? -1 : nearLow and not nearLow[1] ? 1 : 0, "Nearby")
plot(watchHigh ? -1 : watchLow ? 1 : 0, "Sweep")
plot(nextHeat, "Current heat")
plot(relativeAtr, "Price-scaled ATR")
`;

// Bound memory use. Each later chunk replays 1,500 preceding hours for warmup.
// Count events after concatenation so an outcome can cross a chunk boundary.
async function chunk(start, end) {
  const first = Math.max(0, start - 1500);
  const block = bars.slice(first, end);
  const out = await replay(code, block, {}, '60', 'crypto', undefined, symbol === 'BTCUSDT' ? 10 : 100);
  const events = block.map(() => new Set());
  for (const [i, title] of out.events) events[i].add(title);
  const columns = ['Next test price', 'Two bars', 'Side', 'Prior trend', 'Prior heat',
    'Pre-probe heat', 'Failed extreme', 'Nearby', 'Sweep', 'Current heat'].map(out.series);
  const colors = out.colors('Crayon');
  const volatility = out.series('Price-scaled ATR');
  return events.map((set, i) => {
    const [guide, paired, side, trend, heat, relative, extreme, nearby, watch, current] = columns.map(col => col[i]);
    const hot = set.has('Failed rally') || set.has('Failed selloff');
    const shock = set.has('Range shock');
    const painted = !Number.isNaN(colors[i]);
    assert.equal(hot, !!side && relative >= 1.5);
    assert.equal(painted, hot || shock);
    return { guide, paired, side, trend, heat, relative, extreme, nearby, watch, current, hot, shock, painted,
      atrFraction: volatility[i],
      follow: Number(set.has('Upside follow-through')) - Number(set.has('Downside follow-through')),
    };
  }).slice(start - first);
}

const signals = [];
for (let i = 0; i < bars.length; i += 12000) signals.push(...await chunk(i, i + 12000));
assert.equal(signals.length, bars.length);
// Use the same 12-bar cooldown for the simple ATR comparison.
let lastRise = -Infinity;
for (const [i, s] of signals.entries()) {
  s.atrRise = s.current >= 1.5 && !(signals[i - 1]?.current >= 1.5) && i - lastRise >= 12;
  if (s.atrRise) lastRise = i;
}
const count = f => signals.reduce((n, signal, i) => n + Number(f(signal, i)), 0);
console.log(symbol, 'perpetual, 1h', new Date(bars[0].openTime).toISOString(), 'through',
  new Date(bars.at(-1).closeTime).toISOString());
console.table({
  hours: bars.length,
  colored: count(s => s.painted),
  nativePct: (100 * count(s => !s.painted) / signals.length).toFixed(2),
  pink: count(s => s.hot && s.side < 0),
  mint: count(s => s.hot && s.side > 0),
  gold: count(s => !s.hot && s.shock),
  both: count(s => s.hot && s.shock),
  rejectionsWithPriorTest: count((s, i) => {
    if (!s.hot) return false;
    const prior = signals[i - 1 - s.paired];
    return (prior.guide - s.extreme) * s.side >= -1e-6;
  }),
});

// Count only the first nearby test in a run. A second bar can
// only qualify if it confirms the original probe. Require complete windows.
for (const kind of ['nearby', 'watch']) {
  let cases = 0, reached = 0, failures = 0;
  for (let i = 0; i + 12 < bars.length; i++) {
    const dir = signals[i][kind];
    if (!dir) continue;
    cases++;
    const next = bars[i + 1];
    const isPair = j => signals[j].side === dir && signals[j].paired;
    if (kind === 'nearby') {
      const pivot = dir > 0 ? next.low : next.high;
      if ((signals[i].guide - pivot) * dir >= -1e-6) reached++;
      if ((signals[i + 1].side === dir && !signals[i + 1].paired) || isPair(i + 2)) failures++;
    } else {
      const trigger = dir > 0 ? bars[i].high : bars[i].low;
      if ((next.close - trigger) * dir > 0) reached++;
      if (isPair(i + 1)) failures++;
    }
  }
  console.log(kind, { cases, reached, failures });
}

// For each event family, sample every eligible non-overlapping five-bar
// window. Then space the separate movement-risk observations by 12 bars.
// Keep the high and normal volatility groups on the same sampling clock.
function evaluate(trend) {
  const groups = { high: { net: [], moves: [] }, normal: { net: [], moves: [] } };
  let last = -Infinity, lastMove = -Infinity;
  for (let i = 200; i + 13 < bars.length; i++) {
    const s = signals[i];
    const dir = trend ? s.trend : s.side;
    if (!dir || i - last < 5) continue;
    last = i;
    const heat = trend ? s.heat : s.relative;
    if (!Number.isFinite(heat)) continue;
    const group = heat >= 1.5 ? groups.high : groups.normal;
    const entry = bars[i + 1].open;
    const exit = bars[i + 6].open;
    // Approximate signed funding strictly after entry up to and including exit.
    let fundingRate = 0;
    for (let k = i + 2; k <= i + 6; k++) fundingRate += rates.get(bars[k].openTime) ?? 0;
    const gross = dir * (Math.log(exit / entry) - fundingRate);
    group.net.push(10000 * (gross + 2 * Math.log1p(-0.001)));
    if (i - lastMove < 12) continue;
    lastMove = i;
    group.moves.push(bars.slice(i + 1, i + 13).some(b => Math.abs(b.close - entry) >= 0.05 * entry));
  }
  const results = {};
  for (const [name, { net, moves }] of Object.entries(groups)) {
    const mean = array => array.reduce((total, x) => total + Number(x), 0) / array.length;
    results[name] = {
      events5h: net.length,
      meanNetBp: mean(net).toFixed(2),
      positivePct: (100 * mean(net.map(x => x > 0))).toFixed(2),
      windows12h: moves.length,
      moves: moves.filter(Boolean).length,
      movePct: (100 * mean(moves)).toFixed(2),
    };
  }
  return results;
}
console.log('Crayon failures');
console.table(evaluate(false));
console.log('Prior trend alone');
console.table(evaluate(true));

// Invert the question. How often did a signal precede a first 5% move?
// A new episode must have 12 quiet hourly closes in the same direction.
// The crossing candle itself can never count as a warning.
function coverage(direction) {
  const tagged = s => s.hot && s.side === direction;
  const checks = {
    rangeShock: s => s.shock,
    highATR: s => s.atrRise,
    trend: (s) => s.trend === direction && s.heat >= 1.5,
    nearby: (s) => s.nearby === direction,
    watch: (s) => s.watch === direction,
    failure: (s) => s.side === direction,
    coloredRejection: tagged,
    followThrough: s => s.follow === direction,
  };
  const counts = Object.fromEntries(Object.keys(checks).map(key => [key, { covered: 0, hits: 0, halfMoveLeft: 0 }]));
  let opportunities = 0, moves = 0, last = -Infinity;
  for (let i = 11; i < bars.length; i++) {
    const opens = bars.slice(i - 11, i + 1).map(b => b.open);
    const anchor = direction > 0 ? Math.min(...opens) : Math.max(...opens);
    const crossed = direction * (bars[i].close / anchor - 1) >= 0.05 - 1e-12;
    const eligible = i >= 527 && i - last > 12;
    if (crossed) last = i;
    if (!eligible) continue;
    opportunities++;
    if (crossed) moves++;
    const previous = signals.slice(i - 12, i);
    for (const [name, test] of Object.entries(checks)) {
      if (!previous.some((s, k) => test(s, i - 12 + k))) continue;
      counts[name].covered++;
      if (crossed) {
        counts[name].hits++;
        const halfLeft = previous.some((s, k) => test(s, i - 12 + k) &&
          direction * (bars[i].close / bars[i - 11 + k].open - 1) >= 0.025 - 1e-12);
        if (halfLeft) counts[name].halfMoveLeft++;
      }
    }
  }
  const percentage = (n, d) => d ? (100 * n / d).toFixed(2) : 'n/a';
  for (const row of Object.values(counts)) {
    row.coveragePct = percentage(row.covered, opportunities);
    row.recallPct = percentage(row.hits, moves);
  }
  console.log(direction > 0 ? 'Rises' : 'Drops', { opportunities, moves });
  console.table(counts);
}
coverage(-1);
coverage(1);

// What fraction of all alerts were followed by a further 5% move?
function largeMoves(eligible) {
  let n = 0, up = 0, down = 0, either = 0;
  for (let i = 513; i + 12 < bars.length; i++) {
    if (!eligible(signals[i])) continue;
    const ref = bars[i + 1].open;
    const closes = bars.slice(i + 1, i + 13).map(b => b.close);
    const plus = Math.max(...closes) / ref - 1 >= 0.05 - 1e-12;
    const minus = 1 - Math.min(...closes) / ref >= 0.05 - 1e-12;
    n++;
    if (plus) up++;
    if (minus) down++;
    if (plus || minus) either++;
  }
  return { n, up, down, either, eitherPct: (100 * either / n).toFixed(2) };
}
console.table({
  rangeShock: largeMoves(s => s.shock),
  goldOnly: largeMoves(s => s.shock && !s.hot),
  coloredRejection: largeMoves(s => s.hot),
  highATR: largeMoves(s => s.atrRise),
  allBars: largeMoves(() => true),
});

// Compare only visible gold candles with earlier uncolored hours of similar
// ATR / close. All 12 outcomes for a control have elapsed at the event close.
// Never use outcomes to choose a match. A control may be reused.
const move = i => bars.slice(i + 1, i + 13)
  .some(b => Math.abs(b.close / bars[i + 1].open - 1) >= .05 - 1e-12);
const controls = new Set();
let gold = 0, matched = 0, goldHits = 0, controlHits = 0;
for (let i = 513; i + 12 < bars.length; i++) {
  const signal = signals[i];
  if (!signal.shock || signal.hot) continue;
  gold++;
  let closest = -1, distance = Infinity;
  for (let j = Math.max(513, i - 365 * 24); j <= i - 12; j++) {
    if (signals[j].painted) continue;
    const diff = Math.abs(signals[j].atrFraction / signal.atrFraction - 1);
    if (diff <= 0.05 && diff < distance) {
      closest = j;
      distance = diff;
    }
  }
  if (closest < 0) continue;
  controls.add(closest);
  matched++;
  goldHits += Number(move(i));
  controlHits += Number(move(closest));
}
console.log('Gold vs similar ATR', { gold, matched, uniqueControls: controls.size, goldHits, controlHits });

// These figures describe the frozen data in the guide. A methodology change
// must also update the published counts. No historical constants enter Pine.
const expected = {
  'btc-audit': [659, 656, 62, 39, 64, 1569],
  'eth-audit': [655, 648, 97, 72, 102, 3377],
  'btc-earlier': [249, 242, 49, 39, 53, 1836],
  'eth-earlier': [205, 199, 65, 56, 68, 3306],
};
const goldOnly = largeMoves(s => s.shock && !s.hot);
const reference = largeMoves(() => true);
assert.deepEqual([gold, matched, goldHits, controlHits, goldOnly.either, reference.either], expected[sample]);
