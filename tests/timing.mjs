// Compare 15m, 1h and 4h closes over the same elapsed 12 hours.
// Prepare btc-audit.json or eth-audit.json with btc.py --audit [eth].
// node tests/timing.mjs [--eth] [--from-2024] [--records]
// The CSV counts either direction for grouped rows. Use BreakDown.drop_warned
// and BreakUp.rise_warned for direction-specific coverage, not Colored.
// The forward and episode windows can overlap. Neither measures trade returns.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate, replay } from './legacy.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const eth = process.argv.includes('--eth');
const { candles } = JSON.parse(read(eth ? 'eth-audit.json' : 'btc-audit.json'));
const base = aggregate(candles, 15);
const hourly = aggregate(candles, 60);
const code = read('../crayon.pine');
// The 11th four-hour candle is the first with ten prior observations.
// Score from its CLOSE. Keep preceding observations for the later-period check.
const firstCommon = 11 * 16;
const first = process.argv.includes('--from-2024')
  ? base.findIndex(bar => bar.openTime === Date.UTC(2024, 0, 1)) : firstCommon;
assert.ok(first >= firstCommon && first % 16 === 0);
const horizon = 48;
const step = 900_000;
assert.ok(base.every((bar, i) => bar.openTime === base[0].openTime + i * step));
const iso = i => new Date(base[0].openTime + step * i).toISOString();
const moves = i => {
  const price = base[i].open;
  let up = false, down = false;
  for (let j = i; j < i + horizon; j++) {
    const change = base[j].close / price - 1;
    up ||= change >= .05 - 1e-12;
    down ||= change <= -.05 + 1e-12;
  }
  return { up, down, hit: up || down };
};

// Classify by confirmed event codes, independent of the chart palette.
const eventNames = new Map([[-1, 'HighRejected'], [1, 'LowReclaimed'], [2, 'BreakUp'], [-2, 'BreakDown']]);
const colorNames = new Map([[-1, 'Light rose'], [1, 'Light teal'], [2, 'Deep teal'], [-2, 'Deep rose']]);

async function signals(minutes) {
  const series = aggregate(candles, minutes);
  const out = new Map();
  for (let start = 0; start < series.length; start += 12000) {
    const from = Math.max(0, start - 1500);
    const bars = series.slice(from, start + 12000);
    const result = await replay(code, bars, {}, String(minutes), 'crypto', undefined, eth ? 100 : 10);
    const closed = result.series('Closed event');
    const paired = result.series('Two-bar turn');
    const levels = result.series('Event level');
    const tint = result.colors('Candle tint');
    assert.ok(result.series('Developing event').every(Number.isNaN));
    assert.deepEqual(tint, result.colors('Crayon'));
    assert.deepEqual(result.calls.map(a => a.bar_index), closed.flatMap((v, i) => v ? [i] : []));
    // Confirm cooldown state agrees across chunk boundaries. Store availability
    // at the open AFTER the confirming candle, never at the probe's timestamp.
    for (let j = Math.max(0, start - from - 16); j < bars.length; j++) {
      const i = (from + j + 1) * (minutes / 15);
      assert.equal(bars[j].closeTime + 1, base[0].openTime + step * i);
      if (i < first) continue;
      if (from + j < start) {
        assert.equal(closed[j], out.get(i)?.code ?? 0);
        continue;
      }
      assert.equal(!Number.isNaN(tint[j]), closed[j] !== 0);
      if (!closed[j]) continue;
      assert.ok(eventNames.has(closed[j]) && Number.isFinite(levels[j]));
      out.set(i, { code: closed[j], paired: paired[j], level: levels[j] });
    }
  }
  return out;
}
const median = xs => {
  xs.sort((a, b) => a - b);
  const i = Math.floor(xs.length / 2);
  return xs.length ? (xs[i] + xs[xs.length - i - 1]) / 2 : null;
};

