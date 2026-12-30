// a silo, a pad, towers and a yard put into maps of the game: both teams get the same, nothing old changes, and what does not fit is refused with a reason
import test from 'node:test'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url'; import { addBase, addChecks, plan, YARDS } from './add-base.mjs'; import { distances, readBase } from './base-spots.mjs'; import { YARD_NAMES } from '../map-studio/add-words.mjs'; import { unpacked } from './widen-base.mjs';
const map = (n) => unpacked(fileURLToPath(new URL('../game-data/mixes/C&C_' + n + '__Data', import.meta.url)));
test('Hourglass with a silo between Power Plant and Refinery, a pad, towers and a fuel depot: every check of the finished file passes', () => {
  const before = map('Hourglass'), r = addBase(before, 'C&C_Addtest', [{ kind: 'silo', wish: { between: ['power plant', 'refinery'] } }, { kind: 'pad' }, { kind: 'tower', count: 2 }, { kind: 'yard', yard: 'fuel depot' }]); assert.deepEqual(addChecks(before, r.files, r.log, r.places), []);
  for (const t of ['GDI', 'Nod']) { const l = r.places.filter((p) => p.team === t); assert.deepEqual(l.map((p) => p.kind), ['silo', 'pad', 'tower', 'tower', 'yard']); assert.ok(l[0].from['power plant'] < 20 && l[0].from.refinery < 20, t); assert.ok(Math.hypot(l[2].at[0] - l[3].at[0], l[2].at[1] - l[3].at[1]) >= 24, 'towers apart'); }
  // the check sees a map that lost something
  assert.ok(addChecks(before, r.files.filter((f) => !/pwbase\.w3d$/i.test(f.name)), r.log, r.places).length);
});
test('a click in one base gives the other team its own place, as far from its buildings', () => {
  const m = readBase(map('Hourglass')), l = plan(m, [{ kind: 'tower', wish: { at: [-7, -193] } }]), g = l.find((p) => p.team === 'GDI'); assert.equal(l.length, 2); assert.ok(Math.hypot(g.at[0] + 7, g.at[1] + 193) < 8); assert.ok(Object.keys(distances(m, 'Nod', l.find((p) => p.team === 'Nod').at)).length > 3);
});
test('no room, no refinery, far away, or there already: both teams or nobody, and the reason in plain words', () => {
  assert.throws(() => plan(readBase(map('Glacier_Flying')), [{ kind: 'pad' }]), /already/); assert.throws(() => plan(readBase(map('Hourglass')), [{ kind: 'silo', wish: { at: [0, 0] } }]), /belongs in a base/); assert.throws(() => plan(readBase(map('Mesa')), [{ kind: 'pad' }]), /no room.*Both teams/); assert.ok(Object.keys(YARDS).length > 50); assert.deepEqual(YARD_NAMES, Object.keys(YARDS), 'the words know every yard');
});
