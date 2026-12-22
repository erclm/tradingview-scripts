// Check the Pine plots and conditions themselves, including the last open bar.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { candle, replay } from './pine.mjs';
import { aggregate5m, current as code, decisions } from './btc-events.mjs';

const day = 86_400_000;
const clock = { '5': 5, '15': 15, '60': 60, '240': 240, '720': 720, '1D': 1440, '3D': 4320, '1W': 10080 };
// A one-point range keeps the ordinary probe below the four-ATR spike threshold.
const still = [100, 100.5, 99.5, 100];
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

test('Repeated calls rest for eight hours. An opposite rejection can reset the swing', async () => {
  const rows = [...quiet(96), raise];
  check(await run([...rows, mirror(raise)]), [[96, -1, 103, 0]]);
  check(await run([...rows, still, mirror(raise)]), [[96, -1, 103, 0], [98, 1, 97, 0]]);
  const repeat = [100, 104, 99.9, 99.95];
  check(await run([...rows, ...quiet(47), repeat]), [[96, -1, 103, 0]]);
  check(await run([...rows, ...quiet(95), repeat]), [[96, -1, 103, 0]]);
  check(await run([...rows, ...quiet(96), repeat]), [[96, -1, 103, 0], [193, -1, 104, 0]]);
  check(await run([...rows, still, mirror(raise), ...quiet(46), repeat]),
    [[96, -1, 103, 0], [98, 1, 97, 0], [145, -1, 104, 0]]);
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

test('A wide spike can reject without closing red. A weak pullback cannot', async () => {
  const open = [...quiet(96), [100, 108, 100, 105]];
  for (const [rows, side, value] of [[open, -1, 108], [open.map(mirror), 1, 92]]) {
    check(await run(rows), [[96, side, value, 0]]);
    check(await run(rows, '5', 'BTC', true), []);
  }
  const shallow = [...quiet(96), [100, 108, 100, 106]];
  check(await run(shallow), []);
  check(await run([...shallow, [106, 107, 104, 105]]), [[97, -1, 108, 1]]);
  check(await run([...shallow, [106, 110, 104, 109]]), []);
});

test('A second same-side dot needs an intact first hour, a new test and a timely reclaim', async () => {
  const good = [...quiet(96), raise, ...quiet(12), [100, 105, 100, 104], [104, 104, 101, 102]];
  check(await run(good.slice(0, -1)), [[96, -1, 103, 0]]);
  check(await run(good), [[96, -1, 103, 0], [110, -1, 105, 1]]);
  check(await run(good.map(mirror)), [[96, 1, 97, 0], [110, 1, 95, 1]]);
  const failed = good.slice();
  failed[98] = [100, 103.2, 99, 100];
  check(await run(failed), [[96, -1, 103, 0]]);
  const late = [...good.slice(0, -1), ...quiet(12, [104, 104.5, 103, 104]), good.at(-1)];
  check(await run(late), [[96, -1, 103, 0]]);
  const chain = [...good, ...quiet(12), [102, 109, 101, 108], [108, 108, 102, 104]];
  check(await run(chain), [[96, -1, 103, 0], [110, -1, 105, 1]]);
});

test('A lower high needs a real sweep and an intact half hour. No automatic alternating dots', async () => {
  const head = [...quiet(96), [100, 107, 100, 106], [106, 106.5, 105.5, 106], ...quiet(3), mirror(raise), ...quiet(51)];
  const sweep = [100, 102, 99.9, 100];
  const full = [...head, sweep, ...quiet(5)];
  const i = full.length - 1;
  check(await run(full.slice(0, -1)), [[101, 1, 97, 0]]);
  check(await run(full), [[101, 1, 97, 0], [i, -1, 102, 5]]);
  check(await run(full.map(mirror)), [[101, -1, 103, 0], [i, 1, 98, 5]]);
  const broken = full.slice();
  broken[i - 2] = [100, 102.1, 99, 101];
  check(await run(broken), [[101, 1, 97, 0]]);
  check(await run([...head, ...quiet(6)]), [[101, 1, 97, 0]]);
  const noLow = full.slice();
  noLow[101] = still;
  check(await run(noLow), []);
});

const hour = day / 24;
const hourStart = Math.floor(Date.now() / hour) * hour;
const watchInput = { 'Early daily watches': true };
const before = [...quiet(30, range), [100, 101, 95, 95.5]];
const firstHours = [[95.5, 96, 94, 94.5], [94.5, 96, 93, 95.3], [95.3, 97, 95, 96.4], [96.4, 97, 95.1, 96]];
async function dayReplay(inside, { invert = false, skip = -1, active = false, enabled = true, history = before } = {}) {
  const anchor = active ? hourStart - 4 * hour : Date.UTC(2025, 4, 12);
  const start = anchor - history.length * day;
  const flip = r => invert ? mirror(r) : r;
  const bars = history.map((v, j) => candle(flip(v), start + j * day, day));
  const sub = inside.map((v, j) => candle(flip(v), anchor + j * hour, hour)).filter((_, j) => j !== skip);
  const parent = [sub[0].open, Math.max(...sub.map(v => v.high)), Math.min(...sub.map(v => v.low)), sub.at(-1).close];
  bars.push(candle(parent, anchor, day));
  const warm = history.flatMap((bar, i) => Array.from({ length: 24 }, (_, h) =>
    candle(flip(bar), start + i * day + h * hour, hour)));
  return replay(code, warm.concat(sub), enabled ? watchInput : {}, '1D', 'crypto', bars, 10, 'BTC');
}
test('Daily watch uses three completed hours, including on an open day. No later wick substitution', async () => {
  const dayIndex = before.length;
  const bad = [96, 96, 81, 82];
  for (const invert of [false, true]) {
    for (const [inside, active] of [[firstHours, true], [[...firstHours, bad], true], [[...firstHours, bad], false]]) {
      const r = await dayReplay(inside, { invert, active });
      assert.deepEqual(r.events, [[dayIndex, invert ? 'BTC daily high watch' : 'BTC daily low watch']]);
      assert.equal(r.series(price)[dayIndex], invert ? 107 : 93);
      assert.equal(r.series('Decision price')[dayIndex], invert ? 104 : 96);
      assert.equal(r.series('Decision UTC (HHMM)')[dayIndex], active ? new Date(hourStart).getUTCHours() * 100 : 400);
      assert.equal(r.series('Early watch')[dayIndex], 1);
    }
  }
});

test('A missing hour, failed first reclaim, insufficient history or incomplete last hour cannot issue a watch', async () => {
  const bad = [96, 96.2, 94.2, 94.8];
  const regained = [94.8, 96, 94.8, 95.9];
  const attempts = [...firstHours.slice(0, 2), bad, regained, ...quiet(4, regained)];
  for (const [rows, args] of [
    [firstHours.slice(0, 3), { active: true }], [firstHours, { enabled: false, active: true }],
    [firstHours, { skip: 1, active: true }], [attempts, {}],
    [firstHours, { history: before.slice(-5), active: true }],
    [[firstHours[0], firstHours[0], ...firstHours.slice(1)], { active: true }],
  ]) {
    const r = await dayReplay(rows, args);
    assert.ok(!r.events.some(([, title]) => title.includes('watch')));
  }
});

const cases = new URL('./btc-december.json', import.meta.url);
test('BTCUSDT 5m and 15m. Both sides, real availability times, unaltered prices and no backdating',
  { skip: !existsSync(cases) }, async () => {
    const raw = JSON.parse(readFileSync(cases));
    for (const tf of [5, 15]) {
      const bars = aggregate5m(raw, tf);
      const got = await decisions(bars, tf, 'regular');
      const point = (day, hour, minute, side, level, price) => {
        const event = got.find(e => e.when === Date.UTC(2026, 11, day, hour, minute));
        assert.ok(event, `${tf}m day ${day} ${hour}:${minute}`);
        assert.deepEqual([event.sign, event.level, event.close], [side, level, price]);
        assert.equal(bars[event.i].closeTime + 1, event.when);
        return event;
      };
      point(5, 13, 30, 1, 40797.1, 41921.3);
      point(20, 13, 15, -1, 47450, 47081.1);
      point(20, 14, tf === 5 ? 5 : 15, 1, 45866.2, tf === 5 ? 46552.8 : 46490.4);
      const last = point(20, 19, 15, -1, 46982.6, 46856);
      const prefix = await decisions(bars.slice(0, last.i + 1), tf, 'regular');
      assert.deepEqual(prefix, got.filter(e => e.i <= last.i));
      const old = await decisions(bars, tf, 'v2');
      assert.ok(!old.some(e => [47450, 46982.6].includes(e.level)));
    }
  });

test('4h captures the washout and failed retest on the actual decision candle',
  { skip: !existsSync(cases) }, async () => {
    const raw = JSON.parse(readFileSync(cases));
    const bars = aggregate5m(raw, 240);
    const dots = await decisions(bars, 240, 'regular');
    const expected = [
      [5, 16, 1, 40797.1, 42245.7], [10, 4, -1, 51104.4, 48873.2],
      [18, 16, 1, 43780, 45353.8], [20, 16, -1, 47450, 46360.7],
    ];
    for (const [day, hour, side, wick, price] of expected) {
      const event = dots.find(e => e.when === Date.UTC(2026, 11, day, hour));
      assert.ok(event, `Missing 4h event for day ${day} at ${hour} UTC`);
      assert.deepEqual([event.sign, event.level, event.close], [side, wick, price]);
      const prefix = await decisions(bars.slice(0, event.i + 1), 240, 'regular');
      assert.deepEqual(prefix, dots.filter(e => e.i <= event.i));
    }
    const old = await decisions(bars, 240, 'v2');
    assert.ok(!old.some(e => e.level === 47450 || e.level === 40797.1));
  });

test('A 4h retest must clear recent closes and return inside. Reaching the area alone is insufficient', async () => {
  // Prior wick 105, prior closing high 103. A four-bar high can still fall short of the wick.
  const setup = [...quiet(48), [100, 105, 100, 103], ...quiet(5)];
  const reject = [100, 104.5, 99.9, 102];
  for (const invert of [false, true]) {
    const transform = rows => invert ? rows.map(mirror) : rows;
    const side = invert ? 1 : -1;
    const expected = [[48, side, invert ? 95 : 105, 0]];
    check(await run(transform(setup), '240'), expected);
    const act = transform([...setup, reject]);
    check(await run(act, '240'), [...expected, [54, side, invert ? 95.5 : 104.5, 0]]);
    check(await run(act, '240', 'BTC', true), expected);
    check(await run(transform([...setup, [100, 103, 99.9, 101]]), '240'), expected);
    check(await run(transform([...setup, [100, 104.5, 99.9, 103.5]]), '240'), expected);
  }
});

test('A broken December level remains visible after the failure on both short charts',
  { skip: !existsSync(cases) }, async () => {
    const raw = JSON.parse(readFileSync(cases));
    const t = Date.UTC(2026, 11, 19, 7, 45);
    const breach = raw.find(([time, , high]) => time >= t && high > 47400);
    assert.equal(breach[0], Date.UTC(2026, 11, 19, 8, 5));
    for (const tf of [5, 15]) {
      const bars = aggregate5m(raw, tf);
      const item = dots => dots.find(e => e.when === t);
      const early = item(await decisions(bars.filter(b => b.closeTime < t), tf, 'regular'));
      assert.deepEqual([early.sign, early.level, early.close], [-1, 47400, 47074.1]);
      assert.deepEqual(item(await decisions(bars, tf, 'regular')), early);
    }
  });

const longHistory = new URL('./btc-turns.json', import.meta.url);
test('Optional daily watch reveals the December low only after the third closed hour back inside',
  { skip: !existsSync(cases) || !existsSync(longHistory) }, async () => {
    const raw = JSON.parse(readFileSync(longHistory)).candles.slice(-200 * 288)
      .concat(JSON.parse(readFileSync(cases)));
    const daily = aggregate5m(raw, 1440), hours = aggregate5m(raw, 60);
    const decision = Date.UTC(2026, 11, 5, 16), level = 40797.1;
    const findLevel = list => list.find(e => e.level === level);
    const regular = findLevel(await decisions(daily, 1440, 'regular'));
    assert.deepEqual([regular.when, regular.close, regular.provisional], [Date.UTC(2026, 11, 7), 46403.6, false]);
    const early = findLevel(await decisions(daily, 1440, 'watch', hours));
    assert.deepEqual([early.when, early.close, early.provisional], [decision, 42245.7, true]);
    for (const until of [decision - hour, decision]) {
      const prefix = hours.filter(h => h.closeTime < until);
      const dayBars = daily.filter(b => b.openTime < until);
      const part = prefix.slice(-((until - dayBars.at(-1).openTime) / hour));
      // No prices from later in the day may enter the partial candle.
      dayBars[dayBars.length - 1] = candle([part[0].open, Math.max(...part.map(b => b.high)),
        Math.min(...part.map(b => b.low)), part.at(-1).close], part[0].openTime, day);
      const prefixEvent = findLevel(await decisions(dayBars, 1440, 'watch', prefix));
      assert.deepEqual(prefixEvent, until === decision ? early : undefined);
    }
  });
