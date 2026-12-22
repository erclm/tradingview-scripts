// Replay unmodified public defaults. Only the scoring code reads later bars.
// Use npm run audit:turns or run this with local fixtures and --json / --bars.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { aggregate, candle, replay } from './pine.mjs';
import { group } from './equity-bars.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const shares = JSON.parse(read('equities-data.json'));
const btc = JSON.parse(read('btc-15m.json'));
const five = JSON.parse(read('btc-5m.json')).map(([openTime, ...ohlcv]) => candle(ohlcv, openTime, 300_000));
const crayon = read('../crayon.pine'), ribbon = read('../cold-ribbon.pine');
const iso = t => new Date(t).toISOString().slice(0, 16);
const average = xs => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const pct = x => x === null ? null : Number((100 * x).toFixed(3));
const date = row => row.time.slice(0, 10);

async function signals(bars, tf, kind) {
  const b = await replay(ribbon, bars, {}, tf, kind);
  const c = await replay(crayon, bars, {}, tf, kind);
  const trend = b.series('Trend state'), swing = b.series('Swing direction');
  const range = b.series('In range'), alert = b.series('Trend challenged');
  const faded = b.series('Soft tint'), top = b.series('Ribbon Top'), bottom = b.series('Ribbon Bottom');
  const dots = c.series('Closed event'), lags = c.series('Bars since wick'), levels = c.series('Event level');
  const highDot = c.series('Swing high'), lowDot = c.series('Swing low');
  assert.deepEqual(c.calls.map(x => x.bar_index), dots.flatMap((v, i) => v ? [i] : []));
  let state = 0, call = 0;
  const rows = bars.map((bar, i) => {
    const side = trend[i], dot = dots[i], lag = lags[i];
    const ink = range[i] ? 4 : side * (alert[i] ? 3 : faded[i] ? 1 : 2);
    let level = null;
    if (side && side !== state) {
      assert.equal(b.calls[call++].bar_index, i);
      state = side;
    }
    assert.equal(Boolean(alert[i]), side * swing[i] < 0);
    if (dot) {
      assert.ok(lag === 0 || lag === 1);
      const wick = bars[i - lag];
      level = dot < 0 ? wick.high : wick.low;
      // PineTS rounds plots to ten decimals. Keep raw prices for exact ties.
      assert.ok(Math.abs(levels[i] - level) < 1e-9);
      if (lag === 1) assert.ok(dot < 0 ? bar.close < wick.low : bar.close > wick.high);
    }
    assert.equal(Number.isFinite(highDot[i]), dot === -1);
    assert.equal(Number.isFinite(lowDot[i]), dot === 1);
    return { time: iso(kind === 'crypto' ? bar.closeTime + 1 : bar.openTime),
      o: bar.open, h: bar.high, l: bar.low, c: bar.close, top: top[i], bottom: bottom[i],
      ink, side, swing: range[i] ? 0 : swing[i], dot, lag, level,
      mark: dot < 0 ? highDot[i] : lowDot[i] };
  });
  assert.equal(call, b.calls.length);
  return rows;
}

// Friday labels group cash sessions. SPX decisions use SPY adjusted opens.
// Same entry and exit both ways. Shorting is hypothetical, without borrow fees.
function review(symbol, tf, rows, quotes) {
  const weekly = tf === '1W';
  let last = 0, rose = 0, quick = 0, oldRose = 0;
  const turns = [], returns = [], inverse = [], survived = [];
  for (const [i, r] of rows.entries()) {
    if (date(r) >= '2023-01-01') {
      if (r.side === -1) rose++;
      if (r.swing === -1) oldRose++;
      if (last === 1 && r.side === -1 && i + 4 < rows.length &&
          rows.slice(i + 1, i + 5).some(b => b.side === 1)) quick++;
    }
    if (r.side) last = r.side;
    if (!r.dot || date(r) < '2015-01-01') continue;
    turns.push(r);
    if (i + 5 < rows.length) {
      survived.push(Number(rows.slice(i + 1, i + 6).every(b => r.dot < 0 ? b.h < r.level : b.l > r.level)));
    }
    if (i + 6 >= rows.length) continue;
    const ratio = quotes.get(date(rows[i + 6])) / quotes.get(date(rows[i + 1]));
    assert.ok(Number.isFinite(ratio) && ratio > 0);
    const gross = r.dot * (ratio - 1), costs = 0.0005 * (1 + ratio);
    returns.push(gross - costs);
    inverse.push(-gross - costs);
  }
  const recent = rows.slice(weekly ? -52 : -250);
  return { symbol, tf, highs: turns.filter(r => r.dot < 0).length, lows: turns.filter(r => r.dot > 0).length,
    recent: recent.filter(r => r.dot).length, sameClosePct: pct(average(turns.map(r => Number(!r.lag)))),
    heldPct: pct(average(survived)), trades: returns.length, netPct: pct(average(returns)),
    inversePct: pct(average(inverse)), swingRose: oldRose, structureRose: rose, quickRose: quick };
}

const us = [], events = [], histories = {};
for (const [symbol, kind] of Object.entries({ SPX: 'index', SPY: 'fund', QQQ: 'fund', NVDA: 'stock' })) {
  for (const tf of ['1D', '1W']) {
    const bars = group(shares, symbol, tf === '1W');
    const proxy = group(shares, symbol === 'SPX' ? 'SPY' : symbol, tf === '1W');
    const quotes = new Map(proxy.map(x => [iso(x.openTime).slice(0, 10), x.adjusted]));
    const rows = await signals(bars, tf, kind);
    us.push(review(symbol, tf, rows, quotes));
    histories[symbol + '-' + tf] = rows.filter(r => date(r) >= '2019-01-01');
  }
}
for (const minutes of [5, 15, 60, 240]) {
  const candles = minutes === 5 ? five : aggregate(btc, minutes);
  const rows = await signals(candles, String(minutes), 'crypto');
  histories['BTC-' + minutes] = rows.filter(r => date(r) >= '2026-12-01' && date(r) <= '2026-12-06');
  for (const r of rows) {
    if (date(r) !== '2026-12-04' || (r.h !== 52775 && !r.dot)) continue;
    if (minutes === 5 && (r.time < '2026-12-04T13:30' || r.time > '2026-12-04T14:00')) continue;
    events.push({ minutes, closeUTC: r.time, high: r.h, close: r.c, dot: r.dot, level: r.level, lag: r.lag });
  }
}
if (process.argv.includes('--bars')) {
  console.log(JSON.stringify(histories));
} else if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ us, events }));
} else {
  console.log('2015 onward. Recent dots use 250 days or 52 weeks. Rose counts start in 2023.');
  console.table(us);
  console.log('BTCUSDT perpetual, close time in UTC. Dots are high −1, low +1, absent 0.');
  console.table(events);
}
