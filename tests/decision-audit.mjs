// Local, reproducible checks of the prior Pressure, Swing and archived Pine modes.
// Run python3 equities.py and python3 btc.py to get the local fixtures.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { aggregate, replay } from './pine.mjs';
import { group } from './equity-bars.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const shares = JSON.parse(read('equities-data.json'));
const recent = JSON.parse(read('btc-15m.json'));
const crayon = read('../crayon.pine'), ribbon = read('../cold-ribbon.pine');
const day = 86_400_000;
const pct = (x, n) => n ? Number((100 * x / n).toFixed(3)) : null;
const average = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
async function signals(bars, tf, type) {
  const run = (code, inputs) => replay(code, bars, inputs, tf, type);
  const paint = await run(crayon, { view: 'Pressure' }), band = await run(ribbon, { mode: 'Swing' });
  const prior = await run(crayon, { view: 'All events' });
  const steady = await run(ribbon, { mode: 'Steady' });
  const event = paint.series('Closed event'), range = band.series('In range');
  const trend = band.series('Trend state'), faded = band.series('Soft tint');
  const oldEvent = prior.series('Closed event'), oldTrend = steady.series('Trend state');
  let pending = false;
  for (const [i, code] of event.entries()) {
    if (code) {
      assert.equal(code, pending ? 3 : -3);
      pending = !pending;
    }
    if (i >= 100 && trend[i] === 0) assert.equal(range[i], 1);
  }
  assert.deepEqual(paint.calls.map(x => x.bar_index), event.flatMap((v, i) => v ? [i] : []));
  assert.deepEqual(paint.colors('Candle tint'), paint.colors('Crayon'));
  return { event, range, trend, faded, oldEvent, oldTrend };
}

async function equity(symbol, weekly) {
  const tf = weekly ? '1W' : '1D', n = weekly ? 52 : 250;
  const bars = group(shares, symbol, weekly), market = group(shares, symbol === 'SPX' ? 'SPY' : symbol, weekly);
  const start = bars.findIndex(v => v.openTime >= Date.UTC(2015, 0, 1));
  const exposure = new Map(market.map(b => [b.openTime, b]));
  const quotes = bars.map(b => exposure.get(b.openTime));
  const type = { SPX: 'index', NVDA: 'stock', SPY: 'fund', QQQ: 'fund' }[symbol];
  const { event, range, oldEvent, oldTrend } = await signals(bars, tf, type);
  const returns = [];
  let entry = null, falls = 0, observed = 0, allFalls = 0, all = 0;
  for (let i = start; i + 1 < bars.length; i++) {
    const price = quotes[i + 1].adjusted;
    if (event[i] === -3) entry = price;
    if (event[i] === 3 && entry !== null) {
      const ratio = price / entry;
      returns.push((ratio - 1) - 0.0005 * (1 + ratio));
      entry = null;
    }
    if (i + 5 >= bars.length) continue;
    const loss = quotes.slice(i + 1, i + 6).some(b => b.adjustedLow <= price * 0.95);
    all++;
    if (loss) allFalls++;
    if (event[i] === -3) {
      observed++;
      if (loss) falls++;
    }
  }
  const count = bars.length - start;
  return { symbol, tf, bars: count,
    oldGrayPct: pct(oldTrend.slice(start).filter(x => !x).length, count),
    grayPct: pct(range.slice(start).filter(Boolean).length, count),
    oldRecent: oldEvent.slice(-n).filter(Boolean).length,
    recent: event.slice(-n).filter(Boolean).length,
    allMarks: event.slice(start).filter(Boolean).length,
    startsWithFiveBars: observed, fallPct: pct(falls, observed), basePct: pct(allFalls, all),
    completed: returns.length, netPct: pct(average(returns), 1),
    worstPct: pct(Math.min(...returns), 1) };
}

// A user-identified example, never part of threshold selection. Report the
// decisions available at each close, including a missing mark.
async function btc(minutes) {
  const bars = aggregate(recent, minutes);
  const { event, trend, faded, oldEvent } = await signals(bars, String(minutes), 'crypto');
  const dayStart = Date.UTC(2026, 11, 4);
  const rows = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (b.openTime < dayStart - day || b.openTime >= dayStart + 2 * day) continue;
    if (b.high !== 52775 && !event[i] && !oldEvent[i] && trend[i] === trend[i - 1]) continue;
    rows.push({ minutes, closeUTC: new Date(b.closeTime + 1).toISOString().slice(0, 16),
      high: b.high, closed: b.close, priorEvent: oldEvent[i], pressureEvent: event[i],
      trend: trend[i], soft: faded[i] === 1 });
  }
  return rows;
}

const us = [], example = [];
for (const symbol of ['SPX', 'SPY', 'QQQ', 'NVDA']) {
  for (const weekly of [false, true]) us.push(await equity(symbol, weekly));
}
for (const minutes of [15, 60, 240]) example.push(...await btc(minutes));
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ us, example }));
} else {
  console.log('2015–2026. Recent counts use 250 daily or 52 weekly bars. SPX uses SPY exposure.');
  console.table(us);
  console.log('BTCUSDT perpetual. Pressure starts at −3, settles at +3. Zero means no new event.');
  console.table(example);
}
