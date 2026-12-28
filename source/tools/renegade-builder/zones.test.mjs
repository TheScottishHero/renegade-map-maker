// zones.test.mjs: whatever the AI asks for either fits properly or is refused with the reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { layout, score, zonePreset, boxOf, THINGS, EDGES } from './zones.mjs';

const sawmill = { title: 'sawmill', edge: 'wood', back: ['barn'], left: ['logs', 'logs'], right: ['pallets', 'crates'], entrance: ['barrier'], corners: [] };

test('a sensible place is saved, with everything clear of the way in and the middle', () => {
  const p = zonePreset('x', sawmill, []);
  assert.ok(p.score >= 7);
  for (const q of p.props) assert.ok(Math.hypot(...q.offset) > 4 && !(Math.abs(q.offset[0]) < 3 && q.offset[1] < -7), q.model + ' ' + q.offset);
});

test('thin places are sent back with the reason', () => {
  assert.throws(() => zonePreset('x', { edge: 'none', back: ['crates'] }, []), /not saved.*looks empty/);
  assert.throws(() => zonePreset('x', { ...sawmill, title: 'lumber camp' }, [{ id: 'a', title: 'sawmill', spec: sawmill }]), /too like sawmill/);
  assert.equal(score(sawmill).advice.length, 0);
});

test('unknown things, too much in one place and towers out of corners are refused', () => {
  assert.throws(() => layout({ edge: 'wood', back: ['castle'] }), /no "castle"/);
  assert.throws(() => layout({ title: 'mine', edge: 'wood', back: ['pit', 'shack', 'barn'] }), /"pit"[^.]*"shack"[^.]*barn does not belong.*Use ONLY/);
  assert.throws(() => layout({ edge: 'wood', title: 'village', back: ['house', 'house', 'house'] }), /too full/);
  assert.throws(() => layout({ title: 'outpost', edge: 'walls', left: ['tower'] }), /corners only/);
  assert.throws(() => layout({ edge: 'moat' }), /edge must be/);
});

test('near enough words are understood and a hospital gets no cells', () => {
  assert.ok(layout({ title: 'sawmill', edge: 'wood', back: ['woodpile'], left: ['barrel'] }).props.length);
  assert.throws(() => layout({ title: 'field hospital camp', edge: 'low', left: ['cells'] }), /does not belong/);
});

test('gaps along the back and sides are filled, and a place keeps to its own things', () => {
  const p = layout({ title: 'depot', edge: 'walls', back: ['container'], left: ['drums'], right: ['crates'] });
  assert.ok(p.props.length >= 40, 'only ' + p.props.length);
  assert.ok(p.props.some((q) => q.offset[1] > 13) && p.props.some((q) => q.offset[0] < -13) && p.props.some((q) => q.offset[0] > 13));
  assert.ok(!p.props.some((q) => /hay|tib/.test(q.model)));
});

test('guard towers stay in military places', () => {
  assert.ok(zonePreset('x', { title: 'village market', edge: 'wood', back: ['house'], left: ['hay'], right: ['crates', 'table'], corners: ['tower'] }, []).left_out.includes('tower does not belong in a village market'));
});

test('the things it kept asking for are there, in the places they belong', () => {
  const p = zonePreset('x', { title: 'field hospital camp', edge: 'low', back: ['medical tent', 'generator'], left: ['first aid station'], right: ['drums'], entrance: [] }, []);
  assert.deepEqual(p.left_out.filter((n) => /there is no/.test(n)), []);
  const tents = p.parts.filter((q) => q.model === 'cut-2eb44e5b');
  assert.equal(tents.length, 2);
  // beds stand inside their tent
  for (const t of tents) assert.ok(p.props.some((q) => /bunkbeds/.test(q.model) && Math.hypot(q.offset[0] - t.offset[0], q.offset[1] - t.offset[1]) < 3.5));
  assert.ok(layout({ title: 'bombed street', edge: 'none', back: ['collapsed building'], left: ['debris'], right: ['bricks'], entrance: ['security gate'] }).props.some((q) => /rubble/.test(q.model)));
  assert.throws(() => layout({ title: 'village market', edge: 'wood', back: ['rubble'] }), /does not belong/);
});

