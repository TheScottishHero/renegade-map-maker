import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDesign, parseArgs } from './batch.mjs';

test('batch options require at least two reserved QA maps', () => {
  assert.throws(() => parseArgs(['--count', '1']), /safe limits/);
  assert.deepEqual(parseArgs(['--count', '2', '--seed', '42', '--attempts', '0']).count, 2);
});

test('design generation only accepts reserved mb-qa names and preserves template content', () => {
  const template = { name: 'old', terrain: { seed: 1, wobble: 2, melt: 2, bumps: 1 }, models: [{ model: 'fixture' }] };
  const result = buildDesign(template, { terrainSeed: 77, wobble: 18, melt: 15, bumps: 4 }, 'mb-qa-4');
  assert.equal(result.name, 'qa-4');
  assert.equal(result.terrain.seed, 77);
  assert.equal(result.models[0].model, 'fixture');
  assert.equal(template.terrain.seed, 1);
  assert.throws(() => buildDesign(template, {}, 'real-map'), /Unsafe QA map name/);
});
