import test from 'node:test'; import assert from 'node:assert/strict';
import { FUMES, addEffects } from '../renegade-builder/effects.mjs'; import { flickers } from '../renegade-builder/flicker-check.mjs'; import { flush, lift } from '../renegade-builder/flush-faces.mjs'; import { heightAt } from '../renegade-builder/terrain-field.mjs'; import { roomSpots } from '../renegade-builder/indoors.mjs';
import { judge } from '../renegade-builder/player-finds-check.mjs'; import { gunFaults, evenGuns } from './gun-hills.mjs'; import { baseDesign } from './compose.mjs'; import { GOODS, addPowerups } from './house-goods.mjs'; import { LONE } from './structures.mjs'; import { putReal } from '../renegade-builder/real-pieces.mjs';
const quad = (x0, x1, y0, y1, z) => ({ verts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tris: [[0, 1, 2], [0, 2, 3]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] });
test('two pictures in one plane: the smaller one comes forward, the big one stays', () => {
  const parts = [['wall.tga', quad(0, 4, 0, 4, 1)], ['frame.tga', quad(1, 2, 1, 2, 1)]], list = () => parts.map(([texture, m]) => ({ texture, ...m })); assert.equal(flush(list()).length, 2); lift(parts); assert.equal(flush(list()).length, 0);
  const z = (m) => m.tris.flat().map((v) => m.verts[v][2]); assert.ok(z(parts[0][1]).every((v) => v === 1)); assert.ok(z({ ...parts[1][1], tris: parts[1][1].tris.slice(0, 2) }).every((v) => v > 1.005 && v < 1.05));
  assert.equal(flush([{ texture: 'a', ...quad(0, 1, 0, 1, 0) }, { texture: 'b', ...quad(1, 2, 0, 1, 0) }]).length, 0, 'side by side is no fault');
  assert.deepEqual(flickers('rl-castlegate'), []);
  // no slit round the face that came forward: every edge of it is shared again
  const m = parts[1][1], key = (p) => p.map((w) => w.toFixed(4)).join(), edges = new Map(); for (const t of m.tris) t.forEach((v, k) => { const e = [key(m.verts[v]), key(m.verts[t[(k + 1) % 3]])].sort().join('|'); edges.set(e, (edges.get(e) ?? 0) + 1); }); assert.equal([...edges.values()].filter((n) => n === 1).length, 4, 'open only where it touches the wall');
});
test('a house has places to stand, an open thing has none', () => { assert.ok(roomSpots('rl-workshop').length > 3); assert.ok(roomSpots('rl-castlegate').length > 3); assert.equal(roomSpots('rl-bench').length, 0); assert.ok(roomSpots('rl-workshop').every((s) => s.z < 0.8)); });
test('both teams find the same things in their houses', () => {
  const d = baseDesign(); d.extra_models = [putReal('rl-workshop', -70, 20, 1, -0.3), putReal('rl-workshop', 60, -30, 0, -0.3)]; d.map_events = []; const r = addPowerups(d), mine = r.design.spawners.filter((s) => s.indoors); assert.ok(r.report.made >= 2);
  const of = (s) => mine.filter((q) => Math.sign(q.at[0]) === s).map((q) => q.preset); assert.deepEqual(of(-1), of(1)); assert.deepEqual(of(1), GOODS.slice(0, r.report.made)); assert.equal(addPowerups({ ...d, extra_models: [d.extra_models[0]] }).report.made, 0);
});
test('nothing smokes under the ground', () => { const d = baseDesign(); d.models.push({ model: 'dsp_tibmachine', at: [0, -100], z: -4.5, under: -4.5 }); const out = addEffects(d, heightAt).design.models.filter((m) => m.at[1] === -100 && m.z === -4.5); assert.deepEqual(out.map((m) => m.model), [FUMES.dsp_tibmachine]); });
test('no odd thing stands alone unless it was asked for', () => { for (const n of ['winged lion', 'fallen king', 'dead tank']) assert.ok(LONE.has(n), n); });
test('cannons in a heap or in the valley are a fault, and so is a console in the open', () => {
  const gun = (x, y) => ({ preset: 'CnC_Spawner_Cannon_Emplacement', at: [x, y], mirror: false }), d = baseDesign(); d.spawners = [gun(-60, 0), gun(-60, 8), gun(60, 0)]; const f = gunFaults(d).join('; '); assert.match(f, /stand together/); assert.match(f, /not stand high/); assert.match(f, /more guns/); assert.equal(evenGuns(d).spawners.length, 2);
  d.terrain.network.outline ??= { strokes: [] }; d.map_events = [{ kind: 'switch', at: [-60, 40] }]; assert.match(judge(d, { ground: [{ fades: 2 }], tiberium: { patches: [[5, 5]], hurts: [] }, floors: () => [], points: () => true }).bad.join('; '), /hard squares.*hurts nobody.*in the open/);
});
