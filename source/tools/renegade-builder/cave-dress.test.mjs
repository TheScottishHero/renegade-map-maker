import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
import { networkMeshes, layout } from './network-map.mjs';
import { joins, LIMITS } from './texture-joins.mjs';
import { STYLES, LANE, HEAD, lamps } from './cave-dress.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const make = (kind, dress) => addLandmark(base, { title: 't', kind, site: 'north', numbers: {}, dress });

for (const dress of Object.keys(STYLES)) test(dress + ': detail is there, tanks keep a clear way, both team sides match', () => {
  const d = make('open cave', dress);
  assert.deepEqual([...problems(d), ...landmarkProblems(d)], []);
  const hall = layout(d).caves.find((c) => c.dress && c.min[0] < 0 && c.max[1] - c.min[1] > 12), my = (hall.min[1] + hall.max[1]) / 2, meshes = networkMeshes(d);
  const made = meshes.filter((m) => /^PW_C[DLP]/.test(m.name)).flatMap((m) => m.verts);
  const west = made.filter((v) => v[0] < 0), east = made.filter((v) => v[0] > 0);
  assert.ok(west.length > 200, 'too bare: ' + west.length);
  assert.equal(west.length, east.length);
  const inLane = west.filter((v) => Math.abs(v[1] - my) < LANE - 0.5 && v[2] < HEAD - 0.5 && v[2] > 0.2);   // a flat track may lie in it
  assert.equal(inLane.length, 0, 'in the way: ' + inLane.slice(0, 3).join(' | '));
  const r = joins(meshes);
  assert.ok(r.brokenShare <= LIMITS.brokenShare && r.streakShare <= LIMITS.streakShare, JSON.stringify(r));
});

test('light and shadow: bright by a lamp, darker away from it', () => {
  const d = make('open cave', 'mine');
  const hall = layout(d).caves.find((c) => c.dress && c.min[0] < 0 && c.max[1] - c.min[1] > 12), mx = (hall.min[0] + hall.max[0]) / 2, my = (hall.min[1] + hall.max[1]) / 2;
  const floor = networkMeshes(d).filter((m) => /^PW_CF/.test(m.name)).flatMap((m) => m.verts.map((v, i) => [v, m.light[i][0]]))
    .filter(([v]) => v[0] > hall.min[0] + 6 && v[0] < hall.max[0] - 6 && Math.abs(v[1] - my) < 13);
  const [dx, dy] = lamps(hall)[1], at = floor.map(([v, l]) => [Math.hypot(v[0] - mx - dx, v[1] - my - dy), l]).sort((a, b) => a[0] - b[0]);
  assert.ok(at[0][1] > at.at(-1)[1] * 1.4, 'flat light: ' + at[0][1] + ' vs ' + at.at(-1)[1]);
});

test('supports, pipes and beams wear their own pictures, not the rock', () => {
  const textures = (d, group) => new Set(networkMeshes(d).filter((m) => group.test(m.name)).map((m) => m.passes[0].texture));
  assert.ok(textures(make('open cave', 'mine'), /^PW_CD/).has('0201wdbeams.tga'), 'no timber');
  const m = textures(make('open cave', 'military'), /^PW_C[DP]/);
  assert.ok(m.has('pwr_mtl_beam01.tga') && m.has('ref_pipe.tga'), 'no steel: ' + [...m]);
  const t = make('open tunnel');
  assert.ok(textures(t, /^PW_CK/).has('pwr_mtl_beam01.tga'), 'beams are rock');
  assert.ok(textures(t, /^PW_CF/).has('l03_tibgrnd.tga'), 'floor not Tiberium ground');
});

// 8 Dec (the owner: "I need cave to be better. Better lighting")
test('a pillar throws a shadow, and a lamp makes a pool of light', async () => {
  const { dressLight, shadowed, sources } = await import('./cave-dress.mjs');
  const hall = { min: [-30, -14], max: [30, 14], h: 9, dress: 'mine', pillars: [[0, 0, 2]] };
  assert.equal(shadowed(hall, [0, -8, 3.6], [0, 8, 0]), true);
  assert.equal(shadowed(hall, [0, -8, 3.6], [12, 8, 0]), false);
  const [lamp] = sources(hall), sum = (v) => v[0] + v[1] + v[2];
  assert.ok(sum(dressLight([hall], [lamp.at[0], lamp.at[1], 0])) > 1.5 * sum(dressLight([{ ...hall, pillars: [] }], [lamp.at[0] + 14, 0, 7])));
});

// 8 Dec: a furnished room inside a cave leaves the way through clear and the cave's own rock stays out of it
test('a lab in a cave: 6 m clear each side of the middle, nothing of the cave inside it', async () => {
  const { roomInCave } = await import('./deep-kinds.mjs');
  const r = roomInCave('room-cave-lab', 'military');
  for (const p of r.pieces.slice(1)) assert.ok(p.at[1] > 6, p.model + ' ' + p.at);
  assert.ok(r.keep[1] >= 5, 'lane ' + r.keep[1]);
  assert.throws(() => roomInCave('room-tiberium-research-lab', 'military'), /7 m deep/);
});

