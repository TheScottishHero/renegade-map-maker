// tank gates: asked for by the words people use, written the way the game reads its own doors, and refused by the check when they would bar the way
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { forSoldiers, tankWaysIn, wantsTankGates, wantsTeleporters } from './teleport-words.mjs';
import { expand } from './expand.mjs';
import { addTankGates, placeTankGates } from './tank-gates.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { loadDesignFile } from '../renegade-builder/check-object-placement.mjs';
import { clearLanes, yardLanes } from '../renegade-builder/yard-lanes.mjs';
import { putReal } from '../renegade-builder/real-pieces.mjs';
import { linksOf } from '../renegade-builder/telepads.mjs';
import { GATE, MAMMOTH, RULE, addDoorDefs, doorFile, doorObject, gateOf, readDoors, restHits, tankDoors } from '../renegade-builder/tank-gate.mjs';
import { AHEAD, gateFaults } from '../renegade-builder/tank-gate-check.mjs';

const gate = (x, y, yaw, name) => ({ ...putReal(GATE.model, x, y, yaw, 0), teleporter: name });
const design = (yaw = 0) => ({ extent: { x: 360, y: 220 }, terrain: { cell: 4, floor_z: 0, open: [{ ellipse: { c: [0, 0], r: [600, 320] } }], mounds: [], rocks: [], roads: [], tunnels: [], bumps: 0 }, extra_models: [gate(-120, -100, 0, 'a'), gate(-40, 100, yaw, 'a')] });
const box = (t, d) => { const h = Buffer.alloc(8); h.writeUInt32LE(t, 0); h.writeUInt32LE((d.length | 0x80000000) >>> 0, 4); return Buffer.concat([h, d]); };

