// Exercise the Pine source with deterministic, zero-volume candles. The BTC
// archive is optional and uses candle close times in UTC, never chart offsets.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { aggregate, candle, replay } from './legacy.mjs';

const code = readFileSync(new URL('../crayon.pine', import.meta.url), 'utf8');
const fixture = new URL('btc-15m.json', import.meta.url);
const optional = { skip: !existsSync(fixture) && 'Use npm run test:btc to fetch the BTC archive' };
const day = 86_400_000;
const neutral = [100, 101, 99, 100];
const ten = Array(10).fill(neutral);
const rejected = [100, 104, 99.5, 99.8];
const broke = [100, 104, 99.5, 103.5];
const colors = { '-1': '#FF81A0', 1: '#50E0B6', 2: '#007961', '-2': '#B91D49' };
const names = { '-1': 'Failed rally', 1: 'Failed selloff', 2: 'Break up', '-2': 'Break down' };
const mirror = ([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c];
const last = (out, name) => out.series(name).at(-1);

function run(points, { inputs = {}, tf = '1D', type = 'stock', forming = false } = {}) {
  const duration = tf === '1W' ? 7 * day : tf === '1D' ? day : Number(tf) * 60_000;
  const start = Date.UTC(2020, 0, 6);
  const bars = points.map((p, i) => candle(p, start + i * duration, duration));
  if (forming) bars[bars.length - 1] = candle(points.at(-1), Date.now() - 1000, duration);
  return replay(code, bars, inputs, tf, type);
}

function assertHidden(out) {
  // A hidden plot may retain style metadata. No OHLC and no native tint are
  // what prevent it from appearing when previews are disabled.
  assert.ok(last(out, 'Crayon').every(Number.isNaN));
  assert.ok(Number.isNaN(out.colors('Candle tint').at(-1)));
  assert.equal(last(out, 'Closed event'), 0);
  assert.ok(Number.isNaN(last(out, 'Developing event')));
}

function assertClosed(out, event, level, point) {
  assert.equal(last(out, 'Closed event'), event);
  assert.ok(Number.isNaN(last(out, 'Developing event')));
  assert.equal(last(out, 'Event level'), level);
  assert.equal(out.colors('Crayon').at(-1), colors[event]);
  assert.equal(out.colors('Candle tint').at(-1), colors[event]);
  assert.deepEqual(last(out, 'Crayon'), point);
  const i = out.series('Closed event').length - 1;
  assert.ok(out.events.some(([bar, title]) => bar === i && title === names[event]));
  assert.equal(out.calls.at(-1).bar_index, i);
}

test('All events only colors candles. Future price moves cannot change a past mark', async () => {
  assert.doesNotMatch(code, /\b(table|label|line|box|polyline|request)\.|\b(plotshape|plotchar|plotarrow|plotbar|bgcolor|hline|fill)\(|offset\s*=/);
  const visible = code.split('\n').filter(line => /^plot\(/.test(line) && !line.includes('display=display.data_window'));
  assert.equal(visible.length, 2);
  assert.ok(visible.every(line => line.startsWith('plot(showTurn and ') && line.includes('plot.style_circles')));
  const history = [...ten, rejected, neutral, neutral, mirror(broke), mirror(rejected), neutral, broke, neutral];
  for (const [type, tf] of [['index', '1D'], ['fund', '1W'], ['stock', '1D'], ['crypto', '60']]) {
    const past = await run(history, { type, tf });
    const extended = await run([...history, [100, 220, 20, 205], [205, 210, 1, 3]], { type, tf });
    assert.ok(past.calls.length > 0);
    for (const key of ['Swing high', 'Swing low']) assert.ok(past.series(key).every(Number.isNaN));
    for (const field of ['Closed event', 'Two-bar turn', 'Event level', 'Failed extreme', 'Follow-through']) {
      assert.deepEqual(extended.series(field).slice(0, history.length), past.series(field));
    }
    assert.deepEqual(extended.colors('Candle tint').slice(0, history.length), past.colors('Candle tint'));
    assert.deepEqual(extended.events.filter(([i]) => i < history.length), past.events);
    assert.deepEqual(extended.calls.filter(a => a.bar_index < history.length), past.calls);
  }
});

test('Ten prior candles suffice. A short or flat history cannot trigger a color', async () => {
  for (const points of [
    [...ten.slice(1), rejected],
    [...Array(18).fill([100, 100, 100, 100]), rejected],
    [...ten, [100, 100, 100, 100]],
  ]) {
    const out = await run(points);
    assertHidden(out);
    assert.deepEqual(out.events, []);
    assert.deepEqual(out.calls, []);
  }
  for (const [point, event, level] of [
    [rejected, -1, 104], [mirror(rejected), 1, 96], [broke, 2, 101], [mirror(broke), -2, 99],
  ]) {
    const out = await run([...ten, point]);
    assertClosed(out, event, level, point);
    assert.deepEqual(out.events, [[10, names[event]]]);
    assert.equal(out.calls.length, 1);
  }
});

test('Auto distinguishes a listed stock from a crypto proxy on short daily and weekly charts', async () => {
  // An older price spike is inside ten bars but outside five. The sample mean
  // is 2.8 and its median is 2. The current bar must not affect either.
  const points = [[100, 109, 99, 100], ...ten.slice(1), rejected];
  for (const [type, tf, market, equity] of [
    ['stock', '1D', 'Auto', true], ['fund', '1W', 'Auto', true],
    ['index', '1D', 'Auto', true], ['dr', '1W', 'Auto', true],
    ['crypto', '1D', 'Auto', false], ['crypto', '1W', 'Auto', false],
    ['cfd', '1D', 'Stock Swing', true], ['stock', '1D', 'Crypto', false],
  ]) {
    const out = await run(points, { type, tf, inputs: { market } });
    assert.equal(last(out, 'Prior swing high'), equity ? 101 : 109);
    assert.equal(last(out, 'Typical range'), equity ? 2.8 : 2);
    if (equity) assertClosed(out, -1, 104, rejected);
    else assertHidden(out);
  }
});

test('Crypto accepts a dominant wick on a substantial candle and skips a tiny pin', async () => {
  const wick = [100, 101.4, 99.9, 100];
  for (const tf of ['15', '60', '240', '1D', '1W']) {
    const out = await run([...ten, wick], { tf, type: 'crypto' });
    assertClosed(out, -1, 101.4, wick);
  }
  assertHidden(await run([...ten, wick]));
  assertHidden(await run([...ten, [100.8, 101.2, 100.7, 100.8]], { type: 'crypto' }));
});

test('Two-bar turns confirm on bar two only. A third bar cannot revive the same test', async () => {
  const probe = [100, 102, 99.5, 101.5];
  const finish = [101.5, 101.5, 98.8, 99.2];
  for (const side of [-1, 1]) {
    const [first, second] = side === -1 ? [probe, finish] : [probe, finish].map(mirror);
    const prefix = await run([...ten, first]);
    assertHidden(prefix);
    const out = await run([...ten, first, second]);
    assert.deepEqual(out.series('Crayon').slice(0, -1), prefix.series('Crayon'));
    assert.deepEqual(out.colors('Candle tint').slice(0, -1), prefix.colors('Candle tint'));
    assertClosed(out, side, side === -1 ? 102 : 98, second);
    assert.equal(last(out, 'Two-bar turn'), 1);
    assert.equal(last(out, 'Follow-through'), side);
    const title = side === -1 ? 'Downside follow-through' : 'Upside follow-through';
    assert.deepEqual(out.events, [[11, names[side]], [11, title]]);
    assert.equal(out.calls.length, 1);
    assertHidden(await run([...ten, first, neutral, second]));
  }
});

test('A developing color can vanish or change. Neither preview nor a hidden preview sends an alert', async () => {
  // The open, high and low are identical. Only the latest price changes.
  const quiet = [100, 104, 99.5, 101.5];
  for (const [type, tf] of [['index', '1W'], ['crypto', '60']]) {
    for (const [point, event] of [[rejected, -1], [quiet, 0], [broke, 2]]) {
      const out = await run([...ten, point], { tf, type, forming: true });
      assert.equal(last(out, 'Closed event'), 0);
      assert.ok(Number.isNaN(last(out, 'Event level')));
      assert.deepEqual(out.events, []);
      assert.deepEqual(out.calls, []);
      if (event === 0) assertHidden(out);
      else {
        assert.equal(last(out, 'Developing event'), event);
        assert.deepEqual(last(out, 'Crayon'), point);
        const tint = out.colors('Candle tint').at(-1);
        assert.match(tint, /^#[0-9a-f]{6,8}$/i);
        assert.equal(tint, out.colors('Crayon').at(-1));
        assert.notEqual(tint, colors[event]);
      }
    }
    const opts = { tf, type, inputs: { live: false } };
    const off = await run([...ten, rejected], { ...opts, forming: true });
    assertHidden(off);
    assert.deepEqual(off.events, []);
    assert.deepEqual(off.calls, []);
    assertClosed(await run([...ten, rejected], opts), -1, 104, rejected);
  }
});

test('All four live previews have the same hollow body and keep their own event code', async () => {
  const fills = new Set();
  for (const [point, event] of [
    [rejected, -1], [mirror(rejected), 1], [broke, 2], [mirror(broke), -2],
  ]) {
    const out = await run([...ten, point], { forming: true });
    assert.equal(last(out, 'Developing event'), event);
    assert.equal(last(out, 'Closed event'), 0);
    assert.deepEqual(out.calls, []);
    fills.add(out.colors('Crayon').at(-1));
  }
  assert.equal(fills.size, 1);
  assert.match(code, /color body = forming \? chart\.bg_color : ink/);
  assert.match(code, /wickcolor=rim, bordercolor=rim/);
});

test('A five-bar cooldown blocks only the same kind of turn, then rearms on the sixth', async () => {
  const high = price => [100, price, 99.5, 99.8];
  const points = [...ten, rejected, high(105), mirror(rejected), neutral, neutral, high(106), high(107)];
  const out = await run(points);
  assert.deepEqual(out.series('Closed event').slice(10), [-1, 0, 1, 0, 0, 0, -1]);
  assert.deepEqual(out.calls.map(a => a.bar_index), [10, 12, 16]);
});

test('Successive breaks on one side stay quiet. An opposite break can fire immediately', async () => {
  const points = [
    ...ten, broke, [103.5, 107, 103.5, 106.5], [106.5, 106.5, 103, 104.8],
    [104.8, 105, 96, 96.5], [96.5, 96.8, 89, 89.5], neutral, [100, 116, 100, 115.8],
  ];
  const out = await run(points);
  assert.deepEqual(out.series('Closed event').slice(10), [2, 0, 0, -2, 0, 0, 2]);
  assert.deepEqual(out.calls.map(a => a.bar_index), [10, 13, 16]);
});

test('A turn takes precedence over a simultaneous break. The unused break stays armed', async () => {
  const both = [100, 104, 96, 96.3];
  const next = [96.3, 97, 91, 91.5];
  const out = await run([...ten, both, next]);
  assert.deepEqual(out.series('Closed event').slice(-2), [-1, -2]);
  assert.deepEqual(out.series('Event level').slice(-2), [104, 96]);
  assert.deepEqual(out.events, [[10, 'Failed rally'], [11, 'Break down'], [11, 'Downside follow-through']]);
  assert.deepEqual(out.calls.map(a => a.bar_index), [10, 11]);
  const turnsOnly = await run([...ten, both, next], { inputs: { breaks: false } });
  assertHidden(turnsOnly);
  assert.deepEqual(turnsOnly.events, [[10, 'Failed rally'], [11, 'Downside follow-through']]);
  assert.deepEqual(turnsOnly.calls.map(a => a.bar_index), [10]);
});

test('A gap counts toward expansion. Closing inside the range or disabling breaks suppresses the break', async () => {
  const gap = [104, 105, 103.8, 104.9];
  assertClosed(await run([...ten, gap]), 2, 101, gap);
  assertHidden(await run([...ten, [100, 103, 97, 100]]));
  for (const forming of [false, true]) {
    const out = await run([...ten, gap], { forming, inputs: { breaks: false } });
    assertHidden(out);
    assert.deepEqual(out.events, []);
    assert.deepEqual(out.calls, []);
  }
});

test('Follow-through needs a close within three bars and cancels after a closing invalidation', async () => {
  const through = [100, 100.6, 99, 99.25];
  const cancel = [100, 105, 99.5, 104.5];
  const runWatch = (before, forming = false) => run([...ten, rejected, ...before, through], {
    forming, inputs: { breaks: false },
  });
  // Neutral candles wick below the rejection low but close above it.
  const lastChance = await runWatch([neutral, neutral]);
  assert.deepEqual(lastChance.events, [[10, 'Failed rally'], [13, 'Downside follow-through']]);
  assert.deepEqual(lastChance.calls.map(a => a.bar_index), [10]);
  for (const out of [await runWatch([neutral, neutral, neutral]), await runWatch([cancel]), await runWatch([], true)]) {
    assert.deepEqual(out.events, [[10, 'Failed rally']]);
    assert.ok(Number.isNaN(last(out, 'Follow-through')));
  }
});

// Verify the complete archive, not just the named BTC example. Follow-through
// has its own notification and need not coincide with a painted candle.
function assertArchive(out, bars) {
  const closed = out.series('Closed event');
  const body = out.series('Crayon');
  const tint = out.colors('Candle tint');
  const expected = [];
  assert.equal(closed.length, bars.length);
  assert.ok(out.series('Developing event').every(Number.isNaN));
  assert.deepEqual(out.colors('Crayon'), tint);
  closed.forEach((event, i) => {
    if (!event) {
      assert.ok(Number.isNaN(tint[i]) && body[i].every(Number.isNaN));
      return;
    }
    const { open, high, low, close } = bars[i];
    assert.deepEqual(body[i], [open, high, low, close]);
    assert.equal(tint[i], colors[event]);
    expected.push([i, names[event]]);
  });
  assert.deepEqual(out.events.filter(([, title]) => !title.endsWith('follow-through')), expected);
  assert.deepEqual(out.calls.map(a => a.bar_index), expected.map(([i]) => i));
}

test('BTC Dec 4 rejects 52,775 at 14:00 UTC on 15m and 1h. The 4h high stays inside its prior range', optional, async () => {
  const rows = JSON.parse(readFileSync(fixture, 'utf8'));
  const at = hour => Date.UTC(2026, 11, 4, hour);
  for (const minutes of [15, 60, 240]) {
    const bars = aggregate(rows, minutes);
    const out = await replay(code, bars, {}, String(minutes), 'crypto');
    assertArchive(out, bars);
    const i = bars.findIndex(b => b.closeTime + 1 === at(minutes === 240 ? 16 : 14));
    assert.ok(i > 10);
    assert.equal(bars[minutes === 15 ? i - 1 : i].high, 52775);
    if (minutes === 240) {
      assert.ok(out.series('Prior swing high')[i] > bars[i].high);
      assert.equal(out.series('Closed event')[i], 0);
      assert.ok(Number.isNaN(out.colors('Candle tint')[i]));
      continue;
    }
    assert.equal(bars[i].close, 51863);
    assert.equal(out.series('Closed event')[i - 1], 0);
    assert.equal(out.series('Closed event')[i], -1);
    assert.equal(out.series('Failed extreme')[i], 52775);
    assert.equal(out.series('Two-bar turn')[i], minutes === 15 ? 1 : 0);
    assert.equal(out.series('Follow-through')[minutes === 15 ? i : i + 1], -1);
    assert.equal(out.colors('Candle tint')[i], colors[-1]);
    assert.match(out.calls.find(a => a.bar_index === i).message, /High rejected at 52775\.0/);
  }
});
