// Check the Pine plots and conditions themselves, including the last open bar.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { candle, replay } from './pine.mjs';

const code = readFileSync(new URL('../btc-turns.pine', import.meta.url), 'utf8');
const day = 86_400_000;
const clock = { '5': 5, '15': 15, '60': 60, '240': 240, '720': 720, '1D': 1440, '3D': 4320, '1W': 10080 };
const still = [100, 100.1, 99.9, 100];
const range = [100, 101, 99, 100];
const quiet = (count, bar = still) => Array(count).fill(bar);
const mirror = ([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c];
const raise = [100, 103, 99.9, 99.95];
const probe = [100, 103, 99.95, 100.2];
const follow = [100.2, 100.3, 99.7, 99.8];
const price = 'Tested price', age = 'Bars since extreme';
const run = (rows, tf = '5', currency = 'BTC', open = false) => {
  const dt = clock[tf] * 60_000;
  const start = open ? Date.now() - 500 - (rows.length - 1) * dt : Date.UTC(2017, 0, 2);
  const bars = rows.map((v, i) => candle(v, start + i * dt, dt));
  return replay(code, bars, {}, tf, 'crypto', undefined, 10, currency);
};
function check(r, expected) {
  const high = r.series('Rejected high'), low = r.series('Reclaimed low');
  const levels = r.series(price), ages = r.series(age);
  const got = [];
  for (let i = 0; i < levels.length; i++) {
    const top = Number.isFinite(high[i]), bottom = Number.isFinite(low[i]);
    assert.ok(!(top && bottom));
    assert.equal(Number.isFinite(levels[i]), top || bottom);
    assert.equal(Number.isFinite(ages[i]), top || bottom);
    if (top || bottom) {
      assert.ok(top ? high[i] > levels[i] : low[i] < levels[i]);
      got.push([i, top ? -1 : 1, levels[i], ages[i]]);
    }
  }
  assert.deepEqual(got, expected);
  assert.deepEqual(r.events, got.map(([i, side]) => [i, side < 0 ? 'BTC high rejected' : 'BTC low reclaimed']));
}

test('Only BTC and XBT get marks. Use the same candle on all supported chart clocks', async () => {
  const rows = [...quiet(100), raise];
  for (const tf of Object.keys(clock)) check(await run(rows, tf), [[100, -1, 103, 0]]);
  check(await run(rows.map(mirror), '5', 'XBT'), [[100, 1, 97, 0]]);
  for (const other of ['ETH', 'NVDA', '']) check(await run(rows, '5', other), []);
});

test('5m requires all eight hours, a material leg and a material retreat', async () => {
  check(await run([...quiet(95), raise]), []);
  check(await run([...quiet(96), raise]), [[96, -1, 103, 0]]);
  check(await run([...quiet(96), [100, 101, 99.9, 99.95]]), []);
  const walked = Array.from({ length: 95 }, (_, i) => [100 + i / 50, 100.04 + i / 50, 99.99 + i / 50, 100.02 + i / 50]);
  check(await run([still, ...walked, [101.9, 102.2, 101.7, 101.8]]), []);
});

test('A recent flurry cannot create its own established price', async () => {
  const history = quiet(100);
  // An elevated close from 25 bars ago counts. One exactly 24 bars back is too recent.
  const old = history.slice(), recent = history.slice();
  old[75] = recent[76] = [100, 101.1, 99.95, 101];
  check(await run([...old, probe]), [[100, -1, 103, 0]]);
  check(await run([...recent, probe]), []);
});

test('An intact extreme gets one more close. The dot never moves to the earlier bar', async () => {
  const rows = [...quiet(96), probe];
  check(await run(rows), []);
  check(await run([...rows, follow]), [[97, -1, 103, 1]]);
  check(await run([...rows, follow].map(mirror)), [[97, 1, 97, 1]]);
  check(await run([...rows, [100.2, 100.3, 99.9, 99.95]]), []);
  check(await run([...rows, still, follow]), []);
  check(await run([...rows, [100.2, 104, 100, 103.9]]), []);
});

test('One side rests for four hours on 5m. Opposite dots cannot be adjacent', async () => {
  const rows = [...quiet(96), raise];
  check(await run([...rows, mirror(raise)]), [[96, -1, 103, 0]]);
  check(await run([...rows, still, mirror(raise)]), [[96, -1, 103, 0], [98, 1, 97, 0]]);
  const repeat = [100, 104, 99.9, 99.95];
  check(await run([...rows, ...quiet(47), repeat]), [[96, -1, 103, 0]]);
  check(await run([...rows, ...quiet(48), repeat]), [[96, -1, 103, 0], [145, -1, 104, 0]]);
});

test('Daily rejection through both closes, deep wick, next close and conflicting sides', async () => {
  const calm = quiet(60, range);
  const attempt = [100, 104, 100, 102];
  check(await run([...calm, [100, 103, 99.2, 99.8]], '1D'), [[60, -1, 103, 0]]);
  check(await run([...calm, [100, 107, 100, 104]], '1D'), [[60, -1, 107, 0]]);
  check(await run([...calm, attempt], '1D'), []);
  check(await run([...calm, attempt, [102, 103, 99.5, 99.7]], '1D'), [[61, -1, 104, 1]]);
  check(await run([...calm, [100, 110, 90, 100]], '1D'), []);
});

test('After a multi-day run, clearing the extreme day suffices without undoing the whole run', async () => {
  const runUp = [...quiet(60, range), [100, 106, 99.5, 105], [105, 109, 104, 108]];
  const rollover = [108, 108.5, 102, 103];
  check(await run(runUp, '1D'), []);
  check(await run([...runUp, rollover], '1D'), [[62, -1, 109, 1]]);
  check(await run([...runUp, rollover].map(mirror), '1D'), [[62, 1, 91, 1]]);
  check(await run([...runUp, [108, 108.5, 103, 104]], '1D'), []);
  check(await run([...runUp, [108, 110, 102, 103]], '1D'), [[62, -1, 110, 0]]);
});

test('No intrabar preview or open-bar condition, including a possible second close', async () => {
  for (const rows of [[...quiet(96), raise], [...quiet(96), probe, follow]]) {
    check(await run(rows, '5', 'BTC', true), []);
  }
  check(await run([...quiet(30, range), [100, 107, 100, 104]], '1D', 'BTC', true), []);
});

test('An invalidated level stays on its decision bar after new data arrives', async () => {
  const prefix = [...quiet(96), probe, follow];
  const later = [...prefix, [99.8, 110, 99.8, 109], ...quiet(50)];
  for (const bars of [prefix, later]) {
    check(await run(bars), [[97, -1, 103, 1]]);
    check(await run(bars.map(mirror)), [[97, 1, 97, 1]]);
  }
});

const fixture = new URL('./btc-5m.json', import.meta.url);
test('BTCUSDT perpetual on 4 December 2026. No low just before the 52,775 rejection',
  { skip: !existsSync(fixture) }, async () => {
    const rows = JSON.parse(readFileSync(fixture)).map(([t, ...v]) => candle(v, t, 300_000));
    const r = await replay(code, rows, {}, '5', 'crypto', undefined, 10, 'BTC');
    const start = Date.UTC(2026, 11, 4);
    const times = r.events.filter(([i]) => rows[i].openTime >= start && rows[i].openTime < start + day);
    assert.deepEqual(times.map(([i]) => [(rows[i].closeTime + 1 - start) / 60_000, r.series(price)[i], r.series(age)[i]]),
      [[515, 50078.3, 0], [815, 52775, 0], [1235, 47457.6, 0]]);
    assert.equal(rows[times[1][0]].close, 52439.6);
  });
