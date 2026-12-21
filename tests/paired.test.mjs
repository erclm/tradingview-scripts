import assert from 'node:assert/strict';
import test from 'node:test';
import { booksFor, record } from './paired.mjs';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} differs from ${b}`);

test('The inverse of a losing trade still pays for entry and exit', () => {
  const { turn } = booksFor('turn');
  record(turn, 0, -1, 49.6324, 5);
  close(turn.totalBp, -49.6324 + 20000 * Math.log(.9995));
  close(turn.inverseTotalBp, 49.6324 + 20000 * Math.log(.9995));
  assert.equal(turn.inverseWins, 1);
  assert.ok(turn.inverseTotalBp < -turn.totalBp);
});

test('A flat market can lose both ways. Reversing the side reverses funding', () => {
  for (const event of [-2, -1, 1, 2]) {
    const { flat, paid } = booksFor('flat', 'paid');
    record(flat, 0, event, 0, 10);
    record(paid, 0, event, 0 - 3, 10);
    close(flat.totalBp, 20000 * Math.log(.999));
    close(flat.inverseTotalBp, flat.totalBp);
    close(paid.inverseTotalBp - flat.inverseTotalBp, 3 * Math.sign(event));
    assert.equal(paid.inverseWins, 0);
  }
});

test('Both directions share the first eligible trade and each family has its own clock', () => {
  const b = booksFor('turn', 'break', 'combined');
  for (const [i, event] of [[1, -1], [2, 2], [4, 1], [6, 1]]) {
    record(b.combined, i, event, i * 10, 0);
    record(b[Math.abs(event) === 1 ? 'turn' : 'break'], i, event, i * 10, 0);
  }
  assert.deepEqual(b.turn, b.combined);
  assert.equal(b.turn.n, 2);
  assert.equal(b.turn.totalBp, 50);
  assert.equal(b.turn.inverseTotalBp, -50);
  assert.equal(b.break.n, 1);
  assert.equal(b.break.inverseTotalBp, -20);
});
