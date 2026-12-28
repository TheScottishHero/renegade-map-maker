import test from 'node:test';
import assert from 'node:assert/strict';
import { entranceTrialMeshes } from './entrance-trial.mjs';

const d = { extent: { x: 120, y: 80 }, terrain: { cell: 4, tile: 8, layers: {} } };
const meshes = entranceTrialMeshes(d);
const key = (p) => p.map((v) => v.toFixed(3)).join(',');
const faces = meshes.flatMap((m) => m.tris.map((t) => ({ m, t, p: t.map((i) => m.verts[i]) })));

test('one closed surface: every edge is shared, except the map border', () => {
  const edges = new Map();
  for (const { p } of faces) for (let k = 0; k < 3; k++) {
    const e = [p[k], p[(k + 1) % 3]], id = e.map(key).sort().join('|');
    edges.set(id, { n: (edges.get(id)?.n ?? 0) + 1, e });
  }
  const border = ([a, b]) => [0, 1].some((ax) => [-1, 1].some((s) => { const lim = s * (ax ? d.extent.y : d.extent.x); return a[ax] === lim && b[ax] === lim; }));
  const open = [...edges.values()].filter((x) => x.n !== 2 && !border(x.e));
  assert.deepEqual(open.slice(0, 4).map((x) => [x.n, x.e]), []);
});

test('walking through the tunnel there is a floor everywhere and no step', () => {
  const floorAt = (x, y) => {
    const hits = [];
    for (const { p: [a, b, c] } of faces) {
      const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (det < 1e-6) continue; // up-facing only
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
      if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) hits.push(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
    }
    return Math.min(...hits);
  };
  let last = floorAt(-60, 0.5);
  for (let x = -59.75; x <= 60; x += 0.25) {
    const z = floorAt(x, 0.5);
    assert.ok(Math.abs(z - last) <= 0.07, `step at x=${x}: ${last} -> ${z}`);
    last = z;
  }
  assert.equal(floorAt(0, 0.5), -8);
});

const vertsAt = (x, y, z) => meshes.flatMap((m) => m.verts.map((p, i) => ({ m, i, p }))).filter((v) => v.p[0] === x && v.p[1] === y && v.p[2] === z);

test('east ramp top blends with the ground; west ramp is a contrast colour to show clipping', () => {
  for (const { m, i } of vertsAt(44, 0, 0)) { const top = m.passes.at(-1); assert.equal(top.texture, 'l02_snow.tga'); assert.equal(top.alpha ? top.alpha[i] : 1, 1); }
  const west = vertsAt(-44, 0, 0).map((v) => v.m.passes.map((p) => p.texture).join());
  assert.ok(west.includes('l03_tibgrnd.tga'), west.join(' / '));
});

test('a stone edge stands round each trench, flush with its walls, not across the way in', () => {
  const up = (x, y) => Math.max(...faces.filter(({ p }) => p.every((v) => v[2] === 1.2)).filter(({ p }) => { const xs = p.map((v) => v[0]), ys = p.map((v) => v[1]); return x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys); }).map(() => 1.2), 0);
  for (const s of [-1, 1]) {
    assert.equal(up(s * 29, 4.3), 1.2); assert.equal(up(s * 29, -4.3), 1.2);   // beside the ramp
    assert.equal(up(s * 11.6, 1.1), 1.2);                                      // above the tunnel mouth
    assert.equal(up(s * 29, 3.7), 0); assert.equal(up(s * 46, 0.7), 0);        // no overhang, way in clear
  }
});

const mountain = faces.filter((f) => f.m.name.startsWith('PW_EMT'));
const crest = (s, y) => Math.max(0, ...mountain.flatMap((f) => f.p).filter((p) => p[0] * s > 0 && Math.abs(p[1] - y) <= 2).map((p) => p[2]));

test('the mountains still screen each base, in the two best textures', () => {
  for (const s of [-1, 1]) for (let y = -36; y <= 36; y += 4) assert.ok(crest(s, y) >= 15, `low at side ${s}, y=${y}: ${crest(s, y)}`);
  const used = new Set(mountain.flatMap((f) => f.m.passes.map((p) => p.texture)));
  assert.deepEqual([...used].sort(), ['l02_mnt02.tga', 'l02_snow.tga', 'l05_snwmnt01.tga']);
});

test('no mountain face is folded over: neighbours run along their shared edge in opposite directions', () => {
  const seen = new Set();
  for (const { p } of mountain) for (let k = 0; k < 3; k++) {
    const id = key(p[k]) + '>' + key(p[(k + 1) % 3]);
    assert.ok(!seen.has(id), `folded at ${id}`);
    seen.add(id);
  }
});

test('no stone face is smeared: its texture covers an area, not a line', () => {
  for (const { m, t } of faces) {
    if (m.passes[0].texture !== 'l05_stone06.tga') continue;
    const [a, b, c] = t.map((i) => m.passes[0].uvs[i]);
    assert.ok(Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1e-6, `${m.name} smeared at ${m.verts[t[0]]}`);
  }
});

test('rock that shows on the mountains is not badly stretched', () => {
  let bad = 0, seen = 0;
  for (const { m, t: tri, p: [a, b, c] } of mountain) {
    const snow = m.passes.at(-1);
    if (tri.reduce((s, i) => s + snow.alpha[i], 0) / 3 > 0.5) continue;
    const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    const wy = tri.reduce((s, i) => s + m.passes[1].alpha[i], 0) / 3;
    const [p0, p1, p2] = tri.map((i) => m.passes[wy > 0.5 ? 1 : 0].uvs[i]);
    const flat = Math.abs((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1])) * 144;
    seen++; if (flat / area < 0.4) bad++;
  }
  assert.ok(seen > 100, `only ${seen} bare faces`);
  assert.ok(bad / seen < 0.08, `${bad} of ${seen} bare faces stretched over 2.5x`);
});

function vertsAt2(x, y) { return meshes.flatMap((m) => m.verts.map((p, i) => ({ m, i, p }))).filter((v) => v.p[0] === x && v.p[1] === y && v.p[2] > 0); }
function mixAt({ m, i }) {
  const mix = {};
  for (const [k, pass] of m.passes.entries()) {
    const a = k === 0 ? 1 : pass.alpha ? pass.alpha[i] : 1;
    const show = pass.texture === 'l02_snow.tga' ? a : null;
    if (show !== null && k > 0) continue;
    for (const n in mix) mix[n] *= 1 - a;
    mix[pass.texture] = (mix[pass.texture] ?? 0) + a;
  }
  const snow = m.passes.find((p, k) => k > 0 && p.texture === 'l02_snow.tga'), s = snow ? snow.alpha[i] : 0;
  for (const n in mix) mix[n] *= 1 - s;
  mix['l02_snow.tga'] = (mix['l02_snow.tga'] ?? 0) + s;
  return mix;
}

test('no texture line on the mountains: every shared point looks the same from every face', () => {
  const at = new Map();
  for (const m of meshes) if (m.name.startsWith('PW_EMT')) m.verts.forEach((p, i) => { const id = key(p); (at.get(id) ?? at.set(id, []).get(id)).push(mixAt({ m, i })); });
  for (const [id, mixes] of at) for (const mix of mixes) for (const n of new Set([...Object.keys(mix), ...Object.keys(mixes[0])])) {
    assert.ok(Math.abs((mix[n] ?? 0) - (mixes[0][n] ?? 0)) < 0.02, `line at ${id}: ${n} ${(mixes[0][n] ?? 0).toFixed(2)} meets ${(mix[n] ?? 0).toFixed(2)}`);
  }
});
