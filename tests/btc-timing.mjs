// All scores use executable timestamps. A daily watch does not get the rest
// of its own day for free. The main comparison excludes the December examples.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate5m, decisions, step } from './btc-events.mjs';
import { labels } from './btc-labels.mjs';

const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const { candles, funding } = load('btc-turns.json');
const december = load('btc-december.json');
const prices = candles.concat(december);
const start = Date.UTC(2020, 0, 1), end = Date.UTC(2026, 11, 1);
const recent = Date.UTC(2025, 0, 1), check = Date.UTC(2024, 0, 1);
const periods = [['design', start, check], ['comparison', check, recent], ['recent', recent, end], ['full', start, end]];
assert.equal(candles.length * step, end - start);
assert.equal(funding.length, candles.length / 96);
assert.equal(december.length, 21 * 288);
const carry = new Float64Array(candles.length);
for (let i = 0; i < candles.length; i++) {
  carry[i] = i ? carry[i - 1] : 0;
  if (i % 96 === 0) {
    const [time, rate] = funding[i / 96];
    assert.equal(time, candles[i][0]);
    carry[i] += rate * candles[i][1];
  }
}

const pct = x => Number.isFinite(x) ? Number((100 * x).toFixed(3)) : '';
// Keep tiny losses distinguishable from zero in the individual trade ledger.
const ledgerPct = x => Number.isFinite(x) ? Number((100 * x).toFixed(7)) : '';
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function median(a) {
  const s = [...a].sort((x, y) => x - y);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
}
const utc = t => new Date(t).toISOString().replace('.000Z', 'Z');
const eventMode = process.argv.includes('--events'), exampleMode = process.argv.includes('--examples');
assert.ok(!eventMode || !exampleMode);
const output = [];

// Resample entire calendar months, including quiet months, to keep signals
// exposed to the same burst of volatility together. Descriptive intervals only.
function interval(blocks) {
  let state = 51991;
  const resampled = [];
  for (let i = 0; i < 4000; i++) {
    let sum = 0, count = 0;
    for (let j = 0; j < blocks.length; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const block = blocks[Math.floor(state / 2 ** 32 * blocks.length)];
      sum += block.sum;
      count += block.count;
    }
    if (count) resampled.push(sum / count);
  }
  resampled.sort((a, b) => a - b);
  const q = p => pct(resampled[Math.floor(p * resampled.length)]);
  return [q(0.025), q(0.975)];
}

function month(t) {
  const d = new Date(t);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}

function timing(e, k) {
  const i = (e.when - start) / step;
  const column = e.sign > 0 ? 3 : 2;
  let w = e.wick * k;
  // Use the first five-minute bar that traded the tested price.
  while (w < i && prices[w][column] !== e.level) ++w;
  assert.ok(Number.isInteger(i) && w < i && w < (e.wick + 1) * k);
  assert.equal(prices[i - 1][4], e.close);
  return { i, w, away: e.sign * (e.close / e.level - 1), lag: (i - w) * 5 };
}
function describe(e, k, tf, version) {
  const { w, away, lag } = timing(e, k);
  return { tf, version, decisionUTC: utc(e.when), side: e.sign > 0 ? 'low' : 'high', level: e.level,
    decisionPrice: e.close, extreme5mOpenUTC: utc(prices[w][0]), barsLater: e.i - e.wick,
    lagMinutes: lag, awayPct: pct(away), earlyWatch: e.provisional };
}

