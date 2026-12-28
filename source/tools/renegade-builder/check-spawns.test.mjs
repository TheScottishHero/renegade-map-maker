import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnFaults, standing, homesOf } from './check-spawns.mjs';
import { onRoads, roadsOf, clearLanes } from './yard-lanes.mjs';
import { solids } from './move-check.mjs';

const slab = (x0, x1, y0, y1, z) => [[[x0, y0, z], [x1, y0, z], [x1, y1, z]], [[x0, y0, z], [x1, y1, z], [x0, y1, z]]], wall = (x, y0, y1, z0, z1) => [[[x, y0, z0], [x, y1, z0], [x, y1, z1]], [[x, y0, z0], [x, y1, z1], [x, y0, z1]]];
const room = [...slab(-5, 5, -5, 5, 0), ...slab(-5, 5, -5, 5, 4)], homes = [{ team: 'GDI', side: -1, key: 'GDI_Barracks', min: [-5, -5], max: [0, 5] }, { team: 'Nod', side: 1, key: 'Hand_of_Nod', min: [0, -5], max: [5, 5] }];
const good = [-3, -2, -1, 1, 2, 3].map((x) => ({ pos: [x, 0, 1] })), run = (spawns, more = []) => spawnFaults(spawns, { homes, tris: [...room, ...more] }).faults;
test('a good spawn point passes, and each way to spoil one is caught', () => {
  assert.deepEqual(run(good), []); assert.match(standing([9, 0, 1], room), /no floor/); assert.match(standing([1, 0, 3], room), /hangs/); assert.match(standing([1, 0, 1], [...room, ...slab(-1, 2, -1, 1, 1.5)]), /head/); assert.match(standing([1, 0, 1], [...room, ...wall(1.1, -1, 1, 0, 2)]), /solid/);
});
test('a building where nobody can come to life fails the map', () => {
  assert.deepEqual(run(good.slice(3)), ['only 0 good spawn points in the GDI Barracks, at least 3 wanted']); assert.match(run(good, wall(2.1, -1, 1, 0, 2)).join(), /only 2 good spawn points in the Hand of Nod/);
  assert.match(spawnFaults([], { homes: [], tris: room }).faults.join(), /GDI has no building.*Nod has no building/); assert.match(spawnFaults(good, { homes, tris: room, level: Buffer.alloc(64) }).faults.join(), /not in the level file/);
});
test('all four buildings of both teams, and the one that shoots, are looked at, and a thing on a harvester road is seen and taken away', () => {
  const d = JSON.parse(fs.readFileSync(new URL('./designs/boxcanyon.design.json', import.meta.url), 'utf8')); const keys = homesOf(d).map((h) => h.key), guns = keys.filter((k) => /Advanced|Obelisk/.test(k)); assert.equal(keys.length - guns.length, 8, keys.join()); assert.deepEqual(guns.sort(), ['GDI_Advanced_Guard_Tower', 'Nod_Obelisk']);   // the two that shoot may hold start points, but need not
  for (const { label, line } of roadsOf(d).filter((r) => /Tiberium/.test(r.label))) { const a = line[0], b = line[1], at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], crate = { model: 'dsp_mrcrate', at, yaw: 0 }, w = { ...d, models: [...d.models, crate] };
    assert.ok(onRoads(solids({ models: [crate] }), roadsOf(d)).length, label); assert.ok(!clearLanes(w).design.models.some((m) => m.model === 'dsp_mrcrate' && Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < 0.1), 'left on ' + label); }
});
test('people of the airstrip come to life in its control tower, never on the runway', () => {
  const d = JSON.parse(fs.readFileSync(new URL('./designs/boxcanyon.design.json', import.meta.url), 'utf8')), strip = homesOf(d).find((h) => /Airstrip/.test(h.key)), [lo, hi] = strip.runway, mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  assert.ok(strip.min[1] >= hi[1]); const ground = slab(lo[0], hi[0], lo[1], hi[1] + 30, 0), r = spawnFaults([{ pos: [...mid, 1] }], { homes: homesOf(d), tris: ground }); assert.match(r.faults.join(), /on the runway, not in the control tower/);
  const tower = [0, 2, 4].map((k) => ({ pos: [mid[0] + k, hi[1] + 9, 1] })); assert.ok(spawnFaults(tower, { homes: homesOf(d), tris: ground }).count.includes('Nod_Airstrip 3'));
});
