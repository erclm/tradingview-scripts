// Cash bars are unadjusted for distributions. Group by the week's Friday
// label, including holiday weeks. Use the first adjusted open for execution.
import { candle } from './pine.mjs';

const day = 86_400_000;
export const group = (shares, symbol, weekly) => {
  const rows = [];
  for (const [date, o, h, l, c, v, adjusted, adjustedClose] of shares[symbol]) {
    const t = Date.parse(date), low = l * adjustedClose / c;
    const time = weekly ? t + (5 - new Date(t).getUTCDay()) * day : t;
    const last = rows.at(-1);
    if (weekly && last?.openTime === time) {
      last.high = Math.max(last.high, h);
      last.low = Math.min(last.low, l);
      last.close = c;
      last.volume += v;
      last.adjustedLow = Math.min(last.adjustedLow, low);
    } else {
      rows.push({ ...candle([o, h, l, c, v], time, day), adjusted, adjustedLow: low });
    }
  }
  return rows;
};
