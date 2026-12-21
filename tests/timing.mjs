// Compare the three intraday overlays over the same elapsed 12 hours.
// First run npm run audit:btc or npm run audit:eth to prepare the local fixture.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate, replay } from './pine.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const eth = process.argv.includes('--eth');
const { candles } = JSON.parse(read(eth ? 'eth-audit.json' : 'btc-audit.json'));
const base = aggregate(candles, 15);
const hourly = aggregate(candles, 60);
const code = read('../crayon.pine');
const first = 514 * 16; // First available 15m open after 514 complete 4h candles.
const horizon = 48;
const step = 900_000;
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

async function colors(minutes) {
  const series = aggregate(candles, minutes);
  const out = new Map();
  for (let start = 0; start < series.length; start += 12000) {
    const from = Math.max(0, start - 1500);
    const bars = series.slice(from, start + 12000);
    const result = await replay(code, bars, {}, String(minutes), 'crypto', undefined, eth ? 100 : 10);
    const ink = result.colors('Crayon');
    for (let j = start - from; j < bars.length; j++) {
      const i = (from + j + 1) * (minutes / 15);
      if (i < first || Number.isNaN(ink[j])) continue;
      const name = { '#F6B442': 'Gold', '#FF658F': 'Pink', '#23D9C1': 'Mint' }[ink[j]];
      assert.ok(name);
      out.set(i, name);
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
  const marks = await colors(minutes);
  const byFamily = {
    All: () => true,
    Gold: color => color === 'Gold',
    Rejection: color => color === 'Pink' || color === 'Mint',
    Colored: color => !!color,
  };
  for (const [family, select] of Object.entries(byFamily)) {
    let up = 0, down = 0, hits = 0, n = 0;
    for (let i = first; i + horizon <= base.length; i += minutes / 15) {
      if (!select(marks.get(i))) continue;
      const outcome = moves(i);
      up += Number(outcome.up);
      down += Number(outcome.down);
      hits += Number(outcome.hit);
      n++;
      if (family === 'Colored') events.push({
        minutes, close_utc: iso(i), color: marks.get(i), next_open: base[i].open,
        up: +outcome.up, down: +outcome.down, hit: +outcome.hit,
      });
    }
    const row = { minutes, family, n, up, down, hits, pct: 100 * hits / n };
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
            first_close_utc: lead === null ? '' : iso(prior[0]), lead_hours: lead, half_left: +remaining });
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
