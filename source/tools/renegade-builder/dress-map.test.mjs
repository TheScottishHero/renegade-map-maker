// dress-map.test.mjs (13 Dec 2026): the dressing stage styles every hall, places mirrored library places on flat ground,
// and leaves the design passing the placement rules (flat bases, defences, legacy tunnels).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dressMap } from './dress-map.mjs';
import { checkPlacement } from './check-object-placement.mjs';

const base = JSON.parse(fs.readFileSync(new URL('./designs/mb-faultline-net-2.design.json', import.meta.url), 'utf8'));

test('every cave and tunnel hall gets a known style, neighbours differ', () => {
  const { design } = dressMap(base, { theme: 'desert', seed: 7, places: 0, vaults: false });
  const caves = design.terrain.network.tunnels.caves.halls.map((h) => h.dress);
  assert.ok(caves.every(Boolean));
  for (let i = 1; i < caves.length; i++) assert.notEqual(caves[i], caves[i - 1]);
  assert.ok(design.terrain.network.tunnels.halls.every((h) => h.dress));
});

test('places are mirrored exactly east of west and their sites are flat', () => {
  const { design, report } = dressMap(base, { theme: 'desert', seed: 7, places: 2, vaults: false });
  assert.ok(report.places.length >= 1, 'at least one place fits');
  const sites = design.terrain.flat.filter((f) => /^site-/.test(f.key));
  for (const w of sites.filter((f) => /-west$/.test(f.key))) {
    const e = sites.find((f) => f.key === w.key.replace(/-west$/, '-east'));
    assert.ok(e, 'east twin of ' + w.key);
    assert.deepEqual(e.min, [-w.max[0], w.min[1]]);
  }
  const bad = checkPlacement(design).filter((p) => ['base-not-flat', 'defences-face-off', 'legacy-tunnels'].includes(p.kind));
  assert.deepEqual(bad, []);
});
