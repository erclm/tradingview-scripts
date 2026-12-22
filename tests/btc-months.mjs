export const pct = x => Number.isFinite(x) ? Number((100 * x).toFixed(3)) : '';

// Resample entire calendar months, including quiet months, to keep signals
// exposed to the same burst of volatility together. Descriptive intervals only.
export function interval(blocks) {
  let state = 51991;
  const resampled = [];
  for (let i = 0; i < 4000; i++) {
    let sum = 0, count = 0;
    for (let j = 0; j < blocks.length; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const block = blocks[Math.floor(state / 2 ** 32 * blocks.length)];
      sum += block.sum;
      count += block.count;
    }
    if (count) resampled.push(sum / count);
  }
  resampled.sort((a, b) => a - b);
  const q = p => pct(resampled[Math.floor(p * resampled.length)]);
  return [q(0.025), q(0.975)];
}

export function month(t) {
  const d = new Date(t);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}
