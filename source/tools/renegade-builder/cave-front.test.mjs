// 8 Dec 2026, the owner, of a drive-through cave: "so exposed... the entrance needs to be closed off and no texture gaps"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';
import { networkMeshes, layout } from './network-map.mjs';
import { OPENING, openingTop, bulkheadX } from './cave-portal.mjs';

const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
const place = (kind) => addLandmark(base, { title: 't', kind, site: 'north', numbers: {} });

// the ground that tanks cross to reach a mouth: beyond its outer end there is no wall of earth
for (const kind of ['open cave', 'open tunnel', 'tiberium cavern', 'mountain base', 'cliff pass']) test('a tank can drive up to both mouths of the ' + kind, () => {
  const L = layout(place(kind)), caves = L.caves.filter((c) => c.min[0] < 0 && c.max[0] <= 0);
  const left = Math.min(...caves.map((c) => c.min[0])), right = Math.max(...caves.map((c) => c.max[0]));
  const mouths = L.mouths ?? [];
  for (const [end, way] of [[left, -1], [right, 1]]) {
    const m = mouths.find((q) => Math.abs((way < 0 ? q.max[0] : q.min[0]) - end) < 9);
    if (!m) continue;
    const out = way < 0 ? m.min[0] : m.max[0], y = (m.min[1] + m.max[1]) / 2;
    let last = 0;
    for (let s = 0.5; s <= 16; s += 1) {
      const h = L.height(out + way * s, y);
      assert.ok(h - last <= 0.9, 'a step of ' + (h - last).toFixed(1) + ' m, ' + s + ' m outside the mouth at x ' + out);
      last = h;
    }
  }
});

test('both ends of an open cave are closed round one entrance, with no see-through gap', () => {
  const d = place('open cave'), L = layout(d), hall = L.caves.find((c) => c.portal && c.min[0] < 0);
  const tris = networkMeshes(d).flatMap((m) => m.tris.map((t) => t.map((i) => m.verts[i])));
  const my = (hall.min[1] + hall.max[1]) / 2, half = (hall.max[1] - hall.min[1]) / 2;
  // a ray along x from outside: does it meet a face that looks back at it (the game draws no other) before the far side?
  const stopped = (x0, way, y, z) => tris.some(([a, b, c]) => {
    const det = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
    if (det * -way <= 1e-9) return false;
    const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / det, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / det;
    if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return false;
    const x = a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]);
    return (x - x0) * way > 0 && (x - x0) * way < 9;
  });
  const gaps = [];
  for (const [end, way] of [[hall.min[0], 1], [hall.max[0], -1]]) for (let dy = -half + 0.37; dy < half; dy += 0.9) for (let z = 0.33; z < 10.5; z += 0.8) {
    const roof = z < 6.4;
    const inside = Math.abs(dy) < OPENING.half && z < openingTop(dy) + 0.6;
    if (roof && !inside && !stopped(end - way * 4, way, my + dy, z)) gaps.push([end, +dy.toFixed(1), +z.toFixed(1)]);
  }
  assert.deepEqual(gaps.slice(0, 5), []);
  assert.ok(OPENING.half * 2 >= 12 && OPENING.side >= 5, 'a tank fits');
});

test('the Fjords cavern has its column in a pool, both team sides alike', () => {
  const d = addLandmark(base, JSON.parse(fs.readFileSync(new URL('landmarks/fjord-cavern.json', import.meta.url), 'utf8')));
  // surfaces, not corners: a corner is split where the picture wraps round, which differs between a shape and its mirror
  const tris = networkMeshes(d).filter((m) => m.passes[0].texture === 'l01-tib-water1.tga').flatMap((m) => m.tris.map((q) => q.map((i) => m.verts[i])));
  assert.ok(tris.some((q) => q.some((p) => p[2] > 6)), 'a tall column');
  assert.equal(tris.filter((q) => q[0][0] < 0).length, tris.filter((q) => q[0][0] > 0).length);
});

// the owner, 8 Dec, painting the gaps over a wall inside a cave green: "gaps in green need to be closed off"
test('nothing can be seen through above a wall built across a cave', () => {
  const d = addLandmark(base, JSON.parse(fs.readFileSync(new URL('landmarks/ai-cave-checkpoint.json', import.meta.url), 'utf8')));
  const hall = layout(d).caves.find((c) => c.bulkhead && c.min[0] < 0);
  assert.ok(hall, 'the checkpoint cave asks for rock over its wall');
  const my = (hall.min[1] + hall.max[1]) / 2, x = bulkheadX(hall);
  const sheet = networkMeshes(d).flatMap((m) => m.tris.map((t) => t.map((i) => m.verts[i]))).filter((t) => t.every((p) => Math.abs(p[0] - x) < 0.01));
  const covered = (y, z) => sheet.some(([a, b, c]) => {
    const det = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
    if (Math.abs(det) < 1e-9) return false;
    const u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (z - a[2])) / det, v = ((b[1] - a[1]) * (z - a[2]) - (y - a[1]) * (b[2] - a[2])) / det;
    return u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6;
  });
  // the outer metre each side is inside the cave's own rock wall
  for (let dy = -12.8; dy < 12.9; dy += 0.8) {
    const door = Math.abs(dy) < hall.bulkhead.door;
    assert.ok(covered(my + dy, door ? 8.6 : 6.2), 'a gap over the wall at ' + dy.toFixed(1));
    if (door) assert.ok(!covered(my + dy, 5), 'the gateway stays open at ' + dy.toFixed(1));
  }
});

// the owner, 8 Dec: "the top needs to be rock not rock and grass at the top of the entrance"
for (const kind of ['open cave', 'open tunnel', 'cliff pass', 'tiberium cavern']) test('no grass on the face over the mouths of the ' + kind, () => {
  const d = addLandmark(JSON.parse(JSON.stringify(base)), { title: 't', kind, site: 'north', numbers: {} }), L = layout(d), meshes = networkMeshes(d);
  const halls = L.caves.filter((c) => L.mouths.some((m) => Math.abs(m.max[0] - c.min[0]) < 0.1 || Math.abs(m.min[0] - c.max[0]) < 0.1) && c.max[0] <= 0);
  const grass = meshes.find((m) => m.name.startsWith('PW_FG')).passes[0].texture;
  let bad = 0;
  for (const c of halls) for (const m of meshes) if (m.passes[0].texture === grass) for (const t of m.tris) {
    const [a, b, e] = t.map((i) => m.verts[i]), u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => e[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.abs(n[2]) > 0.6 * Math.hypot(...n) || ![a, b, e].some((p) => p[2] > 1.5)) continue;
    if ([c.min[0], c.max[0]].some((x) => [a, b, e].every((p) => Math.abs(p[0] - x) < 3 && p[1] > c.min[1] - 3 && p[1] < c.max[1] + 3))) bad++;
  }
  assert.equal(bad, 0, bad + ' steep grass faces by a mouth');
});
