// roof-cover.test.mjs (7 Dec 2026): the hill over a covered tunnel ramp must reach the tunnel roof, or the sides stand open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openSides } from './roof-cover.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { layout, networkHeight } from './network-map.mjs';

for (const name of ['church-cottages-1', 'mb-round-snow-single-1-1']) {
  test(name + ': no covered ramp has an open side', () => assert.deepEqual(openSides(loadDesignFile(name)), []));
}

test('the hill over a ramp can still be walked up from either side (no slope over 35 degrees)', () => {
  const d = loadDesignFile('church-cottages-1'), r = layout(d).ramps.find((q) => q.cover);
  let worst = 0;
  for (let x = r.min[0] + 2; x < r.max[0]; x += 2) for (const [edge, out] of [[r.min[1], -1], [r.max[1], 1]]) {
    for (let k = 0.1; k < 20; k += 1) worst = Math.max(worst, Math.abs(networkHeight(d, x, edge + out * (k + 1)) - networkHeight(d, x, edge + out * k)));
  }
  assert.ok(Math.atan(worst) * 180 / Math.PI <= 35, 'steepest ' + (Math.atan(worst) * 180 / Math.PI).toFixed(1));
});
