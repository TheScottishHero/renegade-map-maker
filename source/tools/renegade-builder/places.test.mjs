// places.test.mjs: every set layout keeps the rules: nothing inside anything else, the way in clear, the middle open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { PLACES, placePreset } from './places.mjs';

const boxes = new Map();
function boxOf({ model, offset: [x, y], deg }) {
  if (!boxes.has(model)) { const v = drawnMeshes(readFileSync(new URL('../game-data/Archive/always/' + model + '.w3d', import.meta.url))).flatMap((m) => m.verts); boxes.set(model, v); }
  const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), v = boxes.get(model).map(([a, b]) => [x + c * a - s * b, y + s * a + c * b]);
  return [0, 1].map((k) => [Math.min(...v.map((p) => p[k])), Math.max(...v.map((p) => p[k]))]);
}

for (const kind of Object.keys(PLACES)) {
  test(kind + ': nothing overlaps, the way in and the middle stay clear', () => {
    const p = placePreset('x', kind), all = p.props.map((q) => ({ q, b: boxOf(q) }));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const over = [0, 1].map((k) => Math.min(all[i].b[k][1], all[j].b[k][1]) - Math.max(all[i].b[k][0], all[j].b[k][0]));
      assert.ok(Math.min(...over) <= 0.25, all[i].q.model + ' ' + all[i].q.offset + ' and ' + all[j].q.model + ' ' + all[j].q.offset);
    }
    for (const { q, b } of all) {
      assert.ok(Math.hypot(...q.offset) <= p.radius - 4, 'outside: ' + q.model + ' ' + q.offset);
      assert.ok(!(b[0][0] < 2 && b[0][1] > -2 && b[1][0] < -7), 'in the way in: ' + q.model + ' ' + q.offset);
      if (kind !== 'spill site') assert.ok(Math.hypot(...q.offset) > 4, 'in the middle: ' + q.model + ' ' + q.offset);
    }
  });
}

test('a place is asked for in plain words and unknown ones are refused', () => {
  assert.equal(placePreset('x', 'Fuel-Depot').title, 'fuel depot');
  assert.throws(() => placePreset('x', 'castle'), /There are/);
});
