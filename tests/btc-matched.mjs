// Does a dot add information beyond price already moving away from a wick?
// Run node btc-timing.mjs --events > btc-timing-events.csv before this file.
// Matching only sees the history through each decision. Outcomes are read last.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregate5m, step } from './btc-events.mjs';
import { interval, month, pct } from './btc-months.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const { candles, funding } = JSON.parse(read('btc-turns.json'));
const [header, ...rows] = read('btc-timing-events.csv').trim().split(/\r?\n/);
const names = header.split(',');
const events = rows.map(line => {
  const values = line.split(',');
  assert.equal(values.length, names.length);
  return Object.fromEntries(names.map((name, i) => [name, values[i]]));
});
const start = Date.UTC(2025, 0, 1);
const end = Date.UTC(2026, 11, 1);
const first = (start - candles[0][0]) / step;
assert.equal(candles[first][0], start);
assert.equal(candles.at(-1)[0] + step, end);
const carry = new Float64Array(candles.length);
for (let i = 0; i < candles.length; i++) {
  carry[i] = i ? carry[i - 1] : 0;
  if (i % 96 === 0) {
    const [t, rate] = funding[i / 96];
    assert.equal(t, candles[i][0]);
    carry[i] += rate * candles[i][1];
  }
}
const mean = a => a.reduce((a, b) => a + b, 0) / a.length;
function median(a) {
  const b = [...a].sort((a, b) => a - b);
  return (b[Math.floor(b.length / 2)] + b[Math.floor((b.length - 1) / 2)]) / 2;
}

function priorAtr(bars) {
  const a = new Float64Array(bars.length);
  let sum = 0;
  for (let i = 0; i < bars.length - 1; i++) {
    const b = bars[i], c = i ? bars[i - 1].close : b.close;
    const r = Math.max(b.high, c) - Math.min(b.low, c);
    sum = i < 14 ? sum + r : sum * 13 / 14 + r;
    if (i >= 13) a[i + 1] = sum / 14;
  }
  return a;
}

function compare(minutes) {
  const k = minutes / 5, tf = minutes + 'm';
  const bars = aggregate5m(candles, minutes), atr = priorAtr(bars);
  const set = events.filter(e => e.tf === tf && e.version === 'regular');
  assert.ok(set.length);
  const times = new Set(set.map(e => Date.parse(e.decisionUTC)));
  assert.equal(times.size, set.length);
  const ages = new Set(set.map(e => +e.barsLater));
  const lastAge = Math.max(...ages);
  const groups = new Map();
  const point = (w, i, s) => {
    const high = s < 0, level = high ? bars[w].high : bars[w].low;
    const close = bars[i].close, previous = bars[w - 1].close, t = (i + 1) * k;
    const away = s * (close / level - 1);
    if (away <= 0) return;
    let leg = 0;
    for (let j = w - 96 / k; j < w; j++) {
      leg = Math.max(leg, high ? level - bars[j].low : bars[j].high - level);
    }
    if (leg <= 0 || atr[w] <= 0) return;
    let u = w * k;
    while (u < (w + 1) * k && candles[u][high ? 2 : 3] !== level) u++;
    assert.ok(u < (w + 1) * k);
    const when = bars[i].closeTime + 1;
    const key = [new Date(when).getUTCFullYear(), s, i - w, t - u].join('/');
    return { t, when, s, key, level, close, x: [away, atr[w] / previous, leg / previous].map(Math.log) };
  };
  const signals = set.map(row => {
    const when = Date.parse(row.decisionUTC), i = (when - candles[0][0]) / (k * step) - 1;
    const e = point(i - Number(row.barsLater), i, row.side === 'low' ? 1 : -1);
    assert.ok(e && e.level === +row.level && e.close === +row.decisionPrice && e.when === when);
    assert.equal(e.key.split('/').at(-1) * 5, +row.lagMinutes);
    groups.set(e.key, []);
    return { e, row };
  });
  for (const s of [-1, 1]) {
    const worse = s < 0 ? 'high' : 'low';
    for (let w = first / k - lastAge; w < bars.length; w++) {
      const level = bars[w][worse];
      let fresh = true;
      for (let j = w - 12 / k; j < w; j++) {
        if (s * (bars[j][worse] - level) <= 0) { fresh = false; break; }
      }
      if (!fresh) continue;
      for (let i = w; i < bars.length && i <= w + lastAge; i++) {
        if (s * (bars[i][worse] - level) < 0) break;
        if (!ages.has(i - w) || i < first / k || (i + 1) * k + 13 >= candles.length) continue;
        if (times.has(bars[i].closeTime + 1)) continue;
        const c = point(w, i, s);
        if (c && groups.has(c.key)) groups.get(c.key).push(c);
      }
    }
  }
  const limit = Math.log(1.25);
  const matched = signals.map(({ e, row }) => {
    const pool = [];
    for (const c of groups.get(e.key)) {
      if (Math.abs(c.t - e.t) <= 288) continue;
      let dist = 0;
      for (let j = 0; j < 3; j++) {
        const d = e.x[j] - c.x[j];
        if (Math.abs(d) > limit) { dist = Infinity; break; }
        dist += d * d;
      }
      if (Number.isFinite(dist)) pool.push({ c, dist });
    }
    pool.sort((a, b) => a.dist - b.dist || a.c.t - b.c.t);
    return { e, row, controls: pool.slice(0, 3).map(p => p.c) };
  });
  return { tf, matched };
}

