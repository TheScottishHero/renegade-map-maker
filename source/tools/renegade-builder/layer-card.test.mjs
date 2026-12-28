import test from 'node:test';
import assert from 'node:assert/strict';
import { layerCardMeshes, RECIPES, square } from './layer-card.mjs';

const d = { extent: { x: 120, y: 80 } };
const meshes = layerCardMeshes(d);

test('the floor is whole: every square metre once, no hole under the test squares', () => {
  let area = 0;
  for (const m of meshes) if (!m.name.startsWith('PW_STUD')) for (const t of m.tris) {
    const [a, b, c] = t.map((i) => m.verts[i]);
    const flat = ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    assert.ok(flat > 0, `${m.name} faces down`);
    area += flat;
  }
  assert.equal(area, 240 * 160);
});

test('eight squares, each with its own layers, and as many studs as its number', () => {
  RECIPES.forEach((r, n) => {
    const card = meshes.find((m) => m.name === `PW_CARD${n + 1}`);
    assert.equal(card.tris.length, 18);
    assert.deepEqual(card.passes.map((p) => p.texture), r.map((l) => l[0]));
    assert.equal(meshes.find((m) => m.name === `PW_STUD${n + 1}`).tris.length, 2 * (n + 1));
  });
  assert.ok(square(0).y[0] > square(7).y[1]);
  const fade = meshes.find((m) => m.name === 'PW_CARD5').passes[1].alpha;
  assert.deepEqual([Math.min(...fade), Math.max(...fade)], [0, 1]);
});
