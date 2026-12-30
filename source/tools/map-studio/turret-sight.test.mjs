import test from 'node:test'; import assert from 'node:assert/strict';
import { clearSight, sightOf, watches, RULE } from './turret-sight.mjs'; import { loadDesignFile } from '../renegade-builder/check-object-placement.mjs';
// guns behind the ridge, where nobody ever drives past (played on 30 Dec: "turrets behind a hill so can't fire right")
test('30 Dec: a gun in the pocket behind the ridge is moved to where it sees a way into its base', () => {
  const d = structuredClone(loadDesignFile('drywells')); d.turrets = [[-120, -12], [-166, -78]]; assert.deepEqual(watches(d, d.turrets[0]), []);
  const r = clearSight(d), s = sightOf(r.design); assert.equal(r.report.moved[0].from[0], -120); assert.ok(r.report.moved[0].to); assert.equal(s.length, 2); for (const t of s) assert.ok(t.watches.length && t.sees >= RULE.least, JSON.stringify(t));
  const [a, b] = r.design.turrets; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= RULE.apart); assert.deepEqual(d.turrets[0], [-120, -12], 'the design given is not changed');
});
