// A strict, centered price extreme with enough range on BOTH sides.
// This label uses hindsight. It never serves as an input to either script.
export function labels(bars, n, move) {
  const highs = new Uint8Array(bars.length), lows = new Uint8Array(bars.length);
  for (let i = n; i + n < bars.length; ++i) {
    const { high, low } = bars[i];
    let top = true, bottom = true;
    let preHigh = false, postHigh = false, preLow = false, postLow = false;
    for (let k = 1; k <= n && (top || bottom); ++k) {
      const a = bars[i - k], b = bars[i + k];
      top &&= high > a.high && high > b.high;
      bottom &&= low < a.low && low < b.low;
      preHigh ||= a.high >= low * (1 + move);
      postHigh ||= b.high >= low * (1 + move);
      preLow ||= a.low <= high * (1 - move);
      postLow ||= b.low <= high * (1 - move);
    }
    highs[i] = Number(top && preLow && postLow);
    lows[i] = Number(bottom && preHigh && postHigh);
  }
  return { highs, lows, n };
}
