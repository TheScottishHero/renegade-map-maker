import test from 'node:test';
import assert from 'node:assert/strict';
import { problems, placeProps } from './shape-check.mjs';

const deck = { x: [0, 8], y: [-3, 3], z: [0, 3], look: 'concrete' };
const ramp = { x: [-8, 0], y: [-1.5, 1.5], z: [0, 3], up: '+x', look: 'concrete' };
const of = (...parts) => ({ title: 't', parts });
const why = (r) => problems(r).join('; ');

test('a deck with a ramp passes and a prop stands on the deck', () => {
  assert.deepEqual(problems(of(deck, ramp)), []);
  assert.equal(placeProps({ ...of(deck, ramp), props: [['dsp_srcrate', 4, 0]] })[0][4], 3);
});

test('a deck meant to be stood on, with no way up, is refused', () => assert.match(why(of({ ...deck, floor: true })), /nobody can walk/));
test('a steep ramp is refused', () => assert.match(why(of(deck, { ...ramp, x: [-4, 0] })), /too steep/));
test('a floating block is refused', () => assert.match(why(of(deck, ramp, { x: [20, 22], y: [0, 2], z: [4, 5], look: 'metal' })), /floats/));

test('a closed room is refused and the same room with a doorway passes', () => {
  const wall = (x, y) => ({ x, y, z: [0, 3], look: 'brick' });
  const roof = { x: [-3, 3], y: [-3, 3], z: [3, 3.3], look: 'brick', roof: true };
  const three = [wall([-3, 3], [2.6, 3]), wall([-3, -2.6], [-3, 3]), wall([2.6, 3], [-3, 3])];
  assert.match(why(of(...three, wall([-3, 3], [-3, -2.6]), roof)), /nobody can walk/);
  assert.deepEqual(problems(of(...three, wall([-3, -1], [-3, -2.6]), wall([1, 3], [-3, -2.6]), roof)), []);
});
