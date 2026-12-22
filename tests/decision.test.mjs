// Replay the previous Pressure and Swing displays explicitly. These assertions inspect the actual confirmed
// series, candle ink and alert calls, including the currently forming bar.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { candle, replay } from './pine.mjs';

const load = name => readFileSync(new URL('../' + name + '.pine', import.meta.url), 'utf8');
const crayon = load('crayon'), ribbon = load('cold-ribbon');
const day = 86_400_000;
const quote = x => [x, x + 1, x - 1, x];
const repeat = (n, row) => Array(n).fill(row);
const calm = repeat(60, quote(100));
const hit = [100, 101, 90, 92], lower = [92, 94, 85, 86];
const settle = repeat(5, [86, 86.5, 85.5, 86]);
const pair = [...calm, hit, lower, ...settle];

function run(code, rows, { type = 'stock', tf = '1D', inputs = {}, live = false } = {}) {
  const dt = tf === '1D' ? day : tf === '1W' ? 7 * day : Number(tf) * 60_000;
  const bars = rows.map((row, i) => candle(row, Date.UTC(2019, 0, 7) + i * dt, dt));
  if (live) bars[bars.length - 1] = candle(rows.at(-1), Date.now() - 1000, dt);
  const archived = code === crayon ? { view: 'Pressure' } : { mode: 'Swing' };
  return replay(code, bars, { ...archived, ...inputs }, tf, type);
}

const last = (r, k) => r.series(k).at(-1);
const prices = (xs, opts) => run(ribbon, xs.map(quote), opts);
const hue = (r, i = -1) => r.colors('Ribbon Top').at(i)?.slice(0, 7);
const closed = r => r.series('Closed event');
const rise = Array.from({ length: 60 }, (_, i) => 100 + i);
const path = Array.from({ length: 25 }, (_, i) => 100 + Math.abs((i + 10) % 20 - 10));
const candidate = [...path, 105];
const established = [...candidate, 108];

test('Pressure has exactly one start and one reset, even on a lower low', async () => {
  for (const [type, tf] of [['stock', '1D'], ['fund', '1D'], ['index', '1W'], ['crypto', '240']]) {
    const r = await run(crayon, pair, { type, tf });
    assert.deepEqual(closed(r).slice(59), [0, -3, 0, 0, 0, 0, 0, 3]);
    assert.deepEqual(r.series('Pressure active').slice(59), [0, 1, 1, 1, 1, 1, 1, 0]);
    assert.deepEqual(r.series('First low').slice(60), repeat(7, 90));
    assert.deepEqual(r.events, [[60, 'Pressure started'], [66, 'Ranges settled']]);
    assert.deepEqual(r.calls.map(v => v.bar_index), [60, 66]);
    assert.match(r.calls[0].message, /Check risk.*First low 90/);
    assert.match(r.calls[1].message, /Review ended/);
    assert.deepEqual(r.colors('Candle tint').filter(Boolean), ['#FF81A0', '#50E0B6']);
    assert.equal(last(r, 'Bars since pressure'), 6);
    assert.ok(last(r, 'Range multiple') <= 1);
  }
});

test('Warmup, a flat symbol, a lone ordinary wick and an expansion above the mean stay unmarked', async () => {
  for (const rows of [[...calm.slice(0, 53), hit], repeat(90, [100, 100, 100, 100]),
    [...calm, [100, 102, 99, 99.5]], [...calm, [100, 113, 98, 112]]]) {
    const r = await run(crayon, rows);
    assert.ok(closed(r).every(n => n === 0));
    assert.equal(r.calls.length, 0);
    assert.equal(r.events.length, 0);
    assert.equal(r.colors('Candle tint').filter(Boolean).length, 0);
  }
  // A gap is part of true range even when the candle itself is small.
  const gap = await run(crayon, [...calm.slice(0, 54), [90, 91, 89, 90]]);
  assert.equal(closed(gap).at(-1), -3);
});

test('An unfinished start or reset stays silent. Optional previews leave the last decision intact', async () => {
  for (const [rows, code, before] of [[[...calm, hit], -3, 0], [pair, 3, 1]]) {
    for (const live of [false, true]) {
      const r = await run(crayon, rows, { inputs: { live }, live: true });
      assert.equal(last(r, 'Closed event'), 0);
      assert.equal(last(r, 'Pressure active'), before);
      assert.equal(r.calls.length, before);
      assert.equal(r.events.length, before);
      if (live) {
        assert.equal(last(r, 'Developing event'), code);
        assert.deepEqual(last(r, 'Crayon'), rows.at(-1));
        assert.ok(!['#FF81A0', '#50E0B6'].includes(r.colors('Candle tint').at(-1)));
      } else {
        assert.ok(!Number.isFinite(last(r, 'Developing event')));
        assert.ok(!r.colors('Candle tint').at(-1));
      }
    }
  }
});

