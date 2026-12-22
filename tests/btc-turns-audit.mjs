// Replays both actual Pine scripts. Future bars enter the scoring code only.
// Run python3 btc.py --btc-turns first. No orders, leverage or price targets.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { candle, replay } from './pine.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const { candles: prices, funding } = JSON.parse(read('btc-turns.json'));
const step = 300_000, start = Date.UTC(2020, 0, 1), end = Date.UTC(2026, 11, 1);
const eventsOnly = process.argv.includes('--events');
const controlsOnly = process.argv.includes('--controls');
assert.ok(!(eventsOnly && controlsOnly), 'Choose either --events or --controls');
assert.equal(prices.length, (end - start) / step);
assert.equal(funding.length, prices.length / 96);
const carry = new Float64Array(prices.length);
for (let i = 0; i < prices.length; ++i) {
  assert.equal(prices[i][0], start + i * step);
  carry[i] = i ? carry[i - 1] : 0;
  if (i % 96 === 0) {
    const [time, rate] = funding[i / 96];
    assert.equal(time, prices[i][0]);
    carry[i] += rate * prices[i][1];
  }
}
const scripts = [
  { id: 'previous', alerts: 'Swing', code: read('../crayon.pine'), high: 'Swing high', low: 'Swing low', level: 'Event level', age: 'Bars since wick' },
  { id: 'BTC Turns', alerts: 'BTC', code: read('../btc-turns.pine'), high: 'Rejected high', low: 'Reclaimed low', level: 'Tested price', age: 'Bars since extreme' },
];
const periods = [
  ['design', start, Date.UTC(2024, 0, 1)],
  ['comparison', Date.UTC(2024, 0, 1), Date.UTC(2025, 0, 1)],
  ['recent', Date.UTC(2025, 0, 1), end],
  ['full', start, end],
];
function build(k) {
  const out = [];
  for (let i = 0; i < prices.length; i += k) {
    const [time, open] = prices[i];
    let high = -Infinity, low = Infinity, volume = 0;
    for (let j = i; j < i + k; j++) {
      high = Math.max(high, prices[j][2]);
      low = Math.min(low, prices[j][3]);
      volume += prices[j][5];
    }
    out.push(candle([open, high, low, prices[i + k - 1][4], volume], time, step * k));
  }
  return out;
}

async function marks(bars, tf, script) {
  const out = [];
  // Limit emulator memory. Include 600 preceding bars at chunk boundaries.
  for (let i = 0; i < bars.length; i += 30_000) {
    const base = Math.max(0, i - 600);
    const r = await replay(script.code, bars.slice(base, i + 30_000), {}, tf, 'crypto', undefined, 10, 'BTC');
    const highs = r.series(script.high), lows = r.series(script.low);
    const levels = r.series(script.level), lags = r.series(script.age);
    const alerts = [];
    assert.equal(levels.length, Math.min(bars.length, i + 30_000) - base);
    for (let j = i - base; j < levels.length; j++) {
      const top = Number.isFinite(highs[j]), bottom = Number.isFinite(lows[j]);
      assert.equal(Number.isFinite(levels[j]), top || bottom);
      assert.equal(Number.isFinite(lags[j]), top || bottom);
      if (!top && !bottom) continue;
      assert.ok(top !== bottom && [0, 1].includes(lags[j]));
      const decision = base + j, wick = decision - lags[j];
      assert.equal(levels[j], top ? bars[wick].high : bars[wick].low);
      alerts.push([j, script.alerts + (top ? ' high rejected' : ' low reclaimed')]);
      out.push({ decision, wick, side: top ? -1 : 1, level: levels[j] });
    }
    assert.deepEqual(r.events.filter(([j]) => j >= i - base), alerts);
  }
  return out;
}

