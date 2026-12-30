// the harvester's own gate: asked for by the words people use, kept when a small AI shortens the wish, and refused by the check when a harvester could not get through
import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from './expand.mjs';
import { harvesterWaysIn, tankWaysIn, wantsHarvesterGates, wantsTankGates, wantsTeleporters, waysIn, forSoldiers } from './teleport-words.mjs';
import { placeHarvesterGates } from './harvester-gates.mjs';
import { RULE, drivenLines, hasHarvesterGates, pathData, roadsFor } from '../renegade-builder/harvester-gate.mjs';

test('the words that ask for a harvester gate, and those that do not', () => {
  for (const w of ['a snow map with a harvester gate', 'teleporters for the harvesters', 'a gate for harvesters', 'a desert with harvester gates to the north']) { assert.ok(wantsHarvesterGates(w), w); assert.ok(!wantsTankGates(w) && !wantsTeleporters(w), w); }
  for (const w of ['no harvester gates', 'lots of harvesters and a gate', 'a valley with teleporters', 'a desert with tank gates']) assert.ok(!wantsHarvesterGates(w), w);
  assert.deepEqual(harvesterWaysIn('a harvester gate with the field near the bridge'), { to: 'the bridge' }); assert.deepEqual(harvesterWaysIn('a desert with harvester teleporters from the base to the south side'), { from: 'the base', to: 'the south side' });
});
test('three kinds in one wish keep their own places', () => {
  const w = 'A valley. Teleporters from the base to the middle. Tank gates from the front gate to the south side. Harvester gates to the north side';
  assert.deepEqual(waysIn(forSoldiers(w)), { from: 'the base', to: 'the middle' }); assert.deepEqual(tankWaysIn(w), { from: 'the front gate', to: 'the south side' }); assert.deepEqual(harvesterWaysIn(w), { to: 'the north side' });
  const b = expand('a green valley with gates', { gates: w }); assert.deepEqual(b.harvesterGates, { to: 'the north side' }); assert.deepEqual(b.teleporters, { from: 'the base', to: 'the middle' });
  assert.equal(expand('a valley with teleporters', { gates: 'a valley' }).teleporters, undefined, 'the AI adds no gates the person did not ask for');
});
test('a map without such a gate gets no path data, and one without room says why', () => {
  const d = { extent: { x: 360, y: 220 }, terrain: { flat: [] }, extra_models: [] }; assert.ok(!hasHarvesterGates(d)); assert.equal(pathData(d, () => 0), null);
  const r = placeHarvesterGates(d); assert.equal(r.report.made, 0); assert.match(r.report.why, /streets/); assert.equal(RULE.guns, 2); assert.equal(typeof drivenLines, 'function'); assert.equal(typeof roadsFor, 'function');
});
// 30 Dec, in the game: the harvester stood beside the ring. The paper check of that day let it turn on the spot, a real one is a truck with a turning circle of about 12 m
test('a truck gets into the gate straight from the dock, from the factory and from anywhere in the field', async () => {
  const { drive } = await import('../renegade-builder/harvester-gate-check.mjs'), { TRUCKS, OFF, TILT, homeRound, wayIn } = await import('../renegade-builder/harvester-gate.mjs');
  const S = { GDI: { dock: [-256.6, -6.4], leave: [-239, -6.2], pad: [-251, -66], off: [-226, -64.9] }, Nod: { dock: [256.6, -1.6], leave: [239, -2], pad: [250.6, -52], off: [232, -47.5] } };
  assert.ok(wayIn('GDI', S.GDI, [-162, -60]).worst < 1); assert.ok(wayIn('Nod', S.Nod, [162, -60]).worst < 1); assert.ok(wayIn('GDI', S.GDI, [-184, -36]).worst > 1, 'the spot where it got stuck');
  const gates = [[-162, 0], [-99, 0]].map((at) => ({ at, front: [1, 0], side: [0, 1] })), F = [-45, 0], into = [-93.56, 0], road = homeRound(F, into, 1); let wide = 0, east = -99;
  assert.ok(TRUCKS.some((t) => t[2] >= 12)); for (const [speed, turn, radius] of TRUCKS) for (const x of [-9, 0, 9]) for (const y of [-3, 0, 3]) for (let k = 0; k < 8; k++) {
    const t = drive([[F[0] + x, y], ...road, [-191, 0]], gates, { see: RULE.see.GDI, speed, turn, radius, look: k * Math.PI / 4 }); assert.equal(t.jumps.length, 1); assert.ok(Math.abs(t.jumps[0].off) <= OFF && t.jumps[0].tilt <= TILT, JSON.stringify([speed, radius, x, y, k, t.jumps[0]])); if (radius <= 12) for (const p of t.tracks[0]) { wide = Math.max(wide, Math.abs(p[1])); east = Math.max(east, p[0]); } }
  assert.ok(wide <= 26, 'it needs ' + wide + ' m to the side'); assert.ok(east < -4, 'it stays on its own half: ' + east);
});
test('the ground of the harvester is kept first, and what dressed it goes again', async () => {
  const { giveBack, reserveField, KEPT } = await import('./harvester-gates.mjs'), { SHAPES, baseDesign, setShape } = await import('./compose.mjs'), { slide } = await import('../renegade-builder/slide.mjs');
  for (const shape of Object.keys(SHAPES)) { const d = setShape(slide(baseDesign(), 60), shape), l = reserveField(d, SHAPES[shape].strokes); assert.ok(l.length, shape + ' has no room for a harvester gate'); }
  const d = setShape(slide(baseDesign(), 60), 'h-bridge'), k = reserveField(d, SHAPES['h-bridge'].strokes)[0], e = k.design; e.models.push({ model: 'dsp_rock2', at: [-60, k.y] }, { model: 'dsp_rock2', at: [60, k.y] }); const g = giveBack(e);
  assert.ok(!g.models.some((m) => m.at && m.under === undefined && !m.landmark && Math.abs(m.at[0]) === 60 && m.at[1] === k.y)); assert.ok(!(g.terrain.clear_sites ?? []).some((s) => s.harvester)); assert.equal(KEPT.band, 6);
});
// 30 Dec, in the game: both harvesters drove straight past the gate, because the path data named the address of a road and not its ID (waypath.cpp: 1 address, 2 flags, 3 ID)
test('path data names a road by the ID the game looks it up by, and a wrong name is seen', async () => {
  const { addWaypaths } = await import('../renegade-builder/lsd-waypaths.mjs'), { readPathData, writePathData } = await import('../renegade-builder/harvester-gate.mjs'), u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; };
  const chunk = (t, body) => Buffer.concat([u32(t), u32((body.length | 0x80000000) >>> 0), body]), blank = chunk(0x20000, chunk(0x4433221, chunk(0x1060635, chunk(0x1060638, Buffer.alloc(0)))));
  const points = [[0, 0, 0], [30, 0, 0]], wp = addWaypaths(blank, [{ points, flags: 0x28 }]), data = { boxes: [[-50, 0, 0, 50, 50, 50], [50, 0, 0, 50, 50, 50]], grid: [[64000], [64001]], roads: [{ points }], portals: [{ id: 64000, box: 0, sector: 2, road: 0, n: 0, at: points[0] }, { id: 64001, box: 1, sector: 2, road: 0, n: 1, at: points[1] }] };
  assert.notDeepEqual(wp.ids, wp.names); const found = (r) => r.sectors.filter((s) => s.road).every((s) => r.roads.has(s.road)) && r.portals.every((p) => r.roads.has(p.road));
  assert.ok(found(readPathData(writePathData(wp.data, data, wp.names)))); assert.ok(!found(readPathData(writePathData(wp.data, data, wp.ids))));
});
