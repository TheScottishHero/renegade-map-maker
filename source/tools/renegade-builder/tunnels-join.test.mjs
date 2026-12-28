// tunnels-join.test.mjs (27 Dec 2026): the tunnel systems of tunnel-kinds.mjs and the links of join-up.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems, KINDS, SITES } from './landmarks.mjs';
import { TUNNEL_KINDS } from './tunnel-kinds.mjs';
import { tunnelsJoin } from './tunnel-join.mjs';
import { joinUp } from './join-up.mjs';
import { heightAt } from './terrain-field.mjs';
import { layout, caveFloor } from './network-map.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
const base = () => shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))).design;
const on = (kind, site = KINDS[kind].sites?.[0] ?? 'north', numbers = {}) => addLandmark(base(), { title: kind, kind, site, numbers });

test('every tunnel system is joined, level at its doors and has more than one way in, on both sides of a map and at its smallest and largest', () => {
  for (const [kind, k] of Object.entries(TUNNEL_KINDS)) for (const site of ['north', 'south']) for (const end of [0, 1]) {
    const d = on(kind, site, Object.fromEntries(Object.entries(k.numbers).map(([n, v]) => [n, v[end]])));
    assert.deepEqual([...problems(d), ...landmarkProblems(d)], [], kind + ' ' + site);
    const own = tunnelsJoin(d).systems.find((s) => s.passages >= 7); assert.ok(own?.waysIn >= 2, kind + ' ' + JSON.stringify(own));
  }
});
test('the side of the cliff gallery is open to the field between pillars of rock', () => {
  const d = on('cliff gallery'), L = layout(d), [sx, sy] = SITES.north, cell = (x, y) => L.cell(sx + x - 1, sy + y - 1, sx + x + 1, sy + y + 1);
  for (const x of [-16, -5, 6, 17]) assert.ok(heightAt(d, sx + x, sy - 6) < 0.1, 'opening at ' + x);
  assert.ok(heightAt(d, sx, sy - 6.6) > 4 && heightAt(d, sx - 11, sy - 6.6) > 4, 'rock between the openings');
  assert.equal(cell(0, 0).air.length, 2);
});
test('a sunken passage has ground over it and its court has none', () => {
  const d = on('sunken crossing'), L = layout(d), [sx, sy] = SITES.north, air = (x, y) => L.cell(sx + x - 1, sy + y - 1, sx + x + 1, sy + y + 1).air;
  assert.equal(air(15, 0).length, 2); assert.equal(air(0, 0).length, 1); assert.ok(Math.abs(air(0, 0)[0][0](sx, sy) + 6) < 0.01);
});
test('tunnels that stand apart are linked under the field, and nobody is far from a way out', () => {
  const made = joinUp(on('joined caves')); assert.ok(made.links.length >= 1, 'no link'); assert.deepEqual(tunnelsJoin(made.design).problems, []);
  for (const h of made.design.terrain.network.tunnels.caves.halls.filter((q) => q.link && !q.open)) for (const x of [h.min[0], h.max[0]]) for (const y of [h.min[1], h.max[1]]) assert.ok(heightAt(made.design, x, y) > caveFloor(h, x, y) + h.h + 0.9);
});
test('a passage that ends in the rock, a step and a thin roof are all noticed', () => {
  const d = on('joined caves'), H = () => d.terrain.network.tunnels.caves.halls, copy = (f) => { const e = structuredClone(d); f(e.terrain.network.tunnels.caves.halls); return tunnelsJoin(e).problems.join(); };
  assert.match(copy((h) => { h.push({ kind: 'cave', min: [-300, -200], max: [-290, -196], z: [0, 0], h: 4, joined: true }); }), /0 way/);
  assert.match(copy((h) => { h.find((q) => q.room).z = [-2, -2]; }), /step/);
  assert.match(copy((h) => { h.push({ kind: 'cave', min: [-60, -100], max: [-50, -96], z: [-3, -3], h: 3.6, joined: true, sunk: true }); }), /too little ground/); assert.ok(H().length);
});

test('the open side of a cliff gallery is closed rock between the bays: no slits beside the pillars', async () => {
  const { networkMeshes } = await import('./network-map.mjs'), { Tris, openEdges } = await import('./sound-check.mjs');
  const d = on('cliff gallery'), [x0, x1, y0, y1] = d.landmarks.at(-1).box, T = new Tris();
  for (const m of networkMeshes(d)) for (const t of m.tris) { const v = t.map((i) => m.verts[i]); if (v.some((p) => p[0] > x0 - 8 && p[0] < x1 + 8 && p[1] > y0 - 8 && p[1] < y1 + 8)) T.add(v, 0).mesh = m.name; }
  const bare = openEdges(T, (t) => /^PW_(?!C[DLPG]\d|W[FSP]\d|TIB|SL\d)/i.test(t.mesh), (p, q) => ![p, q].every((r) => r[0] > x0 && r[0] < x1 && r[1] > y0 && r[1] < y1));
  assert.deepEqual(bare, []);
});