// A strict, centered price extreme with enough range on BOTH sides.
// This label uses hindsight. It never serves as an input to either script.
function labels(bars, n, move) {
  const highs = new Uint8Array(bars.length), lows = new Uint8Array(bars.length);
  for (let i = n; i + n < bars.length; ++i) {
    const { high, low } = bars[i];
    let top = true, bottom = true;
    let preHigh = false, postHigh = false, preLow = false, postLow = false;
    for (let k = 1; k <= n && (top || bottom); ++k) {
      const a = bars[i - k], b = bars[i + k];
      top &&= high > a.high && high > b.high;
      bottom &&= low < a.low && low < b.low;
      preHigh ||= a.high >= low * (1 + move);
      postHigh ||= b.high >= low * (1 + move);
      preLow ||= a.low <= high * (1 - move);
      postLow ||= b.low <= high * (1 - move);
    }
    highs[i] = Number(top && preLow && postLow);
    lows[i] = Number(bottom && preHigh && postHigh);
  }
  return { highs, lows, n };
}

const pct = x => Number((100 * x).toFixed(3));
const utc = t => new Date(t).toISOString().replace('.000Z', 'Z');
const events = [];
function audit(bars, k, n, move, dots, pivots, large, from, to, record) {
  const first = (from - start) / (step * k), limit = (to - start) / (step * k) - n;
  const largeLimit = limit + n - large.n;
  let total = 0, same = 0, intact = 0, extra = 0, seen = 0, possible = 0, trades = 0;
  let gains = 0, inverse = 0, wins = 0, next = 0, separate = 0, unpaired = 0;
  let highs = 0, highsHeld = 0, largeSeen = 0, largePossible = 0;
  const distances = [];
  for (let i = first; i < limit; ++i) possible += pivots.highs[i] + pivots.lows[i];
  for (let i = first; i < largeLimit; ++i) largePossible += large.highs[i] + large.lows[i];
  for (const { decision: i, wick, side, level } of dots) {
    if (i < first || i >= limit) continue;
    ++total;
    if (i === wick) ++same;
    const turn = wick >= first && Boolean((side === 1 ? pivots.lows : pivots.highs)[wick]);
    if (turn) ++seen;
    if (wick >= first && i < largeLimit) largeSeen += (side === 1 ? large.lows : large.highs)[wick];
    const away = side * (bars[i].close / level - 1);
    distances.push(away);
    let held = true, moved = false;
    for (let j = i + 1; j <= i + n; ++j) {
      held &&= side === 1 ? bars[j].low >= level : bars[j].high <= level;
      const favorable = side === 1 ? bars[j].high : bars[j].low;
      moved ||= side * (favorable / bars[i].close - 1) >= move;
    }
    if (held) ++intact;
    if (held && moved) ++extra;
    if (side < 0) {
      ++highs;
      if (held) ++highsHeld;
    }

    // Five minutes to act on a 5m close, one hour on a daily close.
    const entry = (i + 1) * k + (k === 1 ? 1 : 12), exit = entry + k * n;
    const event = record && { interval: k === 1 ? '5m' : '1D', decisionUTC: utc(bars[i].closeTime + 1),
      side: side < 0 ? 'high' : 'low', extremeBarOpenUTC: utc(bars[wick].openTime), level, barsLater: i - wick,
      decisionClose: bars[i].close, awayPct: pct(away), held, heldAndMoved: held && moved, hindsightTurn: turn,
      entryUTC: '', entryPrice: '', exitUTC: '', exitPrice: '', netPct: '', inversePct: '' };
    if (record) events.push(event);
    if (exit >= (to - start) / step || !prices[entry][5] || !prices[exit][5]) continue;
    const price = prices[entry][1], ratio = prices[exit][1] / price;
    const gross = side * (ratio - 1 - (carry[exit] - carry[entry]) / price);
    const fees = 0.001 * (1 + ratio), net = gross - fees;
    ++trades;
    wins += Number(net > 0);
    gains += net;
    inverse += -gross - fees;
    if (record) Object.assign(event, { entryUTC: utc(prices[entry][0]), entryPrice: price,
      exitUTC: utc(prices[exit][0]), exitPrice: prices[exit][1], netPct: pct(net), inversePct: pct(-gross - fees) });
    if (entry >= next) {
      ++separate;
      unpaired += net;
      next = exit;
    }
  }
  distances.sort((a, b) => a - b);
  const medianAwayPct = pct((distances[Math.floor((total - 1) / 2)] + distances[Math.floor(total / 2)]) / 2);
  return { total, same, intact, extra, seen, possible, highs, highsHeld, lows: total - highs,
    lowsHeld: intact - highsHeld, medianAwayPct, largeSeen, largePossible, trades, winPct: pct(wins / trades),
    netPct: pct(gains / trades), inversePct: pct(inverse / trades), separate, separateNetPct: pct(unpaired / separate) };
}

