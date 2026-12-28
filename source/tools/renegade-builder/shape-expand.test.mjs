import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from './shape-expand.mjs';
import { problems } from './shape-check.mjs';

const of = (...parts) => expand({ title: 't', parts });
const ramp = (x, y, z) => ({ x, y, z, up: '+x', look: 'concrete' });

test('a room gets a doorway, so it passes the walking check', () => {
  assert.deepEqual(problems(of({ room: true, x: [-4, 4], y: [-3, 3], z: [0, 3], doors: ['-x', '+y'], look: 'brick' })), []);
});

test('rails leave a gap where the ramp arrives', () => {
  const r = of({ x: [0, 8], y: [-3, 3], z: [0, 3], rails: true, look: 'concrete' }, ramp([-8, 0], [-1, 1], [0, 3]));
  assert.deepEqual(problems(r), []);
  const west = r.parts.filter((p) => p.x[0] === 0 && p.x[1] === 0.4 && p.z[0] === 3);
  assert.deepEqual(west.map((p) => p.y), [[-3, -1], [1, 3]]);
});

test('a room with a roof to stand on can be climbed to', () => {
  const r = of({ room: true, stand: true, x: [0, 8], y: [-3, 3], z: [0, 2.7], doors: ['+y'], look: 'brick' }, ramp([-8, 0], [-1, 1], [0, 3]));
  assert.deepEqual(problems(r), []);
});

test('a block written twice is kept once', () => {
  const b = { x: [0, 1], y: [0, 1], z: [0, 2], look: 'metal' };
  assert.equal(of(b, { ...b }).parts.length, 1);
});

test('small slips are put right: short ramp, high floor slab, drawn off to one side', () => {
  const r = of({ x: [40, 48], y: [10, 16], z: [0, 0.5], look: 'concrete' }, { x: [42, 48], y: [11, 15], z: [0.5, 3], look: 'concrete', rails: true }, ramp([40, 42], [12, 13], [0, 3]));
  assert.deepEqual(problems(r), []);
});

test('a floating deck is stood on posts, and the plain top of a pillar is not called unreachable', () => {
  const r = of({ x: [-4, 4], y: [-3, 3], z: [3, 3.4], look: 'metal' }, { x: [6, 9], y: [-1, 2], z: [0, 5], look: 'brick' });
  assert.deepEqual(problems(r), []);
});

test('a room has its doorway on the wall asked for and nowhere else', () => {
  const r = of({ room: true, x: [-4, 4], y: [-3, 3], z: [0, 3], doors: ['-x'], look: 'brick' });
  const open = (x, y) => !r.parts.some((p) => x > p.x[0] && x < p.x[1] && y > p.y[0] && y < p.y[1] && p.z[0] < 1 && p.z[1] > 1);
  assert.deepEqual([open(-3.8, 0), open(3.8, 0), open(0, -2.8), open(0, 2.8)], [true, false, false, false]);
});
