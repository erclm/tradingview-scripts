import assert from 'node:assert/strict';
import { Indicator, PineTS } from 'pinets';

export function candle([open, high, low, close, volume = 0], openTime, duration) {
  return { openTime, open, high, low, close, volume, closeTime: openTime + duration - 1 };
}

export async function replay(code, bars, inputs = {}, interval = '1D', type = 'stock', dailyBars,
  scale = type === 'crypto' ? 10 : 100, basecurrency = '') {
  const provider = {
    configure() {},
    getMarketData: async (_, tf) => dailyBars && ['1D', 'D', '1440'].includes(tf) ? dailyBars : bars,
    getSymbolInfo: async () => ({
      type, basecurrency, timezone: 'Etc/UTC', mintick: 1 / scale, minmove: 1, pricescale: scale,
      session: '24x7', ticker: 'TEST', tickerid: 'TEST:TEST', prefix: 'TEST',
    }),
  };
  const runtime = new PineTS(provider, 'TEST:TEST', interval, bars.length);
  runtime.setAlertMode('all');
  const out = await runtime.run(new Indicator(code, inputs));
  assert.deepEqual(out.warnings, []);
  const calls = out.alerts.filter(a => a.type === 'alert');
  assert.equal(new Set(calls.map(a => a.bar_index)).size, calls.length);
  assert.ok(calls.every(a => a.freq === 'once_per_bar_close' && !/NaN|undefined/.test(a.message)));
  return {
    colors: name => out.plots[name].data.map(p => p.options.color),
    series: name => out.plots[name].data.map(p => p.value),
    events: out.alerts.filter(a => a.type === 'alertcondition').map(a => [a.bar_index, a.title]),
    calls,
  };
}

export function aggregate(rows, minutes) {
  const step = minutes / 15;
  assert.ok(Number.isInteger(step) && step >= 1 && rows.length % step === 0);
  const result = [];
  for (let i = 0; i < rows.length; i += step) {
    const part = rows.slice(i, i + step);
    assert.equal(part.length, step);
    const high = Math.max(...part.map(r => r[2]));
    const low = Math.min(...part.map(r => r[3]));
    const volume = part.reduce((total, r) => total + r[5], 0);
    result.push(candle([part[0][1], high, low, part.at(-1)[4], volume], part[0][0], minutes * 60_000));
  }
  return result;
}
