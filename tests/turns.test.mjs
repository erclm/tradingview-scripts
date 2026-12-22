// Real, unmodified defaults. Any labels of future extrema are confined to the
// separate audit. These tests compare what is actually painted at each close.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { aggregate, candle, replay } from './pine.mjs';

const source = name => readFileSync(new URL('../' + name + '.pine', import.meta.url), 'utf8');
const crayon = source('crayon'), ribbon = source('cold-ribbon');
const clock = { '5': 5, '15': 15, '60': 60, '240': 240, '720': 720, '1D': 1440, '3D': 4320, '1W': 10080 };
const frames = Object.keys(clock);
const quote = x => [x, x + 1, x - 1, x];
const calm = Array.from({ length: 60 }, () => quote(100));
const invert = ([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c];
const turn = [100, 108, 100, 106];
const probe = [107, 108, 106.5, 107];
const stay = [107, 108, 106, 107];
const fade = [107, 108, 104, 106];
const flat = Array.from({ length: 100 }, () => [100, 100, 100, 100]);
const liveBars = (rows, tf, live) => {
  const step = clock[tf] * 60000;
  return rows.map((row, i) => candle(row, live && i + 1 === rows.length ? Date.now() - 1000 : Date.UTC(2015, 0, 5) + i * step, step));
};
const run = (script, rows, { type = 'stock', tf = '1D', inputs = {}, live = false } = {}) =>
  replay(script, liveBars(rows, tf, live), inputs, tf, type);
const last = (x, key) => x.series(key).at(-1);
const ink = (x, i) => x.colors('Ribbon Top')[i]?.slice(0, 7);

test('Turns shows exactly one high or low dot on a confirmed rejection on every requested clock', async () => {
  for (const tf of frames) {
    for (const side of [-1, 1]) {
      const type = ['1W', '1D', '3D'].includes(tf) ? 'index' : 'crypto';
      const x = await run(crayon, [...calm, side < 0 ? turn : invert(turn)], { type, tf });
      assert.equal(last(x, 'Closed event'), side);
      assert.equal(last(x, 'Bars since wick'), 0);
      assert.equal(last(x, 'Event level'), 100 - 8 * side);
      const active = side < 0 ? 'Swing high' : 'Swing low';
      assert.equal(last(x, active), 100 - 8.4 * side);
      assert.equal(x.series(active).filter(Number.isFinite).length, 1);
      assert.ok(x.series(side < 0 ? 'Swing low' : 'Swing high').every(Number.isNaN));
      assert.ok(x.colors('Candle tint').every(c => !c || c === 'NaN'));
      assert.ok(x.series('First low').every(Number.isNaN));
      assert.deepEqual(x.events, [[60, side < 0 ? 'Swing high rejected' : 'Swing low reclaimed']]);
      assert.deepEqual(x.calls.map(c => c.bar_index), [60]);
      assert.match(x.calls[0].message, /Bars since wick 0/);
    }
  }
});

test('Only the very next close can confirm the same price. No mark is moved to the wick', async () => {
  for (const delay of [1, 2, 3]) {
    const rows = [...calm, probe, ...Array(delay - 1).fill(stay), fade];
    const x = await run(crayon, rows);
    assert.equal(x.calls.length, delay === 1 ? 1 : 0);
    assert.ok(x.series('Swing high').slice(0, -1).every(Number.isNaN));
    if (delay !== 1) continue;
    assert.equal(last(x, 'Event level'), 108);
    assert.equal(last(x, 'Bars since wick'), delay);
    assert.equal(x.calls[0].bar_index, 60 + delay);
    const extended = await run(crayon, [...rows, ...flat, ...calm, invert(turn)]);
    for (const key of ['Closed event', 'Bars since wick', 'Event level', 'Swing high', 'Swing low']) {
      assert.deepEqual(x.series(key), extended.series(key).slice(0, rows.length));
    }
    assert.equal(last(extended, 'Closed event'), 1);
  }
});

test('A higher wick supersedes the first. Ambiguity, flat bars and small pokes cannot mark a turn', async () => {
  const x = await run(crayon, [...calm, probe, [107, 110, 106, 109], [109, 110, 104, 105]]);
  assert.equal(last(x, 'Event level'), 110);
  assert.equal(last(x, 'Bars since wick'), 1);
  for (const rows of [flat, [...calm, [100, 103, 99, 100]], [...calm, [100, 110, 90, 100], ...calm]]) {
    const z = await run(crayon, rows);
    assert.ok(z.series('Closed event').every(n => !n));
    assert.deepEqual(z.events, []);
  }
});

test('On the second candle a one-ATR reversal must also clear the far end of the first candle', async () => {
  for (const mirror of [a => a, invert]) {
    for (const finish of [106.25, 106, 105.75]) {
      const rows = [...calm, [107, 108, 106, 107], [107, 107, 105, finish]].map(mirror);
      const x = await run(crayon, rows);
      assert.equal(x.calls.length, finish < 106 ? 1 : 0);
      if (finish < 106) assert.equal(last(x, 'Bars since wick'), 1);
    }
  }
});

test('A second mark needs its own leg. A long rally cannot permanently lock the high side', async () => {
  const first = [...calm, turn, [106, 109, 104, 106]];
  const x = await run(crayon, first);
  assert.deepEqual(x.series('Closed event').slice(-2), [-1, 0]);
  const later = Array.from({ length: 40 }, (_, i) => quote(110 + i));
  const z = await run(crayon, [...first, ...later, [149, 154, 148, 150]]);
  assert.equal(last(z, 'Closed event'), -1);
  assert.equal(last(z, 'Event level'), 154);
});

test('An unfinished wick never alerts. Only an enabled preview can display a provisional dot', async () => {
  for (const live of [false, true]) {
    const x = await run(crayon, [...calm, turn], { live: true, inputs: { live } });
    assert.equal(x.calls.length + x.events.length, 0);
    assert.equal(last(x, 'Closed event'), 0);
    assert.ok(Number.isNaN(last(x, 'Event level')));
    assert.equal(Number.isFinite(last(x, 'Swing high')), live);
    assert.ok(!x.colors('Candle tint').at(-1));
    if (live) {
      assert.equal(last(x, 'Developing event'), -1);
      assert.notEqual(x.colors('Swing high').at(-1), '#EB5478');
    }
    const recovered = await run(crayon, [...calm, probe], { live: true, inputs: { live } });
    assert.ok(Number.isNaN(last(recovered, 'Swing high')));
  }
});

const rise = Array.from({ length: 60 }, (_, i) => quote(100 + i));
const pull = [...rise, ...[157, 155, 154, 153].map(quote)];
const broken = [...pull, quote(152)];

test('Structure stays directional through a retest, outlines a breach, then changes hue on agreement', async () => {
  for (const tf of frames) {
    for (const side of [1, -1]) {
      const type = ['1D', '1W', '3D'].includes(tf) ? 'stock' : 'crypto';
      const hue = side === 1 ? '#3D9985' : '#D16580';
      const rows = [...broken, ...[150, 146, 142, 138, 130, 120, 110, 100, 90, 80, 70].map(quote)];
      const z = await run(ribbon, side === 1 ? rows : rows.map(invert), { tf, type });
      const i = broken.length - 1;
      assert.equal(z.series('Trend state')[i], side);
      assert.equal(z.series('Swing direction')[i], -side);
      assert.equal(z.series('Trend challenged')[i - 1], 0);
      assert.equal(z.series('Trend challenged')[i], 1);
      assert.equal(z.series('Soft tint')[i - 1], 1);
      assert.equal(ink(z, i), hue);
      assert.ok(z.series('In range').every(n => n === 0));
      assert.deepEqual(z.events.filter(([, k]) => k === 'Trend challenged'), [[i, 'Trend challenged']]);
      assert.equal(z.calls.length, 2);
      assert.ok(z.calls.at(-1).bar_index > i);
      assert.equal(last(z, 'Trend state'), -side);
      assert.equal(last(z, 'Trend challenged'), 0);
      assert.equal(last(z, 'Soft tint'), 0);
    }
  }
});

test('An unfinished swing or a recovered breach cannot cause a spurious opposing start', async () => {
  const closed = await run(ribbon, pull);
  const live = await run(ribbon, broken, { live: true });
  for (const name of ['Trend state', 'Swing direction', 'Trend challenged', 'Soft tint', 'Swing threshold']) {
    assert.equal(last(live, name), last(closed, name));
  }
  assert.deepEqual(live.events, closed.events);
  const restored = await run(ribbon, [...broken, ...[161, 163, 165, 167, 169].map(quote)]);
  assert.equal(restored.calls.length, 1);
  assert.equal(last(restored, 'Trend challenged'), 0);
  assert.equal(last(restored, 'Soft tint'), 0);
  assert.ok(restored.series('Trend state').slice(59).every(n => n === 1));
});

test('A whole trail in one close flips immediately, even with the old EMA order and a raised current ATR', async () => {
  for (const [side, mirror] of [[1, a => a], [-1, invert]]) {
    const rows = [...rise, quote(152)].map(mirror);
    const live = await run(ribbon, rows, { live: true });
    const x = await run(ribbon, rows);
    assert.equal(last(live, 'Trend state'), side);
    assert.equal(last(x, 'Swing direction'), -side);
    assert.equal(last(x, 'Trend state'), -side);
    assert.equal(last(x, 'Trend challenged'), 0);
    assert.equal(last(x, 'Soft tint'), 1);
    assert.equal(x.calls.at(-1).bar_index, rows.length - 1);
    assert.equal(x.events.filter(([, title]) => title === 'Trend challenged').length, 0);
  }
});

test('A gradual break can establish the new hue before the EMAs cross', async () => {
  for (const [side, mirror] of [[1, a => a], [-1, invert]]) {
    const rows = [...broken, ...[149, 146, 143].map(quote)].map(mirror);
    const x = await run(ribbon, rows);
    let fast, slow;
    for (const [,,, c] of rows) {
      fast = fast === undefined ? c : fast + 2 * (c - fast) / 13;
      slow = slow === undefined ? c : slow + 2 * (c - slow) / 26;
    }
    assert.ok((fast - slow) * side > 0);
    assert.equal(last(x, 'Trend state'), -side);
    assert.equal(last(x, 'Trend challenged'), 0);
    assert.ok(x.calls.at(-1).bar_index < rows.length);
  }
});

test('The same range is gray under Structure and Swing. A pending reversal never paints gray', async () => {
  const path = Array.from({ length: 25 }, (_, i) => 100 + Math.abs((i + 10) % 20 - 10));
  const rows = [...path, 105, 108, 105, 102, 109, 111, 109, 97].map(quote);
  const a = await run(ribbon, rows), b = await run(ribbon, rows, { inputs: { mode: 'Swing' } });
  for (const k of ['Range ceiling', 'Range floor', 'In range']) assert.deepEqual(a.series(k), b.series(k));
  assert.ok(a.series('In range').some(Boolean));
  for (const [i, gray] of a.series('In range').entries()) {
    assert.equal(ink(a, i) === '#748392', Boolean(gray));
    if (gray) assert.equal(a.series('Trend state')[i], 0);
  }
});

const fixture = new URL('./btc-15m.json', import.meta.url);
test('The BTC example stays on its true decision bar', { skip: !existsSync(fixture) }, async () => {
  const bars = aggregate(JSON.parse(readFileSync(fixture)), 15);
  const i = bars.findIndex(b => b.openTime === Date.UTC(2026, 11, 4, 13, 30));
  assert.ok(i > 0 && bars[i].high === 52775);
  const out = await replay(crayon, bars.slice(i - 600, i + 2), {}, '15', 'crypto');
  assert.ok(Number.isNaN(out.series('Swing high').at(-2)));
  assert.equal(last(out, 'Bars since wick'), 1);
  assert.equal(last(out, 'Event level'), 52775);
  assert.equal(out.calls.at(-1).time, Date.UTC(2026, 11, 4, 13, 45));
});

const nativeFive = new URL('./btc-5m.json', import.meta.url);
test('The same BTC wick on native 5m data qualifies on its own close', { skip: !existsSync(nativeFive) }, async () => {
  const rows = JSON.parse(readFileSync(nativeFive)).map(([t, ...ohlcv]) => candle(ohlcv, t, 300_000));
  const bars = rows.filter(b => b.closeTime < Date.UTC(2026, 11, 4, 13, 35));
  const out = await replay(crayon, bars, {}, '5', 'crypto');
  assert.equal(bars.at(-1).closeTime + 1, Date.UTC(2026, 11, 4, 13, 35));
  assert.equal(bars.at(-1).close, 52439.6);
  assert.equal(last(out, 'Closed event'), -1);
  assert.equal(last(out, 'Event level'), 52775);
  assert.equal(last(out, 'Bars since wick'), 0);
  assert.equal(out.calls.at(-1).bar_index, bars.length - 1);
  assert.equal(out.series('Closed event').at(-2), 1);
});
