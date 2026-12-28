// map-verify.test.mjs (7 Dec 2026): the view must mark each flagged object in its own colour and cover the design's extent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildView } from './map-verify.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

test('the view marks a flagged object and covers the design extent', () => {
  const d = loadDesignFile('mb-round-snow-single-1-1');
  const objs = [{ model: 'DSP_PEDISTAL', at: [271.97, 31.65, 4.08], offset: 1 }, { model: 'DSP_ROCK1', at: [0, 0, 0], offset: 2 }];
  const flags = [{ kind: 'floating', offset: 1 }];
  const v = buildView(d, objs, flags, 8);
  assert.ok(v.svg.includes('#e11d48'), 'floating object drawn red');
  assert.ok(v.svg.includes('#16a34a'), 'ok object drawn green');
  assert.equal(v.grid.cols, Math.ceil(2 * d.extent.x / 8));
  assert.ok(v.grid.max > v.grid.min);
});
