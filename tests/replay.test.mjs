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

test('The only chart marks are two band edges, a fill and candle color', () => {
  for (const source of [ribbon, crayon]) {
    assert.doesNotMatch(source, /\b(table|label|line|box|polyline)\.|\b(plotshape|plotchar|plotarrow|barcolor|plotbar|bgcolor|hline)\(|offset\s*=/);
  }
  assert.equal((ribbon.match(/^fill\(/gm) || []).length, 1);
  assert.doesNotMatch(ribbon, /plotcandle\(/);
  assert.equal((crayon.match(/^plotcandle\(/gm) || []).length, 1);
  const visible = source => source.split('\n').filter(l => /\bplot\(/.test(l) &&
    !l.includes('display=display.data_window') && !l.includes('alertcondition'));
  assert.equal(visible(ribbon).length, 2);
  assert.deepEqual(visible(crayon), []);
});

test('A shock needs a fresh crossing, waits 12 bars and never colors an open candle', async () => {
  const wide = new Set([200, 513, 514, 518, 524, 525, 526, 528]);
  const bars = daily(Array.from({ length: 540 }, (_, i) => wide.has(i)
    ? [100, 104, 96, 100] : [100, 101, 99, 100]));
  const result = await replay(crayon, bars);
  const shocks = [513, 528];
  assert.deepEqual(result.events, shocks.map(i => [i, 'Range shock']));
  assert.deepEqual(result.calls.map(a => a.bar_index), shocks);
  assert.deepEqual(result.colors('Crayon').flatMap((v, i) => Number.isNaN(v) ? [] : [[i, v]]),
    shocks.map(i => [i, '#F6B442']));
  const forming = candle([100, 120, 90, 110], Date.now() - 1000, hour);
  const live = await replay(crayon, bars.concat(forming));
  assert.deepEqual(live.events, result.events);
  assert.ok(Number.isNaN(live.colors('Crayon').at(-1)));
  assert.equal(live.series('Range multiple').at(-1), result.series('Range multiple').at(-1));
});

test('Gap risk includes the previous close. A flat or short series stays uncolored', async () => {
  const history = Array(550).fill([100, 101, 99, 100]);
  const gap = await replay(crayon, daily([...history, [110, 111, 109, 110]]));
  assert.equal(gap.colors('Crayon').at(-1), '#F6B442');
  almost(gap.series('Range multiple').at(-1), 5);
  for (const rows of [Array(600).fill([100, 100, 100, 100]), history.slice(0, 400)]) {
    const flat = await replay(crayon, daily(rows));
    assert.deepEqual(flat.calls, []);
    assert.ok(flat.colors('Crayon').every(Number.isNaN));
  }
});

test('Auto changes context with the instrument and interval, while candle rules stay fixed', async () => {
  const rows = daily(Array.from({ length: 80 }, () => [100, 101, 99, 100]));
  const probe = crayon + '\nplot(sweepBars, "Window")';
  for (const [type, tf, window, spread, closes] of [
    ['crypto', '15', 16, .22, 2], ['crypto', '60', 12, .20, 2], ['crypto', '240', 9, .18, 2],
    ['crypto', '1D', 10, .18, 2], ['stock', '1D', 10, .20, 2], ['fund', '1W', 8, .18, 1],
  ]) {
    const context = await replay(probe, rows, {}, tf, type);
    assert.equal(context.series('Window').at(-1), window);
    const state = await replay(ribbon, rows, {}, tf, type);
    assert.equal(state.series('Minimum spread in ATR').at(-1), spread);
    assert.equal(state.series('Required closes').at(-1), closes);
  }
});

test('One-bar and two-bar failures mirror correctly without recoloring the first candle', async () => {
  // A steady decline follows a flat history. Reflect prices around 1,000 for the rising case.
  const history = Array.from({ length: 560 }, (_, i) => {
    const open = 1000 - 3 * Math.max(0, i - 520);
    const close = 1000 - 3 * Math.max(0, i - 519);
    return [open, open + 0.5, close - 0.5, close];
  });
  const one = [[880, 890, 878, 881], [881, 882, 876, 877]];
  const two = [[880, 890, 879, 887], [887, 887.5, 873, 874]];
  for (const [pattern, delay] of [[one, 0], [two, 1]]) {
    for (const rising of [false, true]) {
      const points = history.concat(pattern);
      const bars = daily(rising ? points.map(([o, h, l, c]) => [2000 - o, 2000 - l, 2000 - h, 2000 - c]) : points);
      const prefix = await replay(crayon, bars.slice(0, -1));
      const result = await replay(crayon, bars);
      const colors = result.colors('Crayon');
      assert.deepEqual(colors.slice(0, -1), prefix.colors('Crayon'));
      const ink = rising ? '#23D9C1' : '#FF658F';
      assert.deepEqual(colors.slice(-2), delay ? [NaN, ink] : [ink, NaN]);
      assert.equal(result.series('Failed extreme')[history.length + delay], rising ? 1110 : 890);
      assert.equal(result.series('Follow-through').at(-1), rising ? 1 : -1);
      assert.deepEqual(result.events.slice(-2), [
        [history.length + delay, rising ? 'Failed selloff' : 'Failed rally'],
        [history.length + 1, rising ? 'Upside follow-through' : 'Downside follow-through'],
      ]);
    }
  }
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
  assert.ok(Number.isNaN(live.colors('Crayon').at(-1)));
  assert.equal(close.colors('Crayon').at(-1), '#FF658F');
});

test('15m waits for bar two, 4h waits for its own close', optional, async () => {
  for (const [minutes, end] of [[15, event], [240, event + 2 * hour]]) {
    const bars = through(btc(minutes), end).slice(-2500);
    const result = await crypto(bars, minutes);
    const names = i => result.events.filter(([n]) => n === i).map(([, name]) => name);
    if (minutes === 15) {
      assert.deepEqual(names(bars.length - 2), ['Range shock']);
      assert.equal(result.colors('Crayon').at(-2), '#F6B442');
      assert.equal(result.series('Follow-through').at(-1), -1);
    }
    assert.ok(names(bars.length - 1).includes('Failed rally'));
    assert.equal(result.colors('Crayon').at(-1), '#FF658F');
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
  const base = await replay(crayon, history, {}, '60', 'crypto');
  for (const [closes, expected] of [
    [[51717.1, 51800, 51700], true],
    [[51800, 51800, 51800, 51700], false],
    [[52775, 51700], true],
    [[52775.1, 51700], false],
  ]) {
    const later = closes.map((close, i) => candle(
      [close, close + 10, Math.min(51700, close), close], event + hour * i, hour,
    ));
    const result = await replay(crayon, history.concat(later), {}, '60', 'crypto');
    assert.equal(result.events.some(([i, name]) =>
      i >= history.length && name === 'Downside follow-through'), expected);
    for (const field of ['Failed extreme', 'Follow-through level', 'Range multiple', 'Next test price']) {
      assert.deepEqual(result.series(field).slice(0, history.length), base.series(field));
    }
  }
});

test('Every colored close produces one combined alert. Pink and mint win ties with gold', optional, async () => {
  const bars = btc(60);
  const result = await crypto(bars, 60);
  const colors = result.colors('Crayon');
  const names = colors.map(() => new Set());
  for (const [i, title] of result.events) names[i].add(title);
  const expected = names.map(s => s.has('Failed rally') ? '#FF658F' : s.has('Failed selloff') ? '#23D9C1'
    : s.has('Range shock') ? '#F6B442' : NaN);
  assert.deepEqual(colors, expected);
  const overlay = result.series('Crayon');
  for (const [i, { open, high, low, close }] of bars.entries()) {
    if (Number.isNaN(colors[i])) assert.ok(overlay[i].every(Number.isNaN));
    else assert.deepEqual(overlay[i], [open, high, low, close]);
  }
  assert.deepEqual(result.calls.map(a => a.bar_index), colors.flatMap((v, i) => Number.isNaN(v) ? [] : [i]));
  for (const ink of ['#FF658F', '#23D9C1', '#F6B442']) assert.ok(colors.includes(ink));
  const both = result.calls.filter(a => /Failed .*Range shock/.test(a.message));
  assert.ok(both.length > 0);
  for (const a of both) assert.notEqual(colors[a.bar_index], '#F6B442');
});