// 8 Dec: the rough rock pushed through the back wall of the lab
test('the rock wall is flat behind a room in a cave', async () => {
  const { addLandmark } = await import('./landmarks.mjs');
  const { shape } = await import('./base-shape.mjs');
  const { BASE } = await import('./vary-map.mjs');
  const { networkMeshes, layout } = await import('./network-map.mjs');
  const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
  const d = addLandmark(base, JSON.parse(fs.readFileSync(new URL('landmarks/research-cave.json', import.meta.url), 'utf8')));
  const hall = layout(d).caves.find((c) => c.keep && c.min[0] < 0), mx = (hall.min[0] + hall.max[0]) / 2;
  const poking = networkMeshes(d).filter((m) => /^PW_C/.test(m.name)).flatMap((m) => m.verts)
    .filter((p) => Math.abs(p[0] - mx) < 7.8 && p[2] > 0.5 && p[2] < 3.2 && p[1] > hall.max[1] - 2.5 && p[1] < hall.max[1] - 0.05);
  assert.equal(poking.length, 0, JSON.stringify(poking.slice(0, 3)));
});

// 26 Dec (the owner: "get the small details right like tunnels with pipes"): posts hung 4 m over the floor of sunken tunnels, beams were buried over the
// roof, a passage running north-south had bare walls and a post stood in a doorway
test('every kind of passage: fixtures on both walls, between floor and roof, the way and the doorways clear', async () => {
  const { dressParts, floorOf } = await import('./cave-dress.mjs'), { caveFloor } = await import('./network-map.mjs');
  const long = { min: [-60, 0], max: [-30, 10], z: [0, -4], axis: 'x', dress: 'military' }, north = { min: [-30, 0], max: [-20, 34], z: [-4, -4], axis: 'x', dress: 'mine' }, room = { min: [-39, 34], max: [-11, 54], z: [-4, -4], axis: 'x', dress: 'tiberium' };
  const west = [long, north, room], east = west.map((h) => ({ ...h, min: [-h.max[0], h.min[1]], max: [-h.min[0], h.max[1]], z: [h.z[1], h.z[0]] })), got = [];
  dressParts([...west, ...east], { add: (g, passes, tri, want, light) => { tri.forEach((p) => { assert.ok(p.every(Number.isFinite) && Number.isFinite(light(p)) && passes[0].uv(p, want).every(Number.isFinite)); }); got.push([passes[0].tex, tri]); }, roof: () => 6, rock: 'rock', high: 6 });
  for (const h of west) for (const x of [h.min[0], (h.min[0] + h.max[0]) / 2, h.max[0]]) assert.ok(Math.abs(floorOf(h, x, 5) - caveFloor(h, x, 5)) < 0.01);
  const pts = got.flatMap(([tex, t]) => t.map((p) => [...p, tex])), inside = (h, g = 0) => pts.filter((p) => p[0] > h.min[0] + g && p[0] < h.max[0] - g && p[1] > h.min[1] + g && p[1] < h.max[1] - g);
  assert.equal(pts.filter((p) => p[0] < 0).length, pts.filter((p) => p[0] > 0).length);
  for (const h of west) {
    const list = inside(h).map((p) => [p, p[2] - floorOf(h, p[0], p[1])]);
    assert.ok(list.every(([, z]) => z > -0.2 && z < 6.8), 'through the floor or roof'); assert.ok(list.some(([[, , , t], z]) => /beam/.test(t) && z < 0.05), 'posts do not reach the floor'); assert.ok(list.some(([[, , , t], z]) => /beam/.test(t) && z > 5.3 && z < 5.95), 'no beam in sight under the roof');
  }
  const n = inside(north).filter((p) => p[2] > -3.7 && p[2] < 0.5); assert.ok(n.some((p) => p[0] < -28) && n.some((p) => p[0] > -22), 'a bare wall'); assert.ok(!n.some((p) => Math.abs(p[0] + 25) < 2), 'something in the way');
  assert.ok(!pts.some((p) => p[0] > -29 && p[0] < -21 && p[1] > 33 && p[1] < 36 && p[2] > -3.7 && p[2] < 0.5), 'something in the doorway');
});

test('a timber tunnel: a frame every few metres, braces, straps, a lamp under each beam and the way through clear', async () => {
  const { dressParts, frameSpots, sources, FRAME } = await import('./cave-dress.mjs');
  const hall = { kind: 'cave', min: [-60, 0], max: [-30, 9], h: 5.5, dress: 'timber' }, got = [];
  dressParts([hall], { add: (g, passes, tri) => got.push([passes[0].tex, tri]), roof: () => 5.5, rock: 'rock.tga', high: 5.5 });
  const spots = frameSpots(hall); assert.ok(spots.length >= 4 && spots[1] - spots[0] < 8);
  const over = sources(hall).filter((s) => s.at[2] > 3); assert.equal(over.length, spots.length); assert.equal(sources(hall).length, 2 * spots.length, 'and a small light on a post, facing in'); assert.ok(over.every((s) => Math.abs(s.at[1] - 4.5) < 1 && s.at[2] > 4), 'lamps hang under the beams, near the middle');
  for (const tex of ['l03_wood01.tga', 'pwr_emisv_light01.tga', 'ref_pipe.tga', 'ref_cemnt.tga', 'l01-metal-dark.tga']) assert.ok(got.some(([t]) => t === tex), tex + ' is missing');
  assert.ok(!got.some(([, t]) => t.some((p) => Math.abs(p[1] - 4.5) < 3 && p[2] > 0.3 && p[2] < 3.4)), 'something stands in the way');
  assert.ok(FRAME.post >= 0.55);
});