test('Short crypto intervals lengthen the windows. A stock override still uses chart bars', async () => {
  for (const [tf, step] of [['15', 16], ['60', 4], ['240', 1], ['1D', 1]]) {
    const rows = [...repeat(55 * step - 1, quote(100)), [100, 101, 3, 4]];
    const r = await run(crayon, rows, { tf, type: 'crypto' });
    assert.ok(!Number.isFinite(r.series('Range multiple').at(-2)));
    assert.equal(closed(r).at(-1), -3);
    assert.ok(last(r, 'Range multiple') >= 1.5);
  }
  const tiny = [...calm, hit];
  const defaultRun = await run(crayon, tiny, { type: 'crypto', tf: '15' });
  const manual = await run(crayon, tiny, { type: 'crypto', tf: '15', inputs: { market: 'Stock Swing' } });
  assert.equal(closed(defaultRun).at(-1), 0);
  assert.equal(closed(manual).at(-1), -3);
});

test('Later candles cannot move a pressure onset, reset or range onto an earlier bar', async () => {
  for (const [code, rows, fields] of [
    [crayon, pair, ['Closed event', 'Pressure active', 'First low', 'Range multiple']],
    [ribbon, established.map(quote), ['Trend state', 'Range ceiling', 'Range floor', 'Soft tint']],
  ]) {
    const a = await run(code, rows);
    const b = await run(code, [...rows, ...[130, 81, 112, 80, 85, 110].map(quote)]);
    for (const key of fields) assert.deepEqual(a.series(key), b.series(key).slice(0, rows.length));
    assert.deepEqual(a.events, b.events.filter(([i]) => i < rows.length));
  }
});

test('A correction can soften the band for many closes without turning gray or moving the reversal level back', async () => {
  for (const type of ['stock', 'crypto']) {
    const xs = [...rise, 157, 155, 154, 155, 154, 155, 154, 155, 154, 155, 154, 155, 153, 152];
    const r = await prices(xs, { type });
    assert.ok(!hue(r, 4));
    assert.equal(hue(r, 59), '#3D9985');
    assert.equal(r.series('Soft tint')[59], 0);
    // The fixed crypto edge enters the correction two bars later.
    const press = type === 'stock' ? 60 : 62;
    assert.ok(r.series('Soft tint').slice(press, -1).every(v => v === 1));
    assert.notEqual(r.colors('Ribbon Top')[59], r.colors('Ribbon Top')[press]);
    assert.ok(r.series('Trend state').slice(59, -1).every(v => v === 1));
    assert.ok(r.series('Reversal threshold').slice(59, -1).every(v => v === 153));
    assert.ok(r.series('In range').every(v => v === 0));
    assert.equal(hue(r), '#D16580');
    assert.equal(last(r, 'Trend state'), -1);
    assert.match(r.calls.at(-1).message, /level on close above/);
    assert.equal(r.calls.length, 2);
  }
});

test('Gray needs another complete crossing after the candidate. No timer or simple retest can start it', async () => {
  const waiting = await prices([...candidate, ...repeat(60, 104)]);
  assert.ok(waiting.series('In range').every(v => !v));
  assert.ok(waiting.series('Range floor').every(v => !Number.isFinite(v)));
  for (const [exit, expected] of [[111, 1], [99, -1]]) {
    const r = await prices([...established, 104, 105, 110, 100, exit]);
    assert.deepEqual(r.series('In range').slice(25), [0, 1, 1, 1, 1, 1, 0]);
    assert.equal(hue(r, 26), '#748392');
    assert.ok(r.series('Range floor').slice(26, -1).every(v => v === 100));
    assert.ok(r.series('Range ceiling').slice(26, -1).every(v => v === 110));
    assert.equal(last(r, 'Trend state'), expected);
    assert.ok(!Number.isFinite(last(r, 'Range floor')));
    assert.deepEqual(r.events.filter(([, s]) => s.startsWith('Range ')),
      [[26, 'Range established'], [31, 'Range broken ' + (expected === 1 ? 'upward' : 'downward')]]);
  }
});

test('An old range needs fresh two-way trade. Crossing on bar 25 renews it and a real exit takes priority', async () => {
  const x = [...established, ...repeat(24, 105)];
  const expiry = await prices([...x, ...repeat(150, 109)]);
  assert.equal(expiry.series('In range')[50], 1);
  assert.ok(expiry.series('In range').slice(51).every(v => v === 0));
  assert.ok(expiry.events.every(([, title]) => !title.startsWith('Range broken')));
  const renewed = await prices([...x, 102.5, ...repeat(24, 105), 107.5, ...repeat(24, 105), 111]);
  assert.ok(renewed.series('In range').slice(26, -1).every(v => v === 1));
  assert.equal(last(renewed, 'Trend state'), 1);
  assert.equal(renewed.events.filter(([, s]) => s === 'Range broken upward').length, 1);
});

test('An intrabar trail breach, possible rotation or range breakout cannot change a closed decision', async () => {
  for (const [xs, next] of [[rise, 91], [candidate, 110], [established, 133]]) {
    const a = await prices(xs), b = await prices([...xs, next], { live: true });
    for (const k of ['Trend state', 'In range', 'Reversal threshold', 'Range floor', 'Range ceiling', 'Soft tint']) {
      assert.equal(last(b, k), last(a, k));
    }
    assert.equal(hue(b), hue(a));
    assert.notEqual(last(b, 'Ribbon Top'), last(a, 'Ribbon Top'));
    assert.deepEqual(b.events, a.events);
    assert.deepEqual(b.calls.map(x => x.bar_index), a.calls.map(x => x.bar_index));
  }
});
