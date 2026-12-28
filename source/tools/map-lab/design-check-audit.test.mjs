import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designCheckEvidence } from './design-check-audit.mjs';

const dir = new URL('../../updateforclaude/research/map-lessons/', import.meta.url);
const maps = JSON.parse(readFileSync(new URL('map-measures.json', dir), 'utf8'));
const props = readFileSync(new URL('dataset-props-measured.jsonl', dir), 'utf8').split('\n').filter(Boolean).map(JSON.parse);

test('design-check audit reports measured stock percentiles and current-map coverage', () => {
  const result = designCheckEvidence(maps, props);
  assert.deepEqual(result.mapCounts, { stock: 45, stockWithBaseDistance: 31, ours: 3 });
  assert.deepEqual(result.baseDistanceM, { p10: 167, median: 214, p90: 328, min: 105, max: 342, atMost150: 2 });
  assert.deepEqual(result.propCoverage.widthM, { stockPlacements: 721, stockMaps: 38, oursPlacements: 24, oursMaps: 3 });
  assert.deepEqual(result.propCoverage.viewM, { stockPlacements: 1934, stockMaps: 43, oursPlacements: 750, oursMaps: 3 });
});
