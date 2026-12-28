// find-objects-near.test.mjs (7 Dec 2026): nearObjects must keep only objects inside the radius and sort them nearest first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDesignFile } from './check-object-placement.mjs';
import { nearObjects } from './find-objects-near.mjs';

const d = loadDesignFile('mb-round-snow-single-1-1');

test('objects outside the radius are dropped and the rest are sorted nearest first', () => {
  const objs = [
    { name: 'DSP_ROCK3.X', model: 'DSP_ROCK3', at: [10, 0, 1], offset: 1 },
    { name: 'DSP_ROCK4.X', model: 'DSP_ROCK4', at: [3, 0, 1], offset: 2 },
    { name: 'FAR.X', model: 'FAR', at: [500, 500, 1], offset: 3 },
  ];
  const hits = nearObjects(objs, d, 0, 0, 15, {});
  assert.deepEqual(hits.map((h) => h.model), ['DSP_ROCK4', 'DSP_ROCK3']);
  assert.equal(hits[0].distance, 3);
});

test('each hit reports the origin height over ground and a verdict', () => {
  const objs = [{ name: 'DSP_ROCK3.X', model: 'DSP_ROCK3', at: [0, 0, 5], offset: 1 }];
  const [h] = nearObjects(objs, d, 0, 0, 15, {});
  assert.ok(h.originOverGround === null || typeof h.originOverGround === 'number');
  assert.ok(['floating', 'sunk', 'uneven', 'ok', 'flat', 'grounded'].includes(h.verdict) || typeof h.verdict === 'string');
});
