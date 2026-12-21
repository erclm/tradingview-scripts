// BTCUSDT perpetual. Historical diagnostics only. All decisions use closed bars.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate, replay } from './pine.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { candles, funding } = JSON.parse(read('btc-audit.json'));
const bars = aggregate(candles, 60);
const rates = new Map(funding);
const code = read('../crayon.pine') + `
plot(paired ? 1 : 0, "Two bars")
plot((highDot ? 1 : 0) + (lowDot ? 1 : 0), "Visible swings")
plot(falling[1] ? -1 : rising[1] ? 1 : 0, "Prior trend")
plot(heat, "Prior heat")
`;

// Bound memory use. Each later chunk replays 1,500 preceding hours for warmup.
// Count events after concatenation so an outcome can cross a chunk boundary.
async function chunk(start, end) {
  const first = Math.max(0, start - 1500);
  const block = bars.slice(first, end);
  const out = await replay(code, block, {}, '60', 'crypto');
  const events = block.map(() => new Set());
  for (const [i, title] of out.events) events[i].add(title);
  const columns = ['Next test price', 'Two bars', 'Visible swings', 'Prior trend', 'Prior heat',
    'Prior relative ATR / median', 'Failed extreme'].map(out.series);
  return events.map((set, i) => {
    const [guide, paired, dots, trend, heat, relative, extreme] = columns.map(col => col[i]);
    const direction = (up, down) => Number(set.has(up)) - Number(set.has(down));
    return {
      guide, paired, dots, trend, heat, relative, extreme,
      allDots: Number(set.has('Swing high confirmed')) + Number(set.has('Swing low confirmed')),
      side: direction('Failed selloff', 'Failed rally'),
      nearby: direction('Selloff test nearby', 'Rally test nearby'),
      watch: direction('Low sweep watch', 'High sweep watch'),
      hot: set.has('High-volatility failure'),
    };
  }).slice(start - first);
}

const signals = [];
for (let i = 0; i < bars.length; i += 12000) signals.push(...await chunk(i, i + 12000));
assert.equal(signals.length, bars.length);
const count = f => signals.reduce((n, signal, i) => n + Number(f(signal, i)), 0);
console.log('BTCUSDT perpetual, 1h, Jan 2022 through Nov 2026');
console.table({
  hours: bars.length,
  allSwings: count(s => s.allDots),
  focusDots: count(s => s.dots),
  priceTags: count(s => s.hot),
  tagsWithPriorGuide: count((s, i) => {
    if (!s.hot) return false;
    const prior = signals[i - 1 - s.paired];
    return (prior.guide - s.extreme) * s.side >= -1e-6;
  }),
});

// Alerts fire once at the start of a run of nearby guides. A second bar can
// only qualify if it confirms the original probe. Require complete windows.
for (const kind of ['nearby', 'watch']) {
  let alerts = 0, reached = 0, failures = 0;
  for (let i = 0; i + 12 < bars.length; i++) {
    const dir = signals[i][kind];
    if (!dir) continue;
    alerts++;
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
  console.log(kind, { alerts, reached, failures });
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
