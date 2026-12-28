// peak-check.test.mjs (7 Dec 2026): snow mounds are domes, not pyramids.
import test from 'node:test';
import assert from 'node:assert/strict';
import { peaks } from './peak-check.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

for (const name of ['church-cottages-1', 'mb-round-snow-single-1-1', 'snow-lake-village-1', 'lab-redfarm-1']) {
  test(name + ': no pointed tips in the play area', () => assert.deepEqual(peaks(loadDesignFile(name)), []));
}
