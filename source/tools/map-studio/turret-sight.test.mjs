import test from 'node:test'; import assert from 'node:assert/strict';
import { clearSight, gunsInside, sightOf, watches, RULE } from './turret-sight.mjs'; import { ground } from './teleporters.mjs'; import { loadDesignFile } from '../renegade-builder/check-object-placement.mjs';
// guns behind the ridge, where nobody ever drives past (played on 30 Dec: "turrets behind a hill so can't fire right")
test('30 Dec: a gun in the pocket behind the ridge is moved to where it sees a way into its base', () => {
  const d = structuredClone(loadDesignFile('drywells')); d.turrets = [[-120, -12], [-166, -78]]; assert.deepEqual(watches(d, d.turrets[0]), []);
  const r = clearSight(d), s = sightOf(r.design); assert.equal(r.report.moved[0].from[0], -120); assert.ok(r.report.moved[0].to); assert.equal(s.length, 2); for (const t of s) assert.ok(t.watches.length && t.sees >= RULE.least, JSON.stringify(t));
  const [a, b] = r.design.turrets; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= RULE.apart); assert.deepEqual(d.turrets[0], [-120, -12], 'the design given is not changed');
});

test('30 Dec, "a tower inside a tower": a gun inside a guard tower is found on both halves, and the ground knows where the guns are', () => {
  const d = structuredClone(loadDesignFile('drywells')); assert.deepEqual(gunsInside(d), []); const [x, y] = d.turrets[0]; assert.ok(ground(d).things.some((b) => b[0] < x && b[1] > x && b[2] < y && b[3] > y), 'the gun is a thing on the ground');
  d.extra_models.push({ from: 'M06', model: 'gdi-tower', at: [-x - 3, y + 2], yaw: 0 }); assert.match(gunsInside(d).join(), /stands inside a gdi-tower/);
});
