// Run the actual Pine files with a deterministic data provider, never a broker.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { aggregate, candle, replay } from './legacy.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const ribbon = read('../cold-ribbon.pine');
const hour = 3_600_000;
const day = 24 * hour;
const fixture = new URL('btc-15m.json', import.meta.url);
const optional = { skip: !existsSync(fixture) && 'Run npm run test:btc to fetch the BTC fixture' };

function barsFrom(points, tf = '1D') {
  const step = tf === '1W' ? 7 * day : tf === '1D' ? day : Number(tf) * 60_000;
  return points.map((p, i) => candle(p, Date.UTC(2020, 0, 6) + i * step, step));
}

const colors = { bull: '#3D9985', bear: '#D16580', range: '#748392', chop: '#929FAA' };
const shade = (result, i) => result.colors('Ribbon Top').at(i).slice(0, 7);
const quote = x => [x, x + 1, x - 1, x];
const barsOf = (closes, tf) => barsFrom(closes.map(quote), tf);
const climb = Array.from({ length: 60 }, (_, i) => 100 + i);
// 100 → 110 → 100 → 104. The first 25 closes make one complete rotation.
const rotation = Array.from({ length: 25 }, (_, i) => 100 + Math.abs((i + 10) % 20 - 10));
const rangeBreaks = result => result.events.filter(([, title]) => title.startsWith('Range broken'));