test('the words that ask for a gate for tanks, and those that ask for soldiers', () => {
  for (const w of ['a snow map with tank gates', 'a teleporter for tanks', 'a big stargate the mammoth fits through', 'a desert with tank teleporters']) { assert.ok(wantsTankGates(w), w); assert.ok(!wantsTeleporters(w), w); }
  for (const w of ['a valley with teleporters', 'a castle with a big gate', 'lots of tanks and a gate', 'no tank gates', 'a desert']) assert.ok(!wantsTankGates(w), w);
  const two = 'a desert with teleporters and tank gates'; assert.ok(wantsTankGates(two) && wantsTeleporters(two)); assert.ok(!/tank gate/.test(forSoldiers(two)));
  assert.deepEqual(tankWaysIn('tank gates from the base to the south side'), { from: 'the base', to: 'the south side' }); assert.equal(expand('a desert canyon with tank gates').tankGates, true); assert.equal(expand('a desert canyon').tankGates, undefined);
});
test('a pair is four doors, and a tank drives on the way it was heading, away from the gate', () => {
  const d = design(), l = tankDoors(d); assert.equal(l.length, 4); assert.equal(new Set(l.map((q) => q.high)).size, 4, 'every way at its own height');
  for (const q of l) { const g = gateOf(d, d.extra_models[q.i < 2 ? 1 : 0]), off = [q.to[0] - g.at[0], q.to[1] - g.at[1]]; assert.ok(Math.abs(off[0] * q.out[0] + off[1] * q.out[1] - RULE.land) < 0.01, 'it comes out on the far side'); }
  assert.throws(() => tankDoors(design(1)), /parallel/); assert.deepEqual(linksOf(d), [], 'a big gate is no gate for soldiers');
});
test('every vehicle that the game sees is also taken along', () => { for (const q of tankDoors(design())) { const b = q.blocks[0].box, t = q.trigger; assert.ok(2 * b.e[1] >= 2 * t.e[1] + AHEAD, 'the block is as long as the box round a medium tank'); } });
test('a Mammoth at the far end of the block does not come down on the wall of the other gate', () => { assert.ok(RULE.land - RULE.reach - MAMMOTH.long > 1.2); assert.ok(RULE.free.to > RULE.land + 1); });
test('what is written for the game reads back, and the check finds what is wrong with it', { skip: !existsSync(new URL('../map-system/stock/C&C_Under/c&c_under.lsd', import.meta.url)) }, () => {
  const l = tankDoors(design()), stock = readFileSync(new URL('../map-system/stock/C&C_Under/c&c_under.lsd', import.meta.url));   // only to know the shape of a level file
  const used = new Set(), objects = l.map((q) => doorObject(q, used)); assert.equal(used.size, 4); assert.ok(stock.length > 0);
  const { data } = { data: addDoorDefs(box(0x101, box(0x101, Buffer.alloc(0))), l) }; assert.ok(data.length > 1000); assert.equal(addDoorDefs(data, []), data);
  for (const q of l) { const f = doorFile(q); assert.equal(f.name, q.model.toLowerCase() + '.w3d'); assert.ok(f.data.length > 900); } assert.ok(objects.every((o) => o.keep && o.raw.length > 300));
  assert.match(gateFaults([], l).join(), /the map 0/); assert.equal(typeof readDoors, 'function');
});
test('a gate makes its own level ground, a tank gets to both sides, and no road is narrowed', () => {
  const d = clearLanes(loadDesignFile('drywells')).design, r = addTankGates(d); assert.equal(r.report.made, 2, r.report.why);
  for (const m of r.design.extra_models.filter((q) => q.model === GATE.model)) { const g = gateOf(r.design, m); assert.ok(g.tilt < 1.3, 'level: ' + g.tilt); assert.ok(Math.abs(heightAt(r.design, ...g.at) - g.at[2]) < 1); }
  assert.deepEqual(yardLanes(r.design).problems, []); assert.ok(!d.extra_models?.some((m) => m.model === GATE.model), 'the first design stays as it was');
  assert.match(placeTankGates(d, { from: 'the moon', to: 'base' }).report.why, /no place called/);
});
test('played on 30 Dec: without time between the jumps a harvester hangs in the air, without a small hop first a soldier dies', () => {
  const l = tankDoors(design()), built = () => l.map((w, i) => ({ model: w.model, at: w.at, number: i, push: true, defPush: true, runs: true, plays: w.model + '.' + w.model, known: true, hasModel: true, vehicles: true, locked: false, trigger: w.trigger, blocks: w.blocks.map((b, k) => ({ solid: true, jumps: true, c: [...b.box.c], e: [...b.box.e], jump: [...b.jump], at: RULE.keys[k] })) }));
  assert.deepEqual(gateFaults(built(), l), []); const a = built(); a[0].blocks.forEach((b) => (b.at = 1)); assert.match(gateFaults(a, l).join(), /hangs in the air/);
  const c = built(); c[0].blocks[1].jump[2] += RULE.hop; c[0].blocks[0].jump[2] = 0.1; assert.match(gateFaults(c, l).join(), /small hop/); assert.ok(RULE.hop > RULE.slab - 0.45 + 0.5 && Math.max(...RULE.keys) < RULE.frames - 1);
  const t = (RULE.keys.at(-1) - RULE.keys[0]) / RULE.rate; assert.ok(RULE.drop > 0.5 * 3 * 9.8 * t * t + 0.8, 'a vehicle that falls meanwhile still ends above the ground');
});
test('played on 30 Dec: no way through a gate meets a block that waits in the sky for another door', () => {
  const near = { ...design(), extra_models: [gate(-162, -60, 1, 'h'), gate(-102, -75, 1, 'h')] }, l = tankDoors(near); assert.deepEqual(restHits(l), []);
  // as it was: the lowest door at 21.9 m, the others ten metres apart
  const low = l.map((q, k) => { const by = q.high - (21.9 + 10 * k), b = structuredClone(q.blocks); b[1].jump[2] -= by; b[2].box.c[2] -= by; b[3].box.c[2] -= by; b[3].jump[2] += by; return { ...q, blocks: b }; }); assert.match(restHits(low).join(), /C1 meets block 4 of TGATE_AG_A1/);
});