test('nothing in a tent pokes through its roof', () => {
  // M08 tent: eaves 1.9 m at 3.89 m out, ridge 3.66 m in the middle
  for (const name of ['tent', 'barracks tent', 'medical tent']) for (const q of THINGS[name].props) {
    const top = Math.max(...drawnMeshes(fs.readFileSync(new URL('../game-data/Archive/always/' + q.model + '.w3d', import.meta.url))).map((m) => m.max[2] - m.min[2]));
    const out = Math.max(...boxOf({ props: [q] })[0].map(Math.abs));
    assert.ok(top < 1.8 + 1.76 * (1 - out / 3.89), name + ' ' + q.model + ' at ' + q.offset);
  }
});

test('every thing and every edge can be built', () => {
  for (const [name, g] of Object.entries(THINGS)) {
    const zone = g.corner ? 'corners' : 'back';
    assert.ok(layout({ title: 'lumber farm tiberium prison military camp hospital bombed mine village depot motor road', edge: 'none', [zone]: [name] }), name);
    assert.ok(boxOf(g)[0][1] > boxOf(g)[0][0], name);
  }
  for (const edge of Object.keys(EDGES)) assert.ok(layout({ edge, back: ['crates'] }), edge);
  assert.throws(() => layout({ title: 'field hospital', edge: 'wood', right: ['hay'] }), /does not belong/);
});

test('what can be put right is put right and said, not refused again and again', () => {
  const p = zonePreset('x', { title: 'military field hospital', edge: 'concrete', back: ['helipad', 'crates', 'tower'], left: ['table', 'M01:mine001'], right: ['drums'], entrance: ['house'], corners: ['barrier'] }, []);
  assert.deepEqual(p.spec.corners, ['tower']);
  assert.ok(p.spec.back.includes('house') && !p.spec.entrance.length && p.spec.edge === 'walls');
  assert.ok(p.left_out.includes('there is no "helipad"'));
  assert.ok(zonePreset('x', { title: 'depot', edge: 'wood', back: ['container', 'container', 'container', 'drums'], left: ['crates'], right: ['pallets'] }, []).left_out.some((n) => /no room/.test(n)));
});

test('dashes, capitals and "small" or "wooden" in front do not lose a thing', () => {
  const p = zonePreset('x', { title: 'field hospital camp', edge: 'low', back: ['medical-tent', 'Small-Shed'], left: ['supply-crate', 'wooden_crate'], right: ['drums'] }, []);
  assert.deepEqual(p.left_out.filter((n) => /there is no/.test(n)), []);
});

test('a place gets what makes it that place, one water tower, and roadblocks only at the way in', () => {
  const mine = zonePreset('x', { title: 'mine yard', edge: 'wood', back: ['pallets', 'crates', 'drums'], left: ['crates'], right: ['drums'] }, []);
  assert.ok(mine.props.some((q) => /rock/.test(q.model)) && mine.left_out.some((n) => /added rocks/.test(n)));
  assert.ok(zonePreset('x', { title: 'bombed street corner', edge: 'low', back: ['crates', 'drums', 'pallets'], left: ['drums'], right: ['crates'] }, []).spec.left.concat(zonePreset('x', { title: 'bombed street corner', edge: 'low', back: ['crates', 'drums', 'pallets'], left: ['drums'], right: ['crates'] }, []).spec.right).includes('rubble'));
  const depot = zonePreset('x', { title: 'army depot', edge: 'walls', back: ['container', 'ammo'], left: ['roadblock', 'water tower'], right: ['water tower', 'drums'], entrance: ['generator', 'roadblock'] }, []);
  assert.equal(['back', 'left', 'right'].flatMap((z) => depot.spec[z]).filter((n) => n === 'water tower').length, 1);
  assert.ok(![...depot.spec.back, ...depot.spec.left, ...depot.spec.right].includes('roadblock') && depot.spec.entrance.includes('roadblock'));
});

test('nothing is stacked up in the air: the map checks call it floating', () => {
  for (const [name, g] of Object.entries(THINGS)) for (const q of g.props ?? []) assert.ok(!q.up, name + ' ' + q.model);
});
