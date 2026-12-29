// the working silo: what is written into the level, the definitions and the light model
import test from 'node:test'; import assert from 'node:assert/strict';
import { takeSilos, addSiloRecords, siloDefs, addSiloDefs, lightObjects, lightFile, lightModel, siloTeam, TEAMS, HEALTH, tubeRoute, tubeMeshes } from './silos.mjs';
import { loadMissionModels } from './mission-models.mjs'; import { putReal } from './real-pieces.mjs'; import { listMeshes } from './w3d-move.mjs';
import { objectList, micros, nodeOf } from './extra-defences.mjs'; import { readMix } from './mix-lib.mjs'; import { KIT_ROOT } from './kit-root.mjs'; import { collisions } from './id-collision-check.mjs';
const flat = { height: () => 0 }, GD = KIT_ROOT + '/tools/game-data';
const two = () => { const m = loadMissionModels([putReal('rl-tibsilo', -200, 10, 1), putReal('rl-tibsilonod', 200, 10, 3)], GD), parts = []; return { m, parts, silos: takeSilos(m, flat, parts) }; };
test('the walls carry the name the building looks for and leave the scenery', () => {
  const { m, parts, silos } = two(); assert.deepEqual(silos.map((s) => s.team), ['GDI', 'Nod']); assert.equal(m.placements.length + m.files.length, 0); assert.equal(new Set(silos.map((s) => s.node)).size, 2);
  const names = parts.flatMap((p) => listMeshes(p)).map((q) => q.name); assert.equal(new Set(names).size, names.length); assert.ok(names.every((n) => /^M[GN]SIL\^\d{3}$/.test(n)));
  for (const s of silos) assert.ok(s.box.max[0] - s.box.min[0] > 12 && Math.abs((s.box.min[0] + s.box.max[0]) / 2) > 190);
  assert.equal(siloTeam('rl-silo'), null); assert.equal(siloTeam('rs-tibsilonod'), 'Nod');
});
test('each silo gets its own record beside the refinery, which stays as it is', async () => {
  const src = readMix(KIT_ROOT + '/LevelEdit/Renegade/Data/C&C_Peniswar.mix').entries.find((e) => /\.ldd$/i.test(e.name)).data, { silos } = two(), out = addSiloRecords(src, src, silos), a = objectList(src).records, b = objectList(out).records;
  assert.equal(b.length, a.length + 2); a.forEach((r, i) => assert.ok(src.subarray(r.p, r.de).equals(out.subarray(b[i].p, b[i].de))));
  const val = (r, c, id) => { const m = micros(out, r).find((q) => q.chunk === c && q.id === id); return out.subarray(m.off, m.off + m.len); }, own = b.slice(-2);
  own.forEach((r, i) => { const s = silos[i]; assert.equal(nodeOf(out, r), s.node); assert.equal(val(r, 0x364ca02f, 2).readUInt32LE(0), TEAMS[s.team].def); assert.equal(val(r, 0x3689a7ac, 3).readFloatLE(0), HEALTH); assert.equal(HEALTH, 500); assert.equal(val(r, 0x3689a7ac, 5).readUInt32LE(0), 30); assert.ok(Math.abs(val(r, 0xc56bd31, 1).readFloatLE(0) - s.at[0]) < 0.001); assert.equal(val(r, 0xc56bd8e, 1).readUInt32LE(0), s.team === 'GDI' ? 1 : 0); });
  const same = (data) => JSON.stringify(collisions([{ name: 'a.ldd', data }])); assert.equal(same(out), same(src), 'a silo carries a number of the refinery it was copied from');
  const { smallBase } = await import('./defence-check.mjs'), { buildingRecords, removeBuildings } = await import('./small-base.mjs'), four = buildingRecords(src).found.map((r) => r.node).slice(0, buildingRecords(src).found.length - 6), low = removeBuildings(src, four).data;
  assert.ok(smallBase(low)); assert.ok(smallBase(addSiloRecords(low, src, silos)), 'a small base with silos is still a small base'); assert.ok(!smallBase(out));
  assert.throws(() => addSiloRecords(out, src, silos), /taken/); assert.equal(addSiloRecords(src, src, []), src);
});
test('the game is told: a building of type 12 without harvester, its name and its voice lines', () => {
  const d = Buffer.concat(siloDefs(['GDI', 'Nod'])); for (const s of ['mp_GDI_Silo', 'mp_Nod_Silo', 'MGSIL', 'MNSIL', 'mgsil_ag_1.w3d', 'mnsil_ag_1.w3d']) assert.ok(d.includes(s + '\0', 0, 'latin1'), s);
  assert.ok(!d.includes('REF', 0, 'latin1') && !d.includes('Refinery', 0, 'latin1')); const type = Buffer.from([3, 4, 12, 0, 0, 0]), none = Buffer.from([3, 4, 0, 0, 0, 0]); assert.ok(d.includes(type) && d.includes(none));
  const ddb = readMix(KIT_ROOT + '/LevelEdit/Renegade/Data/C&C_Peniswar.mix').entries.find((e) => /\.ddb$/i.test(e.name)).data, out = addSiloDefs(ddb, ['GDI', 'Nod']); assert.equal(out.length, ddb.length + d.length);
  let end = 0; for (let p = 0; p < out.length; p = end) end = p + 8 + (out.readUInt32LE(p + 4) & 0x7fffffff); assert.equal(end, out.length);
});
test('the lights: ten frames, both teams alike, and a record that names them three times', () => {
  const [g, n] = ['GDI', 'Nod'].map(lightFile); assert.equal(g.name, 'mgsil_ag_1.w3d'); assert.deepEqual(listMeshes(g.data).map((m) => [m.min, m.max]), listMeshes(n.data).map((m) => [m.min, m.max])); for (const e of ['E_FLAME01', 'E_SMK_BLACK1', 'E_19_NEWEXP3', 'E_19_NEWSMK2', 'MGSIL^DARK']) assert.ok(g.data.includes(e, 0, 'latin1'), e);
  const { silos } = two(), used = new Set([9301]), o = lightObjects(silos, used); assert.deepEqual(o.map((q) => q.name), [lightModel('GDI'), lightModel('Nod')]); for (const q of o) { assert.equal(q.raw.toString('latin1').split(q.name).length, 4); assert.ok(!q.raw.includes('REF_AG', 0, 'latin1')); }
});
test('tubes run to the refinery only when it stands beside the silo, high enough to drive under, and end in its wall', () => {
  const wall = (x) => [[[x, 20, 14], [x, 20, 0], [x, -20, 0]], [[x, -20, 14], [x, 20, 14], [x, -20, 0]]], r = tubeRoute([0, 0, 4], 0, wall(12)); assert.ok(r && Math.abs(r.far - 12.3) < 0.01 && r.z - 0.42 >= 6); assert.equal(tubeRoute([0, 0, 4], 0, wall(30)), null);
  assert.equal(tubeRoute([0, 0, 4], 0, wall(12).map((t) => t.map(([x, y, z]) => [x, y, z * 0.3]))), null, 'a wall too low takes no tube'); assert.ok(listMeshes(tubeMeshes([0, 0, 4], r, 'rl-silotube9')).length >= 1);
});
test('shots, C4 and beacons reach it: every wall is solid to bodies, bullets and the camera', () => { const { parts } = two(); for (const p of parts) for (let q = 8; q < p.length; q += 8 + (p.readUInt32LE(q + 4) & 0x7fffffff)) if (p.readUInt32LE(q) === 0x1f) assert.equal(p.readUInt32LE(q + 12) & 0xb0, 0xb0); });
