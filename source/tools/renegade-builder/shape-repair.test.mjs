import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from './shape-expand.mjs';
import { problems, cutOff, highest } from './shape-check.mjs';

const box = (x, y, z, more = {}) => ({ x, y, z, look: 'concrete', ...more });
const walls = [box([-4, -3.6], [-4, 4], [0, 3]), box([3.6, 4], [-4, 4], [0, 3]), box([-3.6, 3.6], [-4, -3.6], [0, 3]), box([-3.6, 3.6], [3.6, 4], [0, 3])];

test('a sealed space is given a doorway', () => {
  const built = expand({ title: 'yard', parts: walls });
  assert.deepEqual(problems(built), []);
  assert.match(built.repaired.join(), /doorway/);
});

test('a raised floor with no way up is given a ramp', () => {
  const built = expand({ title: 'deck', parts: [box([0, 8], [-3, 3], [0, 3], { rails: true })] });
  assert.deepEqual(problems(built), []);
  assert.match(built.repaired.join(), /ramp/);
  assert.ok(highest(built) >= 3);
});

test('a design that is already walkable is not touched', () => {
  assert.equal(expand({ title: 'hut', parts: [box([-4, 4], [-3, 3], [0, 3], { room: true, doors: ['-x'] })] }).repaired, undefined);
});

test('a size where a range belongs is read as that length in the middle', () => {
  const built = expand({ title: 'hut', parts: [{ room: true, x: 6, y: 6, z: [0, 5], doors: ['-x'], look: 'brick' }] });
  assert.deepEqual(problems(built), []);
  assert.equal(Math.max(...built.parts.map((p) => p.x[1])), 3);
});

test('a fence is not put round a floor on the ground', () => {
  const built = expand({ title: 'hut', parts: [box([-4, 4], [-3, 3], [0, 3], { room: true, doors: ['-x'] }), box([-4, 4], [-3, 3], [0, 0.3], { rails: true })] });
  assert.equal(cutOff(built), null);
  assert.equal(built.repaired, undefined);
});

test('rooms stacked past the height limit are left off, not refused', () => {
  const built = expand({ title: 'tower', parts: [5, 10, 14].map((top, i) => box([-3, 3], [-3, 3], [[0, 5, 10][i], top], { room: true, doors: ['-x'] })) });
  assert.ok(!problems(built).some((w) => w.includes('"z"')), problems(built).join('; '));
});

test('a ramp into mid air is left out', () => {
  const deck = box([0, 8], [-3, 3], [0, 3], { rails: true });
  const built = expand({ title: 'deck', parts: [deck, box([-8, 0], [-1.5, 1.5], [0, 3], { up: '+x' }), box([-8, 0], [1.5, 3], [3, 6], { up: '-x' })] });
  assert.equal(built.parts.filter((p) => p.up).length, 1);
  assert.deepEqual(problems(built), []);
});

test('a ramp too long to fit is left out, and another way up is found', () => {
  const built = expand({ title: 'tall', vehicles: true, parts: [box([-4, 4], [-3, 3], [0, 8], { rails: true }), box([-6, -4], [-3, 3], [0, 8], { up: '+x' })] });
  assert.ok(!problems(built).some((w) => w.includes('within')), problems(built).join('; '));
});

test('a look we do not have becomes brick instead of refusing the design', async () => {
  const { expand } = await import('./shape-expand.mjs');
  const built = expand({ action: 'shape', title: 't', parts: [{ x: [0, 4], y: [0, 4], z: [0, 1], look: 'stone' }] });
  assert.ok(built.parts.some((p) => p.look === 'brick') && !built.parts.some((p) => p.look === 'stone'));
});
