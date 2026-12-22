// After the equity and BTC/ETH audits, run node tests/previews.mjs [equities|btc|eth].
// A live preview can vanish. Keep the first colored snapshot even if the final
// candle closes with a different color or with no mark at all.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { candle, replay } from './legacy.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const code = read('../crayon.pine');
const day = 86_400_000;
const args = process.argv.slice(2).filter(a => a !== '--json');
assert.ok(args.every(a => ['equities', 'btc', 'eth'].includes(a)));
const include = id => !args.length || args.includes(id);
const results = [];

// Reconstruct open-bar conditions separately. Inputs are completed bars
// before this one, the running OHLC and the last five confirmed events.
// A previous one-bar setup excludes a delayed setup even during cooldown.
function candidate(bars, events, units, i, current, stock) {
  function levels(j, length) {
    const before = bars.slice(j - length, j);
    return [Math.max(...before.map(b => b.high)), Math.min(...before.map(b => b.low))];
  }
  function turn(j, { open, high, low, close }) {
    const [upper, lower] = levels(j, stock ? 5 : 10);
    const span = high - low, unit = units[j], half = span / 2;
    const nearLow = span > 0 && 3 * (close - low) <= span + 1e-9;
    const nearHigh = span > 0 && 3 * (high - close) <= span + 1e-9;
    const wick = !stock && span >= unit / 2 - 1e-9;
    const top = high > upper && close < upper && nearLow
      && (high - close >= unit - 1e-9 || (wick && high - Math.max(open, close) >= half - 1e-9));
    const bottom = low < lower && close > lower && nearHigh
      && (close - low >= unit - 1e-9 || (wick && Math.min(open, close) - low >= half - 1e-9));
    return { top, bottom, nearLow, nearHigh, upper, lower };
  }
  const { high, low, close } = current;
  const prev = bars[i - 1], old = turn(i - 1, prev), now = turn(i, current);
  const delayedTop = prev.high > old.upper && !old.top && high <= prev.high && now.nearLow
    && close < Math.min(prev.low, old.upper) && prev.high - close >= units[i - 1] - 1e-9;
  const delayedBottom = prev.low < old.lower && !old.bottom && low >= prev.low && now.nearHigh
    && close > Math.max(prev.high, old.lower) && close - prev.low >= units[i - 1] - 1e-9;
  const [ceiling, floor] = levels(i, 10);
  const wide = Math.max(high, prev.close) - Math.min(low, prev.close) >= 1.5 * units[i] - 1e-9;
  const recent = events.slice(i - 5, i);
  if ((now.top || delayedTop) && !recent.includes(-1)) return -1;
  if ((now.bottom || delayedBottom) && !recent.includes(1)) return 1;
  if (wide && close > ceiling && now.nearHigh && !recent.includes(2)) return 2;
  if (wide && close < floor && now.nearLow && !recent.includes(-2)) return -2;
  return 0;
}

async function evaluate(symbol, type, tf, rows, funding = [], proxy) {
  const stock = tf === '1W', duration = stock ? day : Number(tf) * 60_000;
  const start = Date.UTC(stock ? 2015 : 2024, 0, 1);
  const bars = [], ends = [], fill = [], carry = [];
  let f = 0, accrued = 0;
  for (const [j, [time, o, h, l, c, v, adjusted]] of rows.entries()) {
    // Friday is the session label for a completed week, even on holidays.
    const label = stock ? time + (5 - new Date(time).getUTCDay()) * day : time - time % duration;
    if (bars.at(-1)?.openTime !== label) {
      bars.push(candle([o, h, l, c, v], label, duration));
    } else {
      const b = bars.at(-1);
      b.high = Math.max(b.high, h);
      b.low = Math.min(b.low, l);
      b.close = c;
      b.volume += v;
    }
    ends[bars.length - 1] = j;
    fill.push(proxy ? proxy.get(time) : adjusted ?? o);
    while (f < funding.length && funding[f][0] <= time) accrued += funding[f++][1];
    carry.push(accrued);
  }
  const events = [], units = [];
  for (let i = 0; i < bars.length; i += 16_000) {
    const from = Math.max(i - 750, 0);
    const out = await replay(code, bars.slice(from, i + 16_000), {}, tf, type,
      undefined, symbol === 'BTC' ? 10 : 100);
    events.push(...out.series('Closed event').slice(i - from));
    units.push(...out.series('Typical range').slice(i - from));
  }
  const first = bars.findIndex(b => b.openTime >= start);
  assert.ok(first >= 12);
  const stats = { symbol, tf, previews: 0, same: 0, gone: 0, changed: 0 };
  const books = ['close', 'early', 'interim'].map(policy => ({ policy, until: 0, n: 0, totalBp: 0 }));
  const costs = 2e4 * Math.log1p(stock ? -.0005 : -.001);
  for (let i = first; i < bars.length; i++) {
    const j0 = ends[i - 1] + 1, last = ends[i];
    const current = { open: rows[j0][1], high: -Infinity, low: Infinity };
    let preview, final;
    for (let j = j0; j <= last; j++) {
      current.high = Math.max(current.high, rows[j][2]);
      current.low = Math.min(current.low, rows[j][3]);
      current.close = rows[j][4];
      const event = candidate(bars, events, units, i, current, stock);
      if (j === last) {
        assert.equal(event, events[i], symbol + ' ' + new Date(bars[i].openTime).toISOString());
        if (event) final = { event, entry: j + 1 };
      } else if (!preview && event) {
        preview = { event, entry: j + 1 };
      }
    }
    if (preview) {
      stats.previews++;
      stats[preview.event === events[i] ? 'same' : !events[i] ? 'gone' : 'changed']++;
    }
    if (i + 6 >= bars.length) continue;
    // Each rule has its own position. Exit at the sixth subsequent parent open,
    // including when the first preview precedes a close that never qualifies.
    const exit = ends[i + 5] + 1;
    for (const book of books) {
      const pick = book.policy === 'close' ? final : book.policy === 'early' ? preview ?? final : preview;
      if (!pick || pick.entry < book.until) continue;
      const change = Math.log(fill[exit] / fill[pick.entry]) - (carry[exit] - carry[pick.entry]);
      assert.ok(Number.isFinite(change));
      book.totalBp += Math.sign(pick.event) * 1e4 * change + costs;
      book.n++;
      book.until = exit;
    }
  }
  for (const { policy, n, totalBp } of books) {
    stats[policy + 'N'] = n;
    stats[policy + 'Bp'] = n ? totalBp / n : null;
  }
  results.push(stats);
}

if (include('equities')) {
  const data = JSON.parse(read('equities-data.json'));
  const spy = new Map(data.SPY.map(row => [Date.parse(row[0]), row[6]]));
  for (const [symbol, type] of [['SPX', 'index'], ['QQQ', 'fund'], ['NVDA', 'stock']]) {
    const rows = data[symbol].map(([date, ...rest]) => [Date.parse(date), ...rest]);
    await evaluate(symbol, type, '1W', rows, [], symbol === 'SPX' ? spy : undefined);
  }
}
for (const symbol of ['btc', 'eth']) {
  if (!include(symbol)) continue;
  const { candles, funding } = JSON.parse(read(symbol + '-audit.json'));
  for (const tf of ['60', '240']) await evaluate(symbol.toUpperCase(), 'crypto', tf, candles, funding);
}
if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2));
else console.table(results.map(r => Object.fromEntries(Object.entries(r)
  .map(([k, v]) => [k, k.endsWith('Bp') && v !== null ? +v.toFixed(2) : v]))));
