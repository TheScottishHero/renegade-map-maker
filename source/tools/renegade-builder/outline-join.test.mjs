import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from './outline-join.mjs';
import { arrange } from './build-mode.mjs';

const diamond = [[0, -38, 38, 0], [38, 0, 0, 38], [0, 38, -38, 0], [-38, 0, 0, -38]].map(([x, y, a, b]) => ({ use: 'wall', x, y, to: [a, b] }));
const isTower = (n) => n === 'gdi-tower';
const asked = [...diamond, { use: 'wall-gate', x: 0, y: -38 }, { use: 'gdi-tower', x: -20, y: 5 }, { use: 'gdi-tower', x: 30, y: 0 }];

test('the gate sits where the walls are as far apart as it is wide, and the walls end at its sides', () => {
  const out = join(asked, isTower, () => 18), gate = out.find((w) => w.use === 'wall-gate');
  assert.deepEqual([gate.x, gate.y, gate.fixed], [0, -29.5, true]);
  const front = out.filter((w) => w.to && (w.y + w.to[1]) / 2 < 0);
  assert.deepEqual(front.map((w) => [w.x, w.y]).sort((a, b) => a[0] - b[0]), [[-8.5, -29.5], [8.5, -29.5]]);
});

test('towers go to the two side corners and the walls stop inside them', () => {
  const out = join(asked, isTower, () => 18), towers = out.filter((w) => w.use === 'gdi-tower');
  assert.deepEqual(towers.map((t) => [t.x, t.y, t.turn]), [[-38, 0, 0], [38, 0, 180]]);
  for (const w of out.filter((q) => q.to)) for (const p of [[w.x, w.y], w.to]) for (const t of towers) assert.ok(Math.hypot(p[0] - t.x, p[1] - t.y) > 3.4);
});

test('a tower asked for in the middle stays there, and a lone fence line is left alone', () => {
  const out = join([...diamond, { use: 'gdi-tower', x: 0, y: 2 }], isTower, () => 18);
  assert.equal(out.find((w) => w.use === 'gdi-tower').fixed, undefined);
  const one = [diamond[0], { use: 'gdi-tower', x: 20, y: 0 }];
  assert.equal(join(one, isTower, () => 18), one);
});

test('laid out for real: towers on the corners, no wall piece missing', () => {
  const piece = (model) => ({ single: true, parts: [{ model, offset: [0, 0], yaw: 0 }], props: [] });
  const lib = new Map([['wall', piece('wall')], ['wall-gate', piece('wall-gate')], ['gdi-tower', piece('gdi-tower')]]);
  const size = (i) => ({ wall: [-5, 5, -0.5, 0.5], 'wall-gate': [-9, 9, -1, 1], 'gdi-tower': [-4.5, 4.5, -4, 4] }[i.parts[0].model]);
  const built = arrange(asked, lib, size);
  assert.equal(built.placed, built.of);
  assert.deepEqual(built.parts.filter((p) => p.model === 'gdi-tower').map((p) => p.offset), [[-38, 0], [38, 0]]);
});

test('a bit of wall too short for one piece is not left poking out beside the gate', () => {
  const v = [[0, -38], [13, -24], [38, -12], [0, 38], [-38, -12], [-13, -24]];
  const star = v.map(([x, y], i) => ({ use: 'wall', x, y, to: v[(i + 1) % v.length] }));
  const out = join([...star, { use: 'wall-gate', x: 0, y: -30 }], isTower, (n) => (n === 'wall' ? 10 : 18)).filter((w) => w.to);
  assert.equal(out.length, 4);
  assert.ok(out.every((w) => Math.hypot(w.to[0] - w.x, w.to[1] - w.y) >= 10));
});

test('a short front side keeps its corner: half pieces run from the gate side to it', () => {
  const v = [[-14, -33], [14, -33], [33, -14], [33, 14], [14, 33], [-14, 33], [-33, 14], [-33, -14]];
  const octagon = v.map(([x, y], i) => ({ use: 'wall-short', x, y, to: v[(i + 1) % v.length] }));
  const out = join([...octagon, { use: 'wall-gate', x: 0, y: -33 }], isTower, (n) => (n === 'wall-gate' ? 18 : 10), 'wall-half');
  assert.deepEqual(out.find((w) => w.use === 'wall-gate').y, -33);
  assert.deepEqual(out.filter((w) => w.use === 'wall-half').map((w) => [w.x, w.y, ...w.to]).sort((a, b) => a[0] - b[0]), [[-8.5, -33, -14, -33], [8.5, -33, 14, -33]]);
  assert.equal(out.filter((w) => w.use === 'wall-short').length, 7);
});
