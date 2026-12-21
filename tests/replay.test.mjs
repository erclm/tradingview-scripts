// Run the actual Pine files with a deterministic data provider, never a broker.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { aggregate, candle, replay } from './pine.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const ribbon = read('../cold-ribbon.pine');
const crayon = read('../crayon.pine');
const hour = 3_600_000;
const day = 24 * hour;
const fixture = new URL('btc-15m.json', import.meta.url);
const optional = { skip: !existsSync(fixture) && 'Run npm run test:btc to fetch the BTC fixture' };

function daily(points) {
  return points.map((p, i) => candle(p, Date.UTC(2020, 0, 1) + i * day, day));
}

test('Steady preserves geometry and closed states survive an incomplete bar', async () => {
  const bars = daily(Array.from({ length: 420 }, (_, i) => {
    const price = 150 + 9 * Math.sin(i / 18);
    return [price, price + 1, price - 1, price + 0.25];
  }));
  const plain = await replay(ribbon, bars);
  const classic = await replay(ribbon, bars, { mode: 'Classic' });
  for (const edge of ['Ribbon Top', 'Ribbon Bottom']) {
    assert.deepEqual(plain.series(edge), classic.series(edge));
  }
  assert.ok(plain.series('Trend state').includes(-1) && plain.series('Trend state').includes(1));
  const forming = candle([100, 200, 80, 200], Date.now() - 1000, hour);
  const live = await replay(ribbon, [...bars, forming]);
  assert.deepEqual(live.events, plain.events);
  assert.equal(live.series('Trend state').at(-1), plain.series('Trend state').at(-1));
});

test('A gap requires the stock daily profile', async () => {
  const bars = daily([...Array(30).fill([100, 101, 99, 100]), [103, 103, 99, 100]]);
  const entry = await replay(crayon, bars);
  assert.ok(entry.events.some(([, name]) => name === 'Failed stock gap'));
  assert.equal(entry.calls.length, 1);
  for (const inputs of [{ market: 'Crypto' }, { includeGaps: false }]) {
    assert.deepEqual((await replay(crayon, bars, inputs)).events, []);
  }
});

test('Equal swing extremes wait for the last touch and a wick cannot break the level', async () => {
  const bars = daily([
    [10, 11, 9, 10], [10, 12, 9, 10], [10, 15, 9, 10], [10, 15, 8, 10], [10, 11, 9, 10],
    [10, 12, 9, 10], [10, 16, 8, 14], [14, 15, 12, 15], [15, 19, 14, 18],
  ]);
  const result = await replay(crayon, bars, { manual: true, leftInput: 2, rightInput: 2 });
  assert.deepEqual(result.events.filter(([, name]) => name === 'Swing high confirmed'), [[5, 'Swing high confirmed']]);
  assert.deepEqual(result.series('Active high').slice(5, 8), [15, 15, 15]);
  assert.ok(Number.isNaN(result.series('Broken high')[7]));
  assert.equal(result.series('Broken high')[8], 15);
});

function btc(minutes) {
  return aggregate(JSON.parse(read('btc-15m.json')), minutes);
}

const event = Date.UTC(2026, 11, 4, 14);
const through = (bars, time) => bars.filter(b => b.closeTime < time);
const crypto = (bars, minutes, inputs = {}) => replay(crayon, bars, inputs, String(minutes), 'crypto');
const almost = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-6, String(value));

test('BTC 1h separates the prior threshold, rejection and follow-through', optional, async () => {
  const bars = btc(60);
  const before = through(bars, event - hour);
  const preview = await crypto(before, 60);
  almost(preview.series('Next test price').at(-1), 52547.8);
  assert.ok(Number.isNaN(preview.series('Failed extreme').at(-1)));
  const close = await crypto(through(bars, event), 60);
  assert.equal(close.series('Failed extreme').at(-1), 52775);
  assert.equal(close.series('Follow-through level').at(-1), 51717.1);
  assert.ok(Number.isNaN(close.series('Follow-through').at(-1)));
  const complete = await crypto(bars, 60);
  assert.equal(complete.series('Follow-through')[before.length + 1], -1);
  assert.deepEqual(complete.events.filter(([i]) => i <= before.length), close.events);
  assert.deepEqual(complete.calls.filter(a => a.bar_index <= before.length), close.calls);
  const liveBar = { ...bars[before.length], openTime: Date.now() - 1000, closeTime: Date.now() + hour };
  const live = await crypto([...before, liveBar], 60);
  almost(live.series('Next test price').at(-1), 52547.8);
  assert.deepEqual(live.events, preview.events);
});