const rows = [], events = [], episodes = [];
for (const minutes of [15, 60, 240]) {
  const marks = await signals(minutes);
  const byFamily = {
    All: () => true,
    Turn: m => Math.abs(m?.code) === 1,
    Break: m => Math.abs(m?.code) === 2,
    Colored: Boolean,
    ...Object.fromEntries([...eventNames].map(([id, name]) => [name, m => m?.code === id])),
  };
  for (const [family, select] of Object.entries(byFamily)) {
    let up = 0, down = 0, hits = 0, n = 0;
    for (let i = first; i + horizon <= base.length; i += minutes / 15) {
      const mark = marks.get(i);
      if (!select(mark)) continue;
      const outcome = moves(i);
      up += Number(outcome.up);
      down += Number(outcome.down);
      hits += Number(outcome.hit);
      n++;
      if (family === 'Colored') events.push({
        minutes, close_utc: iso(i), color: colorNames.get(mark.code), next_open: base[i].open,
        up: +outcome.up, down: +outcome.down, hit: +outcome.hit,
        event: eventNames.get(mark.code), code: mark.code, two_bar: mark.paired, level: mark.level,
      });
    }
    const row = { minutes, family, n, up, down, hits, pct: n ? 100 * hits / n : null };
    if (family !== 'All') {
      for (const d of [-1, 1]) {
        let last = -Infinity, eligible = 0, covered = 0, cases = 0, warned = 0, halfLeft = 0;
        const leads = [];
        for (let k = 11; k < hourly.length; k++) {
          const opens = hourly.slice(k - 11, k + 1).map(b => b.open);
          const anchor = d < 0 ? Math.max(...opens) : Math.min(...opens);
          const close = hourly[k].close;
          const crossed = d * (close / anchor - 1) >= .05 - 1e-12;
          const i = 4 * (k + 1);
          const valid = i >= first + horizon && k - last > 12;
          if (crossed) last = k;
          if (!valid) continue;
          const prior = [];
          // Require a full hour of lead, including on the 15m chart.
          for (let j = i - horizon; j <= i - 4; j++) {
            if (select(marks.get(j))) prior.push(j);
          }
          eligible++;
          if (prior.length) covered++;
          if (!crossed) continue;
          cases++;
          const lead = prior.length ? (i - prior[0]) / 4 : null;
          const remaining = prior.some(j => d * (close / base[j].open - 1) >= .025 - 1e-12);
          if (lead !== null) {
            warned++;
            leads.push(lead);
            if (remaining) halfLeft++;
          }
          episodes.push({ minutes, family, direction: d, crossing_utc: iso(i), price: close,
            first_close_utc: lead === null ? '' : iso(prior[0]), lead_hours: lead, half_left: +remaining,
            first_event: lead === null ? '' : eventNames.get(marks.get(prior[0]).code) });
        }
        const side = d < 0 ? 'drop' : 'rise';
        row[side + '_cases'] = cases;
        row[side + '_warned'] = warned;
        row[side + '_half_left'] = halfLeft;
        row[side + '_eligible'] = eligible;
        row[side + '_covered'] = covered;
        row[side + '_coverage_pct'] = 100 * covered / eligible;
        row[side + '_median_lead_h'] = median(leads);
      }
    }
    rows.push(row);
  }
  const byName = Object.fromEntries(rows.filter(r => r.minutes === minutes).map(r => [r.family, r]));
  for (const key of ['n', 'hits', 'up', 'down']) {
    assert.equal(byName.Colored[key], byName.Turn[key] + byName.Break[key]);
    assert.equal(byName.Turn[key], byName.HighRejected[key] + byName.LowReclaimed[key]);
    assert.equal(byName.Break[key], byName.BreakUp[key] + byName.BreakDown[key]);
  }
}
// A chart interval cannot change the definition or number of price episodes.
for (const d of ['rise', 'drop']) {
  const values = key => rows.filter(r => r.family !== 'All').map(r => r[d + '_' + key]);
  assert.equal(new Set(values('cases')).size, 1);
  assert.equal(new Set(values('eligible')).size, 1);
}
for (const e of episodes) {
  assert.ok(e.lead_hours === null || (e.lead_hours >= 1 && e.lead_hours <= 12));
}
if (process.argv.includes('--records')) {
  console.log(JSON.stringify({ rows, events, episodes }));
} else {
  const keys = [...new Set(rows.flatMap(Object.keys))];
  console.log(keys.join(','));
  for (const r of rows) console.log(keys.map(k => r[k] ?? '').join(','));
}
