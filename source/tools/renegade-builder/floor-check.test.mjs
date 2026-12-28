import test from 'node:test';
import assert from 'node:assert/strict';
import { floorOf, wrongFloor, floorOfPart } from './floor-check.mjs';

const slab = (tex, z0, z1 = z0) => ({ v: [[0, 0, z0], [4, 0, z0], [4, 4, z1], [0, 4, z1]], t: [[0, 1, 2], [0, 2, 3]], names: [tex], texIds: [0], attr: 0 });

test('a wall picture walked on is wrong; buried under the ground it does not count', () => {
  assert.equal(wrongFloor(floorOf([slab('gd_wall.tga', 0, 0.26)], 0)).length, 1);
  assert.deepEqual(floorOf([slab('gd_wall.tga', 0, 0.26)], 0, 0.26), []);
  assert.deepEqual(wrongFloor(floorOf([slab('l05_wood01.tga', 0)], 0)), []);
});

test('the tower is sunk so only its concrete floor shows', () => {
  const rows = floorOfPart({ from: 'M06', model: 'gdi-tower' });
  assert.equal(rows[0].tex, 'gd_flor');
  assert.deepEqual(wrongFloor(rows), []);
});
