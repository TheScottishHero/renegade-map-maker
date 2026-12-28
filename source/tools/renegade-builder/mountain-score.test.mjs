import test from 'node:test';
import assert from 'node:assert/strict';
import { agreement, measure, repeats } from './mountain-score.mjs';
import { entranceTrialMeshes } from './entrance-trial.mjs';

test('agreement: a measure that rises with liking scores +1, the reverse -1, a flat one 0', () => {
  const order = [2, 4, 1, 3]; // best first
  assert.equal(agreement(order, [2, 4, 1, 3]), 1);
  assert.equal(agreement(order, [3, 1, 4, 2]), -1);
  assert.equal(agreement(order, [5, 5, 5, 5]), 0);
});

test('the four shapes really measure differently', () => {
  const m = measure(entranceTrialMeshes({ extent: { x: 164, y: 80 }, terrain: { cell: 4, tile: 8, layers: {} } }));
  assert.equal(m.length, 4);
  for (const name of ['skyline bend (deg)', 'ledges (share)']) {
    const v = m.map((s) => s[name]);
    assert.ok(v.every(Number.isFinite) && Math.max(...v) > 1.3 * Math.min(...v), `${name}: ${v}`);
  }
});

test('walls: the reworked ones never show one texture alone over a large area; the wall kept for comparison does', () => {
  const meshes = entranceTrialMeshes({ extent: { x: 164, y: 80 }, terrain: { cell: 4, tile: 8, layers: {} } }), found = repeats(meshes);
  assert.ok(meshes.some((m) => m.name.startsWith('PW_ENW')), 'no reworked wall');
  assert.deepEqual(found.filter((r) => r.kind === 'NW').map((r) => [r.texture, Math.round(r.x), Math.round(r.y)]), []);
  assert.ok(found.some((r) => r.kind.startsWith('RIM') && r.y < -60 && r.texture === 'l02_mnt02.tga'), 'the old wall should be flagged');
});