// Descriptive controls only. A matching dot may come from later in the
// same year. No matched or hindsight outcome ever enters the Pine runtime.
function controls(bars, k, n, original, current) {
  const from = Date.UTC(2025, 0, 1);
  const inside = ({ decision: i }) => bars[i].openTime >= from && i + n < bars.length;
  const old = original.filter(inside), recent = current.filter(inside);
  const key = d => d.wick * d.side;
  const common = new Map(old.map(d => [key(d), d.decision]));
  const changes = recent.filter(d => common.has(key(d))).map(d => d.decision - common.get(key(d)));
  const timing = { tf: k === 1 ? '5m' : '1D', shared: changes.length, sooner: changes.filter(x => x < 0).length,
    unchanged: changes.filter(x => x === 0).length, later: changes.filter(x => x > 0).length };
  if (k !== 1) return timing; // Too few earlier daily dots for sensible matching.

  const vol = new Float64Array(bars.length);
  let atr = 0;
  for (let i = 0; i < bars.length; ++i) {
    const b = bars[i], priorClose = bars[i - 1]?.close ?? b.close;
    vol[i] = atr / priorClose;
    const tr = Math.max(b.high, priorClose) - Math.min(b.low, priorClose);
    atr = i < 14 ? atr + tr / 14 : (13 * atr + tr) / 14;
  }
  function measure({ decision: i, wick, side, level }) {
    const close = bars[i].close, month = utc(bars[i].openTime).slice(0, 7);
    const next = bars.slice(i + 1, i + n + 1);
    const intact = next.every(b => side < 0 ? b.high <= level : b.low >= level);
    const more = next.some(b => side * ((side < 0 ? b.low : b.high) / close - 1) >= .005);
    return { i, side, month, vol: vol[wick], away: Math.abs(close / level - 1), intact, extra: intact && more };
  }
  const pool = old.map(measure), selected = recent.map(measure);
  let expected = 0;
  const matched = selected.map(a => {
    let best, shortest = Infinity, count = 0, held = 0;
    for (const b of pool) {
      if (a.side !== b.side) continue;
      if (a.month === b.month) { count++; held += Number(b.intact); }
      if (a.month.slice(0, 4) !== b.month.slice(0, 4) || Math.abs(a.i - b.i) <= n) continue;
      const distance = Math.log(a.vol / b.vol) ** 2 + Math.log(a.away / b.away) ** 2;
      if (distance < shortest) { best = b; shortest = distance; }
    }
    assert.ok(count && best);
    expected += held / count;
    return best;
  });
  return { ...timing, equalDensityExpectedHeldPct: pct(expected / selected.length),
    matches: matched.length, unique: new Set(matched).size, matchedHeld: matched.filter(x => x.intact).length,
    matchedExtra: matched.filter(x => x.extra).length };
}

const rows = [];
for (const [tf, k, n, move] of [['5', 1, 12, .005], ['1D', 288, 7, .05]]) {
  const bars = build(k), pivots = labels(bars, n, move);
  const large = k === 1 ? labels(bars, 48, .01) : labels(bars, 14, .10);
  if (controlsOnly) {
    const old = await marks(bars, tf, scripts[0]);
    rows.push(controls(bars, k, n, old, await marks(bars, tf, scripts[1])));
    continue;
  }
  for (const script of scripts) {
    if (eventsOnly && script.id === 'previous') continue;
    const dots = await marks(bars, tf, script);
    for (const [window, from, to] of periods) {
      const record = eventsOnly && window === 'recent';
      if (eventsOnly && !record) continue;
      rows.push({ tf, script: script.id, window, ...audit(bars, k, n, move, dots, pivots, large, from, to, record) });
    }
  }
}
const output = eventsOnly ? events : rows;
const columns = Object.keys(output[0]);
console.log(columns.join(','));
for (const row of output) console.log(columns.map(key => row[key]).join(','));
