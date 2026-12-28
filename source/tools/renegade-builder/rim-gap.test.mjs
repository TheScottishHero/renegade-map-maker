// rim-gap.test.mjs (7 Dec 2026): a prop touching the ground with only one side still floats (the owner: "these still floating").
import test from 'node:test';
import assert from 'node:assert/strict';
import { underside, rimGap } from './rim-gap.mjs';

const ring = (z, r = 1) => [[r, 0, z], [0, r, z], [-r, 0, z], [0, -r, z]];
const box = [...ring(0), ...ring(3, 0.6)];

test('flat ground: a seated base ring has no gap', () => assert.equal(rimGap(underside(box), () => 0), 0));

test('on a slope the downhill side is reported even though the uphill side touches', () => {
  assert.equal(rimGap(underside(box), (x) => (x > 0 ? 0 : -0.5)), 0.5);
});

test('a pine trunk that bulges higher up is judged only by its foot', () => {
  const trunk = [...ring(0, 1), ...ring(6, 4)];
  assert.equal(rimGap(underside(trunk, { ringOnly: true }), () => 0), 0);
});

test('an overhanging part of a made object is not an underside (flag cloth, AC duct)', () => {
  const flag = [[0, 0, 0], [0.1, 0, 0], [0, 0.1, 0], [0.1, 0.1, 0], [1.5, 0, 1.2], [1.5, 0.1, 1.2], [0, 0, 3]];
  assert.equal(rimGap(underside(flag, { ringOnly: true }), () => 0), 0);
});