function outcome(e) {
  const { t, s, level, close } = e;
  const bad = s > 0 ? 3 : 2, good = s > 0 ? 2 : 3;
  const enter = t + 1, exit = enter + 12;
  assert.ok(exit < candles.length && candles[enter][5] > 0 && candles[exit][5] > 0);
  const a = candles[enter][1], b = candles[exit][1];
  let held = true, moved = false, reached = false;
  for (let j = t; j < exit; j++) {
    if (s * (candles[j][bad] - level) < 0) {
      if (j < t + 12) held = false;
      break;
    }
    if (j < t + 12) moved ||= s * (candles[j][good] / close - 1) >= 0.005;
    if (j >= enter) reached ||= s * (candles[j][good] / a - 1) >= 0.005;
  }
  const net = s * (b - a - (carry[exit] - carry[enter])) / a - 0.001 * (1 + b / a);
  return { held: +held, heldAndMoved: +(held && moved), reachedBeforeBreak: +reached, net };
}

function summary({ tf, matched }) {
  for (const m of matched) {
    m.score = outcome(m.e);
    for (const key of ['held', 'heldAndMoved', 'reachedBeforeBreak']) {
      assert.equal(m.score[key], Number(m.row[key] === 'true'));
    }
    assert.ok(Math.abs(m.score.net * 100 - Number(m.row.netPct)) < 1e-7);
  }
  const compared = matched.filter(m => m.controls.length);
  const distinct = new Set(compared.flatMap(m => m.controls.map(c => c.s + '/' + c.t)));
  const ratios = [0, 1, 2].map(j => +median(compared.map(m =>
    Math.exp(m.e.x[j] - mean(m.controls.map(c => c.x[j]))))).toFixed(3));
  const rows = [];
  if (process.argv.includes('--pairs')) {
    for (const { e, row, controls, score } of matched) {
      const a = e.x.map(x => pct(Math.exp(x)));
      for (const c of controls.length ? controls : [null]) {
        const b = c ? c.x.map(x => pct(Math.exp(x))) : ['', '', ''];
        const other = c && outcome(c);
        rows.push({ tf, side: row.side, decisionUTC: row.decisionUTC, level: e.level,
          lagMinutes: row.lagMinutes, awayPct: a[0], atrPct: a[1], legPct: a[2],
          held: score.held, netPct: pct(score.net), controls: controls.length,
          controlUTC: c ? new Date(c.when).toISOString().replace('.000Z', 'Z') : '',
          controlLevel: c?.level ?? '', controlAwayPct: b[0], controlAtrPct: b[1], controlLegPct: b[2],
          controlHeld: other?.held ?? '', controlNetPct: pct(other?.net) });
      }
    }
    return rows;
  }
  for (const measure of ['held', 'heldAndMoved', 'reachedBeforeBreak', 'net']) {
    const marked = [], other = [];
    const blocks = Array.from({ length: month(end) - month(start) }, () => ({ sum: 0, count: 0 }));
    for (const m of compared) {
      const target = m.score[measure], baseline = mean(m.controls.map(c => outcome(c)[measure]));
      marked.push(target);
      other.push(baseline);
      const block = blocks[month(m.e.when) - month(start)];
      block.sum += target - baseline;
      block.count++;
    }
    const [lowerPP, upperPP] = interval(blocks);
    rows.push({ tf, measure, dots: matched.length, matched: compared.length, distinct: distinct.size,
      awayRatio: ratios[0], atrRatio: ratios[1], legRatio: ratios[2], dotPct: pct(mean(marked)),
      controlPct: pct(mean(other)), differencePP: pct(mean(marked) - mean(other)), lowerPP, upperPP });
  }
  return rows;
}
const output = [5, 15].flatMap(minutes => summary(compare(minutes)));
console.log(Object.keys(output[0]).join(','));
for (const row of output) console.log(Object.values(row).join(','));
