import test from 'node:test';
import assert from 'node:assert/strict';
import { Tris, floating, openEdges, walk } from './sound-check.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
const quad = (t, a, b, c, d, owner, mesh = 'PW_FG1') => { for (const v of [[a, b, c], [a, c, d]]) { const q = t.add(v, owner); q.mesh = mesh; q.solid = true; } };
const floor = (skip) => { const t = new Tris(); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (skip !== x + ',' + y) quad(t, [x * 4, y * 4, 0], [x * 4 + 4, y * 4, 0], [x * 4 + 4, y * 4 + 4, 0], [x * 4, y * 4 + 4, 0], 0); return t; };
const box = (t, x, y, z, s, owner) => { const p = (i, j, k) => [x + i * s, y + j * s, z + k * s]; for (const f of [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]]) quad(t, ...f.map((q) => p(...q)), owner, 'BOX'); };
const rim = (a, b) => [a, b].every((p) => p[0] === 0) || [a, b].every((p) => p[0] === 32) || [a, b].every((p) => p[1] === 0) || [a, b].every((p) => p[1] === 32);

test('a box on the ground, one sunk into it and one stacked on another are held; one 40 cm up, and what stands on it, float', () => {
  const t = floor(); box(t, 5, 5, 0, 1, 1); box(t, 5, 5, 1, 1, 2); box(t, 10, 10, -0.5, 1, 3); box(t, 20, 20, 0.4, 1, 4); box(t, 20, 20, 1.4, 1, 5);
  assert.deepEqual(floating(t, 6), [4, 5]);
});
test('closed ground has no open edge; one missing tile, and one 10 cm step, are found', () => {
  const g = (t) => t.owner === 0;
  assert.equal(openEdges(floor(), g, rim).length, 0);
  assert.equal(openEdges(floor('3,3'), g, rim).length, 4);
  const t = floor('3,3'); quad(t, [12, 12, 0.1], [16, 12, 0.1], [16, 16, 0.1], [12, 16, 0.1], 0); assert.equal(openEdges(t, g, rim).length, 8);
});
test('a wall right across stops the player, a doorway lets them through', () => {
  const wall = (door) => { const t = floor(); for (let y = 0; y < 32; y += 4) if (!door || y !== 12) quad(t, [16, y, 0], [17, y, 3], [17, y + 4, 3], [16, y + 4, 0], 0), quad(t, [17, y, 3], [18, y, 0], [18, y + 4, 0], [17, y + 4, 3], 0); return walk(t, [2, 2], { ext: { x: 32, y: 32 } }); };
  assert.equal(wall(false)(30.5, 5.5), false); assert.equal(wall(true)(30.5, 5.5), true);
});
test('our own pieces, which have a hyphen in their name, are listed', () => {
  const b = Buffer.alloc(200); b[10] = 9; b.write('gdi-tower', 11, 'latin1'); [1, 0, 0, 5, 0, 1, 0, 6, 0, 0, 1, 7].forEach((v, i) => b.writeFloatLE(v, 24 + i * 4));
  assert.deepEqual(listStaticObjects(b).map((o) => o.model), ['gdi-tower']);
});
