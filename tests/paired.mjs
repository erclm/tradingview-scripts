// Both directions must trade the same bars. A fee stays a cost on either side.
import assert from 'node:assert/strict';

export const shades = { '-1': 'lightRose', '1': 'lightTeal', '2': 'deepTeal', '-2': 'deepRose' };

export function booksFor(...families) {
  return Object.fromEntries(families.map(name => [name, {
    until: 0, n: 0, sumSide: 0, totalBp: 0, inverseTotalBp: 0, inverseWins: 0,
  }]));
}

// A close at i enters at open i + 1 and exits at open i + 6. A signal at
// i + 5 can therefore enter at the previous exit. Use one book per family.
export function record(book, i, event, longGrossBp, feePerSideBp) {
  if (!event || i < book.until) return;
  assert.ok(event in shades && Number.isFinite(longGrossBp));
  assert.ok(feePerSideBp >= 0 && feePerSideBp < 10000);
  const side = Math.sign(event);
  const fee = 2e4 * Math.log1p(-feePerSideBp / 1e4);
  const direct = side * longGrossBp + fee;
  const inverse = -side * longGrossBp + fee;
  assert.ok(Math.abs(direct + inverse - 2 * fee) < 1e-8);
  book.until = i + 5;
  book.n++;
  book.sumSide += side;
  book.totalBp += direct;
  book.inverseTotalBp += inverse;
  book.inverseWins += Number(inverse > 0);
}
