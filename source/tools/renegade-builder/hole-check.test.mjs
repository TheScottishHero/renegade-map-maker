import test from 'node:test';
import assert from 'node:assert/strict';
import { holes } from './hole-check.mjs';

// flat ground 200 m square with a 40 x 10 m rock block on it; `gap` leaves one panel out of the block's south face
function block(gap) {
  const tris = [], quad = (a, b, c, d) => { tris.push([a, b, c], [a, c, d]); };
  for (let x = -100; x < 100; x += 10) for (let y = -100; y < 100; y += 10) {
    if (x >= -20 && x < 20 && y >= -10 && y < 0) continue;   // under the block: nothing to stand on, like a hollow mountain
    quad([x, y, 0], [x + 10, y, 0], [x + 10, y + 10, 0], [x, y + 10, 0]);
  }
  for (let x = -20; x < 20; x += 5) {
    if (!(gap && x === 0)) quad([x, -10, 0], [x + 5, -10, 0], [x + 5, -10, 10], [x, -10, 10]);
    quad([x + 5, 0, 0], [x, 0, 0], [x, 0, 10], [x + 5, 0, 10]);
    quad([x, -10, 10], [x + 5, -10, 10], [x + 5, 0, 10], [x, 0, 10]);
  }
  quad([-20, 0, 0], [-20, -10, 0], [-20, -10, 10], [-20, 0, 10]);
  quad([20, -10, 0], [20, 0, 0], [20, 0, 10], [20, -10, 10]);
  return tris;
}

test('a closed rock block has no holes', () => assert.deepEqual(holes(block(false), [[0, -10]]), []));

test('a panel missing from a rock face is seen as a hole', () => {
  const found = holes(block(true), [[0, -10]]);
  assert.ok(found.length > 0);
  assert.ok(found.every((h) => h.eye[1] < -10), 'seen from the side the gap is on');
});
