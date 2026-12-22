// Pine is the source of truth. Only after replay do we look at subsequent prices.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { candle, replay } from './pine.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
export const current = read('../btc-turns.pine');
export const previous = read('./fixtures/btc-turns-v2.pine');
export const step = 300_000;

export function aggregate5m(rows, minutes) {
  const n = minutes / 5, result = [];
  assert.ok(Number.isInteger(n) && n >= 1 && rows.length % n === 0);
  for (let i = 0; i < rows.length; i += n) {
    const [t, o] = rows[i];
    let h = -Infinity, l = Infinity, v = 0;
    for (let j = i; j < i + n; j++) {
      assert.equal(rows[j][0], rows[0][0] + j * step);
      h = Math.max(h, rows[j][2]);
      l = Math.min(l, rows[j][3]);
      v += rows[j][5];
    }
    result.push(candle([o, h, l, rows[i + n - 1][4], v], t, step * n));
  }
  return result;
}

export async function decisions(bars, minutes, version, hours) {
  const old = version === 'v2', watch = version === 'watch';
  const source = old ? previous : current;
  const alerts = [], events = [];
  const daily = minutes === 1440;
  assert.ok(!watch || (daily && hours));
  // Include a substantial pre-roll for ATR and previous marker state.
  for (let first = 0; first < bars.length; first += 30_000) {
    const base = Math.max(0, first - 800);
    const part = bars.slice(base, first + 30_000);
    const r = await replay(source, watch ? hours : part, watch ? { 'Early daily watches': true } : {},
      daily ? '1D' : String(minutes), 'crypto', watch ? part : undefined, 10, 'BTC');
    const high = r.series('Rejected high'), low = r.series('Reclaimed low');
    const price = r.series('Tested price'), age = r.series('Bars since extreme');
    const trade = old ? null : r.series('Decision price');
    const clock = old ? null : r.series('Decision UTC (HHMM)');
    const early = old ? null : r.series('Early watch');
    assert.equal(price.length, part.length);
    for (let j = first - base; j < part.length; j++) {
      const top = Number.isFinite(high[j]), bottom = Number.isFinite(low[j]);
      for (const s of old ? [price, age] : [price, age, trade, clock, early]) {
        assert.equal(Number.isFinite(s[j]), top || bottom);
      }
      if (!(top || bottom)) continue;
      const i = base + j, wick = i - age[j], level = price[j], sign = top ? -1 : 1;
      assert.ok(top !== bottom && Number.isInteger(age[j]) && age[j] >= 0 && wick >= 0);
      assert.ok(!events.length || events.at(-1).i + 1 < i, 'Adjacent calls');
      assert.ok(top ? high[j] > level : low[j] < level);
      const provisional = early?.[j] === 1;
      let when = bars[i].closeTime + 1, close = bars[i].close;
      if (provisional) {
        assert.ok(watch && age[j] === 0);
        // Daily candles in the public data begin at midnight UTC.
        const n = clock[j] === 0 ? 24 : clock[j] / 100;
        assert.ok(Number.isInteger(n) && n >= 1 && n <= 24);
        const seen = hours.slice(i * 24, i * 24 + n);
        when = seen.at(-1).closeTime + 1;
        close = seen.at(-1).close;
        assert.equal(level, top ? Math.max(...seen.map(b => b.high)) : Math.min(...seen.map(b => b.low)));
      } else {
        assert.equal(level, top ? bars[wick].high : bars[wick].low);
      }
      if (!old) {
        assert.equal(trade[j], close);
        const dt = new Date(when);
        assert.equal(clock[j], dt.getUTCHours() * 100 + dt.getUTCMinutes());
      }
      const name = provisional ? (top ? 'BTC daily high watch' : 'BTC daily low watch')
                               : (top ? 'BTC high rejected' : 'BTC low reclaimed');
      alerts.push([i, name]);
      events.push({ i, wick, sign, level, when, close, provisional });
    }
    const stream = r.events.filter(([j]) => j + base >= first).map(([j, name]) => [j + base, name]);
    assert.deepEqual(stream, alerts.splice(0));
  }
  return events;
}
