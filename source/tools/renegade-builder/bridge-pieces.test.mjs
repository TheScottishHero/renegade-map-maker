import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGE_PIECES, DECK, END, FLAT } from './bridge-pieces.mjs';

const faces = [];
BRIDGE_PIECES['tib-bridge'].make({ face: (texture, corners) => faces.push(corners), box: () => {} });
const points = faces.flat();

test('the way under the bridge is open and high enough for a tank', () => {
  const under = faces.filter((f) => Math.max(...f.map((p) => p[0])) > -7.9 && Math.min(...f.map((p) => p[0])) < 7.9);
  assert.ok(under.length > 0);
  assert.ok(Math.min(...under.flat().map((p) => p[2])) >= 5.4);
});

test('both ramps reach the ground and are not too steep to drive', () => {
  for (const end of [-END, END]) assert.ok(points.some((p) => p[0] === end && p[2] === 0));
  assert.ok(DECK / (END - FLAT) <= 0.31);
  assert.equal(Math.min(...points.map((p) => p[2])), 0);
});

test('a rail stands along both edges of the deck', () => {
  for (const y of [-5, 5]) assert.ok(points.some((p) => p[0] === FLAT && p[1] === y && p[2] === DECK + 1));
});

test('no flat floor at ground height, which would cut a hole under the bridge', () => {
  const up = faces.filter((f) => f.every((p) => p[2] > -0.45 && p[2] < 0.06) && (f[1][0] - f[0][0]) * (f[2][1] - f[0][1]) - (f[1][1] - f[0][1]) * (f[2][0] - f[0][0]) > 0);
  assert.equal(up.length, 0);
});