function score(bars, minutes, version, dots, small, large, period, from, to) {
  const tf = minutes === 1440 ? '1D' : minutes === 240 ? '4h' : minutes + 'm';
  const k = minutes / 5, horizon = minutes === 1440 ? 7 * 288 : minutes === 240 ? 288 : 12;
  const wait = minutes >= 240 ? 12 : 1, move = minutes === 1440 ? 0.05 : minutes === 240 ? 0.02 : 0.005;
  const begin = (from - start) / step, limit = (to - start) / step;
  const count = p => {
    let n = 0;
    for (let j = begin / k; j < limit / k - p.n; j++) n += p.highs[j] + p.lows[j];
    return n;
  };
  let highs = 0, highsHeld = 0, lowsHeld = 0, additional = 0, found = 0, big = 0;
  let watches = 0, watchHeld = 0, sameDayBreak = 0, reached = 0, nextFree = -1;
  const blocks = Array.from({ length: month(to) - month(from) }, () => ({ sum: 0, count: 0 }));
  let heldAndLost = 0;
  const awayList = [], lags = [], results = [], opposite = [], separate = [], stopped = [], cheaper = [];
  for (const e of dots) {
    const { i, w, away, lag } = timing(e, k);
    if (i <= begin || i + horizon > limit) continue;
    const { sign, level } = e;
    const high = sign < 0, bad = high ? 2 : 3, good = high ? 3 : 2;
    const intact = j => sign * (prices[j][bad] - level) >= 0;
    const exact = bars[e.wick][high ? 'high' : 'low'] === level;
    const hit = p => exact && e.wick >= begin / k && e.wick < limit / k - p.n &&
      Boolean((high ? p.highs : p.lows)[e.wick]);
    const entry = i + wait, exit = entry + horizon;
    let held = true, moved = false, breach = exit;
    for (let j = i; j < i + horizon; j++) {
      if (!intact(j)) { held = false; breach = j; break; }
      moved ||= sign * (prices[j][good] / e.close - 1) >= move;
    }
    awayList.push(away);
    lags.push(lag);
    highs += Number(high);
    highsHeld += Number(high && held);
    lowsHeld += Number(!high && held);
    additional += Number(held && moved);
    found += Number(hit(small));
    big += Number(hit(large));
    watches += Number(e.provisional);
    watchHeld += Number(e.provisional && held);
    sameDayBreak += Number(e.provisional && breach < (e.i + 1) * k);
    const detail = eventMode && period === 'recent' && {
      ...describe(e, k, tf, version), held, heldAndMoved: held && moved, exactTurn: hit(small),
      largeTurn: hit(large), entryUTC: '', entryPrice: '', exitUTC: '', exitPrice: '',
      netPct: '', inversePct: '', reachedBeforeBreak: '', stopNetPct: '',
    };
    if (detail) output.push(detail);
    if (exit >= limit || !prices[entry][5] || !prices[exit][5]) continue;
    const open = prices[entry][1], close = prices[exit][1];
    const gross = sign * (close - open - (carry[exit] - carry[entry])) / open;
    const fees = 0.001 * (1 + close / open), net = gross - fees;
    results.push(net);
    heldAndLost += Number(held && net < 0);
    const block = blocks[month(e.when) - month(from)];
    block.sum += net;
    block.count++;
    opposite.push(-gross - fees);
    cheaper.push(gross - fees / 2);
    if (entry >= nextFree) { separate.push(net); nextFree = exit; }
    // Market after the delay. Count a breach before a target if both are
    // possible on one bar. Skip already invalidated levels in the stop test.
    const valid = breach >= entry && sign * (open - level) >= 0;
    let win = false, stopNet = NaN;
    if (valid) {
      for (let j = entry; j < exit; j++) {
        if (!intact(j)) { breach = j; break; }
        win ||= sign * (prices[j][good] / open - 1) >= move;
      }
      const at = breach === exit ? close : (high ? Math.max : Math.min)(level, prices[breach][1]);
      stopNet = sign * (at - open - (carry[breach] - carry[entry])) / open - 0.001 * (1 + at / open);
      stopped.push(stopNet);
      reached += Number(win);
    }
    if (detail) Object.assign(detail, { entryUTC: utc(prices[entry][0]), entryPrice: open,
      exitUTC: utc(prices[exit][0]), exitPrice: close, netPct: ledgerPct(net), inversePct: ledgerPct(-gross - fees),
      reachedBeforeBreak: win, stopNetPct: ledgerPct(stopNet) });
  }
  const dotsCount = lags.length, held = highsHeld + lowsHeld;
  const [lowerPct, upperPct] = interval(blocks);
  return { tf, version, period, dots: dotsCount, held, broken: dotsCount - held,
    heldAndMoved: additional, highs, highsHeld, lows: dotsCount - highs, lowsHeld, watches, watchHeld,
    sameDayBreak, medianLagMinutes: median(lags), medianAwayPct: pct(median(awayList)),
    exact: found, possible: count(small), large: big, largePossible: count(large),
    trades: results.length, heldAndLost, reachedBeforeBreak: reached, winPct: pct(results.filter(x => x > 0).length / results.length),
    netPct: pct(mean(results)), lowerPct, upperPct, inversePct: pct(mean(opposite)), halfCostPct: pct(mean(cheaper)),
    nonOverlapN: separate.length, nonOverlapPct: pct(mean(separate)), stopN: stopped.length, stopPct: pct(mean(stopped)) };
}

for (const minutes of [5, 15, 240, 1440]) {
  const bars = aggregate5m(prices, minutes);
  const daily = minutes === 1440, tf = daily ? '1D' : minutes === 240 ? '4h' : minutes + 'm';
  const small = labels(bars, daily ? 7 : minutes === 240 ? 6 : 60 / minutes, daily ? 0.05 : minutes === 240 ? 0.02 : 0.005);
  const large = labels(bars, daily ? 14 : minutes === 240 ? 18 : 240 / minutes, daily ? 0.1 : minutes === 240 ? 0.05 : 0.01);
  for (const version of daily ? ['v2', 'regular', 'watch'] : ['v2', 'regular']) {
    const dots = await decisions(bars, minutes, version, version === 'watch' ? aggregate5m(prices, 60) : undefined);
    if (exampleMode) {
      for (const e of dots) if (e.when > end) output.push(describe(e, minutes / 5, tf, version));
    } else {
      for (const p of periods) {
        const row = score(bars, minutes, version, dots, small, large, ...p);
        if (!eventMode) output.push(row);
      }
    }
  }
}
const keys = Object.keys(output[0]);
console.log(keys.join(','));
for (const row of output) console.log(keys.map(k => row[k]).join(','));
