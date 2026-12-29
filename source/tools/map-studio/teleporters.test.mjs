// teleporters: asked for by the words people use, written the way the game reads its own ladders, and refused by the check when they would trap somebody
import test from 'node:test';
import assert from 'node:assert/strict';
import { wantsTeleporters, waysIn } from './teleport-words.mjs';
import { loadDesignFile } from '../renegade-builder/check-object-placement.mjs';
import { clearLanes, yardLanes } from '../renegade-builder/yard-lanes.mjs';
import { baseSense } from './realism.mjs';
import { PLACES, placeOf, placesOf, placeTeleporter } from './teleporters.mjs';
import { expand } from './expand.mjs';
import { putReal } from '../renegade-builder/real-pieces.mjs';
import { KIND, PAD, linksOf, readTelepads, addTelepadDefs, addTelepadRecords } from '../renegade-builder/telepads.mjs';
import { teleportFaults } from '../renegade-builder/teleport-check.mjs';

const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, box = (t, d) => Buffer.concat([u32(t, (d.length | 0x80000000) >>> 0), d]);
const emptyLevel = () => [0x36a82ea5, 0x36a82ea6, 0x40000, 0x3c51c461].reduce((d, t) => box(t, d), Buffer.alloc(0)), emptyDefs = () => box(0x101, box(0x101, Buffer.alloc(0)));
const pad = (x, y, yaw, name) => ({ ...putReal(PAD.model, x, y, yaw, 0), teleporter: name });
const design = () => ({ extent: { x: 360, y: 220 }, terrain: { cell: 4, floor_z: 0, open: [{ ellipse: { c: [0, 0], r: [600, 320] } }], mounds: [], rocks: [], roads: [], tunnels: [] }, extra_models: [pad(-120, -140, 1, 'west'), pad(-30, 150, 2, 'west'), pad(120, -140, 3, 'east'), pad(30, 150, 2, 'east')] });
const inMap = () => { const links = linksOf(design()); return readTelepads(addTelepadRecords(emptyLevel(), links), addTelepadDefs(emptyDefs(), links)); };

test('the words that ask for teleporters, and those that do not', () => {
  for (const w of ['a snow map with teleporters', 'two portals in a desert', 'a stargate', 'teleport pads on each side']) assert.ok(wantsTeleporters(w), w);
  for (const w of ['a desert canyon', 'no teleporters', 'a valley without any teleporters', 'a portal yard']) assert.ok(!wantsTeleporters(w), w);
  assert.equal(expand('a desert canyon with teleporters').teleporters, true); assert.equal(expand('a desert canyon').teleporters, undefined);
});
test('what is written for the game reads back as two pads that send to each other', () => {
  const l = inMap(); assert.equal(l.length, 2); assert.deepEqual(l.map((q) => q.name), ['Teleporter west', 'Teleporter east']); assert.deepEqual(l.map((q) => q.ladder), [-1, -1]);
  for (const q of l) { assert.equal(q.moves.length, 6); const on = q.moves.filter((m) => m.kind === KIND.ON); assert.equal(on.length, 2); assert.ok(Math.hypot(on[0].to[0] - on[1].zone.c[0], on[0].to[1] - on[1].zone.c[1]) < 0.01); assert.ok(Math.hypot(on[1].to[0] - on[0].zone.c[0], on[1].to[1] - on[0].zone.c[1]) < 0.01); }
  assert.deepEqual(teleportFaults(l, linksOf(design())), []);
});
test('who arrives is let go in front of the pad, never on it: E counts as long as it is held', () => {
  for (const l of linksOf(design())) for (const p of l.pads) { const out = Math.hypot(p.land[0] - p.at[0], p.land[1] - p.at[1]); assert.ok(out > PAD.half + 1 && out < 5); }
  const l = inMap(); for (const m of l[0].moves) if (m.kind !== KIND.ON) m.to = [...m.zone.c]; assert.ok(teleportFaults(l, linksOf(design())).some((s) => /back and forth/.test(s)));
});
test('the check refuses a pad that would trap somebody', () => {
  const want = linksOf(design()), say = (change) => { const l = inMap(); change(l); return teleportFaults(l, want).join('; '); };
  assert.match(say((l) => { l[0].moves = l[0].moves.filter((m) => m.kind === KIND.ON); }), /nobody lets go/); assert.match(say((l) => { l[0].ladder = 0; }), /only one player/); assert.match(say((l) => { l.pop(); }), /the map 1/);
  assert.match(say((l) => { l[1].moves[0].to = [0, 0, 0]; }), /does not send to the other pad/);
  const wall = { column: () => [0, 1.2], reach: () => true }, hole = { column: () => [], reach: () => true }, island = { column: () => [0, PAD.top], reach: () => false };
  assert.match(teleportFaults(inMap(), want, wall).join(), /something stands/); assert.match(teleportFaults(inMap(), want, hole).join(), /no floor/); assert.match(teleportFaults(inMap(), want, island).join(), /nobody can walk/);
});
test('a map without teleporters is left exactly as it was', () => { const l = emptyLevel(), d = emptyDefs(); assert.equal(addTelepadRecords(l, linksOf({})), l); assert.equal(addTelepadDefs(d, []), d); });
test('29 Dec, "appear on the map where we specify": the two ends are read from the sentence', () => {
  for (const [w, from, to] of [['a snow map with teleporters from the base to the castle', 'the base', 'the castle'], ['a stargate between the front gate and the middle, at night', 'the front gate', 'the middle'], ['put a teleporter from -200,20 to 40,-120 in this map', '-200,20', '40,-120'], ['teleporters from the base to the castle and lots of cover', 'the base', 'the castle']]) assert.deepEqual(waysIn(w), { from, to }, w);
  for (const w of ['a desert with teleporters', 'a road from the base to the castle']) assert.equal(waysIn(w), null, w);
  assert.deepEqual(expand('a desert with portals from the base to the middle').teleporters, { from: 'the base', to: 'the middle' });
});
test('a place is a word, two numbers or a landmark of this map; anything else is refused by name', () => {
  const d = { ...design(), landmarks: [{ kind: 'castle', box: [-90, -50, 20, 60] }] };
  assert.deepEqual(placeOf(d, 'the front gate').at, PLACES['front gate']); assert.equal(placeOf(d, 'our own base').name, 'base'); assert.equal(placeOf(d, "the enemy's base").name, 'enemy base'); assert.deepEqual(placeOf(d, '-200, 20').at, [-200, 20]); assert.deepEqual(placeOf(d, 'the castle').at, [-70, 40]);
  assert.equal(placeOf(d, 'the moon'), null); assert.ok(placesOf(d).includes('castle'));
});
test('a gate put where somebody wants it works both ways and leaves the first design alone; an impossible one says why', () => {
  const d = { ...design(), extra_models: [] }; d.terrain.network = { outline: null }; assert.match(placeTeleporter(d, { from: 'base', to: 'middle' }).report.why, /streets/);
});
test('29 Dec: a gate inside a base never narrows a harvester road, blocks a door or counts as loose stuff', () => {
  const d = clearLanes(loadDesignFile('drywells')).design, before = baseSense(d).length, r = placeTeleporter(d, { from: 'base', to: 'enemy base' }); assert.equal(r.report.made, 2, r.report.why);
  assert.deepEqual(yardLanes(r.design).problems, []); assert.equal(baseSense(r.design).length, before); assert.equal(d.extra_models?.some((m) => m.teleporter) ?? false, false, 'the first design stays as it was');
});