test('Cold Ribbon draws only its two edges and one fill', () => {
  assert.doesNotMatch(ribbon, /\b(table|label|line|box|polyline)\.|\b(plotshape|plotchar|plotarrow|plotcandle|barcolor|plotbar|bgcolor|hline)\(|offset\s*=/);
  assert.equal((ribbon.match(/^fill\(/gm) || []).length, 1);
  const visible = ribbon.split('\n').filter(line => /\bplot\(/.test(line)
    && !line.includes('display=display.data_window') && !line.includes('alertcondition'));
  assert.equal(visible.length, 2);
  assert.ok(visible.every(line => line.includes('display.pane')));
});

test('The earlier directional palette still works without changing the band or its alerts', async () => {
  const bars = barsOf([...climb, ...climb.toReversed()]);
  const current = await replay(ribbon, bars);
  const earlier = await replay(ribbon, bars, { palette: 'Soft Sage / Dusty Rose' });
  for (const [i, key, old] of [[59, 'bull', '#6F8F82'], [-1, 'bear', '#D18A8A']]) {
    assert.equal(shade(current, i), colors[key]);
    assert.equal(shade(earlier, i), old);
  }
  for (const key of ['Ribbon Top', 'Ribbon Bottom', 'Trend state', 'In range']) {
    assert.deepEqual(current.series(key), earlier.series(key));
  }
  assert.deepEqual(current.events, earlier.events);
  assert.deepEqual(current.calls, earlier.calls);
});

test('A direct move speeds up both stock edges. Crypto and Classic retain fixed speeds', async () => {
  // With raw edges, the first step out of a flat history has efficiency 1.
  const bars = barsOf([...Array(35).fill(100), 110]);
  const run = (type, inputs = {}) => replay(ribbon, bars, { dailyBlend: 1, ...inputs }, '1D', type);
  const stock = await run('stock');
  const fixed = await run('crypto');
  for (const [edge, length] of [['Ribbon Top', 12], ['Ribbon Bottom', 25]]) {
    assert.ok(Math.abs(stock.series(edge).at(-1) - (100 + 10 * 6 / (length + 3))) < 1e-7);
    assert.ok(Math.abs(fixed.series(edge).at(-1) - (100 + 10 * 2 / (length + 1))) < 1e-7);
  }
  const capped = await run('stock', { fastLen: 1, slowLen: 2 });
  assert.equal(capped.series('Ribbon Top').at(-1), 110);
  assert.equal(capped.series('Ribbon Bottom').at(-1), 110);
  for (const [type, inputs, expected] of [
    ['index', {}, stock], ['fund', {}, stock], ['dr', {}, stock],
    ['crypto', { market: 'Stock Swing' }, stock], ['stock', { market: 'Crypto' }, fixed],
    ['stock', { mode: 'Classic' }, fixed],
  ]) {
    const result = await run(type, inputs);
    for (const edge of ['Ribbon Top', 'Ribbon Bottom', 'Stock direction']) {
      assert.deepEqual(result.series(edge), expected.series(edge));
    }
  }
});

test('Auto selects the interval profile and respects manual controls', async () => {
  for (const [type, tf, spread, closes] of [
    ['crypto', '15', .22, 2], ['crypto', '60', .20, 2], ['crypto', '240', .18, 2],
    ['crypto', '1D', .18, 2], ['crypto', '1W', .18, 2], ['stock', '1D', .20, 2],
    ['index', '1D', .20, 2], ['fund', '1W', .18, 1],
  ]) {
    const result = await replay(ribbon, barsOf(climb, tf), {}, tf, type);
    assert.equal(result.series('Minimum spread in ATR').at(-1), spread);
    assert.equal(result.series('Required closes').at(-1), closes);
    assert.equal(result.series('Trend state').at(-1), 1);
    assert.equal(Number.isNaN(result.series('Stock direction').at(-1)), type === 'crypto');
  }
  const manual = await replay(ribbon, barsOf(climb), { manualTrend: true, spreadInput: .4, closesInput: 3 });
  assert.equal(manual.series('Minimum spread in ATR').at(-1), .4);
  assert.equal(manual.series('Required closes').at(-1), 3);
});

test('Flat stock closes stay neutral until the seed has a direction', async () => {
  // Positive intrabar range makes ATR available even when every close ties.
  const history = Array(40).fill(100);
  const flat = await replay(ribbon, barsOf(history));
  assert.ok(flat.series('Stock direction').every(v => v === 0));
  assert.ok(flat.series('Trend state').every(v => v === 0));
  assert.equal(shade(flat, -1), colors.chop);
  assert.deepEqual(flat.calls, []);
  assert.deepEqual(flat.events, []);
  for (const sign of [1, -1]) {
    const result = await replay(ribbon, barsOf([...history, 100 + sign]));
    assert.deepEqual(result.series('Stock direction').slice(-2), [0, sign]);
    assert.equal(shade(result, -1), sign > 0 ? colors.bull : colors.bear);
    assert.deepEqual(result.calls.map(a => a.bar_index), [history.length]);
  }
});

test('A wick or an exact trail touch cannot reverse the stock direction', async () => {
  // The path has ATR 2. The last favorable close is 159, so the trail is 153.
  // Reflect the fixture to check a falling seed and the opposite reversal.
  for (const sign of [1, -1]) {
    const raw = [...climb.map(quote), [159, 160, 150, 153], quote(152.9)];
    const bars = barsFrom(sign > 0 ? raw : raw.map(([o, h, l, c]) => [300 - o, 300 - l, 300 - h, 300 - c]));
    const result = await replay(ribbon, bars);
    for (const field of ['Stock direction', 'Trend state']) {
      assert.deepEqual(result.series(field).slice(-3), [sign, sign, -sign]);
    }
    assert.equal(result.series('Bars in trend').at(-1), 1);
    assert.equal(shade(result, -1), sign > 0 ? colors.bear : colors.bull);
    assert.deepEqual(result.calls.filter(a => a.bar_index >= climb.length).map(a => a.bar_index), [bars.length - 1]);
  }
});

test('Faint gray chop and a denser gray rotation have different requirements, even with no volume', async () => {
  const narrow = barsOf(Array.from({ length: 80 }, (_, i) => 100 + i % 2));
  const chop = await replay(ribbon, narrow);
  assert.ok(chop.series('In range').every(v => v === 0));
  assert.ok(chop.series('Trend state').slice(-40).every(v => v === 0));
  assert.equal(shade(chop, -1), colors.chop);
  const oneWay = await replay(ribbon, barsOf([...Array(12).fill(100), ...Array(14).fill(110)]));
  assert.ok(oneWay.series('In range').every(v => v === 0));
  const bars = barsOf([...rotation, 105], '1W');
  for (const type of ['index', 'crypto']) {
    const result = await replay(ribbon, bars, {}, '1W', type);
    assert.deepEqual(result.series('In range').slice(-2), [0, 1]);
    assert.equal(result.series('Trend state').at(-1), 0);
    assert.equal(shade(result, -1), colors.range);
  }
  const classic = await replay(ribbon, bars, { mode: 'Classic' }, '1W');
  assert.ok(classic.series('In range').every(v => v === 0));
  assert.ok(classic.colors('Ribbon Top').every(v => [colors.bull, colors.bear].includes(v.slice(0, 7))));
});

test('The floor and ceiling survive rolling-window changes, expire after 25 bars and never slide', async () => {
  const bars = barsOf([...rotation, ...Array(28).fill(105)]);
  const result = await replay(ribbon, bars);
  const box = result.series('In range');
  assert.deepEqual(box.flatMap((v, i) => v ? [i] : []), Array.from({ length: 25 }, (_, i) => i + 25));
  for (const [plot, level] of [['Range floor', 100], ['Range ceiling', 110]]) {
    assert.deepEqual(result.series(plot), box.map(active => active ? level : NaN));
  }
  assert.deepEqual(rangeBreaks(result), []);
  assert.equal(shade(result, 49), colors.range);
  assert.equal(shade(result, 50), colors.chop);
});

test('A range needs a close outside its bounds and cannot reuse stale contacts', async () => {
  for (const [escape, direction] of [[111, 'upward'], [99, 'downward']]) {
    const restart = [...rotation, 105, 110, 100, escape, ...Array(33).fill(105)];
    const bars = barsOf([...restart, ...rotation, 105]);
    const result = await replay(ribbon, bars);
    assert.deepEqual(result.series('In range').slice(25, 29), [1, 1, 1, 0]);
    const active = result.series('In range');
    assert.ok(active.slice(29, restart.length).every(v => v === 0));
    assert.equal(active.at(-1), 1, 'fresh rotation must qualify again');
    assert.deepEqual(rangeBreaks(result), [[28, 'Range broken ' + direction]]);
  }
});

test('A developing candle moves the edges but cannot change the confirmed tint or alert', async () => {
  for (const [history, price] of [[climb, 115], [[...rotation, 105], 115]]) {
    const before = barsOf(history);
    const previous = await replay(ribbon, before);
    const live = await replay(ribbon, [...before, candle(quote(price), Date.now() - 1000, day)]);
    const closed = await replay(ribbon, barsOf([...history, price]));
    for (const edge of ['Ribbon Top', 'Ribbon Bottom']) {
      assert.notEqual(live.series(edge).at(-1), previous.series(edge).at(-1));
      assert.equal(live.colors(edge).at(-1), previous.colors(edge).at(-1));
      assert.deepEqual(closed.colors(edge).slice(0, -1), previous.colors(edge));
    }
    assert.notEqual(shade(closed, -1), shade(previous, -1));
    for (const field of ['Stock direction', 'Trend state', 'In range', 'Range floor', 'Range ceiling', 'Bars in trend']) {
      assert.equal(live.series(field).at(-1), previous.series(field).at(-1));
      assert.deepEqual(closed.series(field).slice(0, -1), previous.series(field));
    }
    assert.deepEqual(live.events, previous.events);
    assert.deepEqual(live.calls, previous.calls);
    assert.ok(closed.events.length > previous.events.length);
  }
});

test('Resuming either direction after neutral bars does not repeat its start alert', async () => {
  const path = [...climb, ...Array(65).fill(159), ...climb.map(x => x + 60),
    ...climb.map(x => 318 - x), ...Array(65).fill(159), ...climb.map(x => 258 - x)];
  for (const type of ['stock', 'crypto']) {
    const result = await replay(ribbon, barsOf(path), {}, '1D', type);
    const state = result.series('Trend state');
    const starts = state.flatMap((v, i) => v && v !== state[i - 1] ? [i] : []);
    for (const side of [1, -1]) {
      const entries = starts.filter(i => state[i] === side);
      assert.ok(entries.length >= 2);
      assert.ok(entries.every(i => result.series('Bars in trend')[i] === 1));
    }
    const firstUp = state.indexOf(1), firstDown = state.indexOf(-1);
    assert.deepEqual(result.calls.map(a => a.bar_index), [firstUp, firstDown]);
    assert.deepEqual(result.events.filter(([, name]) => name.endsWith('Regime Started')),
      [[firstUp, 'Bull Regime Started'], [firstDown, 'Bear Regime Started']]);
  }
});

function btc(minutes) {
  return aggregate(JSON.parse(read('btc-15m.json')), minutes);
}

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
  const expectedCalls = [];
  let side = 0;
  for (const [i, b] of bars.entries()) {
    const d = expected.get(b.openTime - b.openTime % day);
    assert.equal(direction[i], d);
    if (d !== side) side = 0;
    if (!side && d && d === state[i] && d !== state[i - 1]) {
      side = d;
      expectedCalls.push(i);
    }
    assert.equal(matched[i], side);
  }
  assert.ok(expectedCalls.length > 0);
  assert.deepEqual(filtered.calls.map(a => a.bar_index), expectedCalls);
});