test('15m waits for bar two, 4h waits for its own close', optional, async () => {
  for (const [minutes, end] of [[15, event], [240, event + 2 * hour]]) {
    const bars = through(btc(minutes), end).slice(-2500);
    const result = await crypto(bars, minutes);
    const names = i => result.events.filter(([n]) => n === i).map(([, name]) => name);
    if (minutes === 15) {
      assert.deepEqual(names(bars.length - 2), ['High sweep watch']);
      assert.equal(result.series('Follow-through').at(-1), -1);
    }
    assert.ok(names(bars.length - 1).includes('High-volatility failure'));
    assert.equal(result.series('Failed extreme').at(-1), 52775);
  }
});

test('An unconfirmed BTC rally expires after three closes', optional, async () => {
  const bars = btc(60);
  const signal = through(bars, Date.UTC(2026, 10, 21, 8)).length - 1;
  const result = await crypto(bars, 60);
  assert.equal(result.series('Failed extreme')[signal], 58649.7);
  assert.ok(result.series('Follow-through').slice(signal, signal + 4).every(Number.isNaN));
  assert.ok(Number.isNaN(result.series('Follow-through level')[signal + 3]));
});

test('Daily alignment uses only the previous completed day', optional, async () => {
  const bars = btc(60);
  const days = btc(1440);
  const filtered = await replay(ribbon, bars, { startFilter: 'Crypto through 1h' }, '60', 'crypto', days);
  // PineTS seeds its built-in EMA with an initial SMA. Use the same daily
  // calculation in isolation so this tests the time mapping from the first bar.
  const control = await replay(ribbon + '\nplot(fastEma - slowEma, "Daily spread")', days, {}, '1D', 'crypto');
  const spread = control.series('Daily spread');
  const expected = new Map(days.map((b, i) => [b.openTime, Math.sign(spread[i - 1]) || 0]));
  assert.ok(spread.some(s => s > 0) && spread.some(s => s < 0));
  const direction = filtered.series('Previous daily direction');
  const state = filtered.series('Trend state');
  const matched = filtered.series('First match in daily phase');
  let side = 0;
  for (const [i, b] of bars.entries()) {
    const d = expected.get(b.openTime - b.openTime % day);
    assert.equal(direction[i], d);
    if (d !== side) side = 0;
    if (d && d === state[i] && d !== state[i - 1]) side = d;
    assert.equal(matched[i], side);
  }
});

test('Rejections expire, cancel on a close past the extreme, and ignore intrabar breaks', optional, async () => {
  const history = through(btc(60), event).slice(-1200);
  const print = '\nplot(hotMoves, "Prior moves")\nplot(hotN, "Prior samples")';
  const base = await replay(crayon + print, history, {}, '60', 'crypto');
  for (const [closes, expected] of [
    [[51717.1, 51800, 51700], true],
    [[51800, 51800, 51800, 51700], false],
    [[52775, 51700], true],
    [[52775.1, 51700], false],
  ]) {
    const later = closes.map((close, i) => candle(
      [close, close + 10, Math.min(51700, close), close], event + hour * i, hour,
    ));
    const result = await replay(crayon + print, history.concat(later), {}, '60', 'crypto');
    assert.equal(result.events.some(([i, name]) =>
      i >= history.length && name === 'Downside follow-through'), expected);
    for (const field of ['Failed extreme', 'Prior samples', 'Prior moves', 'Next test price']) {
      assert.deepEqual(result.series(field).slice(0, history.length), base.series(field));
    }
  }
});

test('Focus reduces dots without moving swings, and hiding the artwork preserves alerts', optional, async () => {
  const bars = btc(60).slice(-1500);
  const code = crayon + '\nplot((highDot ? 1 : 0) + (lowDot ? 1 : 0), "Dot count")';
  const run = inputs => replay(code, bars, inputs, '60', 'crypto');
  const focus = await run({});
  const all = await run({ density: 'All' });
  const hidden = await run({
    priceTags: 'Off', swingMarks: 'Off', showTrigger: false,
    showTest: false, tintBars: false, showStrokes: false, showLevels: false,
  });
  const sum = result => result.series('Dot count').reduce((a, b) => a + b, 0);
  assert.ok(0 < sum(focus) && sum(focus) < sum(all));
  for (const name of ['Swing high', 'Swing low', 'Broken high', 'Broken low']) {
    assert.deepEqual(focus.series(name), all.series(name));
  }
  assert.deepEqual(focus.events, hidden.events);
  assert.deepEqual(focus.calls, hidden.calls);
});
