import test from 'node:test'; import assert from 'node:assert/strict';
import { lines } from './line-check.mjs'; import { softJoins, evenSlivers, mixAt } from './soft-joins.mjs';
const colour = (t) => ({ sand: [200, 170, 120], tiles: [90, 90, 95] })[t.split('.')[0]];
// a sheet of ground from x0 to x1, one metre squares
const sheet = (name, x0, x1, texture, light = 1) => { const verts = [], tris = [], n = x1 - x0; for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) verts.push([x0 + i, j, 0]); for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; tris.push([a, a + 9, a + 10], [a, a + 10, a + 1]); } const uvs = verts.map((v) => [v[0] / 10, v[1] / 10]); return { name, verts, tris, uvs, passes: [{ texture, uvs }], light: verts.map(() => [light, light, light]) }; };
const seen = (ms) => lines(ms.map((m) => ({ name: m.name, v: m.verts, t: m.tris, light: m.light, layers: m.passes })), colour);
test('ground and tunnel floor that end in one hard edge are a line, and are none after the join is softened', () => {
  const make = () => [sheet('PW_FG0001', -12, 0, 'sand.tga'), sheet('PW_CF0001', 0, 14, 'tiles.tga', 0.6)];
  const before = seen(make()); assert.equal(before.length, 1); assert.equal(before[0].kind, 'join'); assert.equal(before[0].long, 8);
  const after = softJoins(make()); assert.deepEqual(seen(after), []);
  const cave = after[1], i = cave.verts.findIndex((v) => v[0] === 0), far = cave.verts.findIndex((v) => v[0] === 12), mid = cave.verts.findIndex((v) => v[0] === 3);
  assert.ok(mixAt(cave, i)['sand.tga'] > 0.999); assert.ok(mixAt(cave, far)['tiles.tga'] > 0.999, 'deep inside it is all tunnel'); const m = mixAt(cave, mid)['sand.tga']; assert.ok(m > 0.2 && m < 0.95, 'half way it is both: ' + m);
  assert.equal(cave.light[i][0], 1); assert.equal(cave.light[far][0], 0.6);
});
test('two tunnel floors of different kinds melt into each other', () => { const ms = [sheet('PW_CF0001', -10, 0, 'sand.tga'), sheet('PW_CF0002', 0, 10, 'tiles.tga')]; assert.equal(seen(ms).length, 1); assert.deepEqual(seen(softJoins(ms)), []); });
test('a concrete doorstep is a built thing and may end in an edge', () => assert.deepEqual(seen([sheet('PW_FG0001', -6, 0, 'sand.tga'), sheet('PW_CR0001', 0, 6, 'tiles.tga')]), []));
test('a thin strip of another colour across the ground is a line', () => {
  const strip = { name: 'PW_FG0003', verts: [[0, 0, 0], [0, 8, 0], [0.3, 8, 0], [0.3, 0, 0]], tris: [[0, 2, 1], [0, 3, 2]], passes: [{ texture: 'tiles.tga' }], light: null }, side = (n, a, b) => ({ name: n, verts: [[a, 0, 0], [a, 8, 0], [b, 8, 0], [b, 0, 0]], tris: [[0, 2, 1], [0, 3, 2]], passes: [{ texture: 'sand.tga' }], light: null });
  assert.ok(seen([side('PW_FG0001', -6, 0), strip, side('PW_FG0002', 0.3, 6)]).length > 0);
});
test('a dark row of points close beside a bright one is a strip, and is evened out', () => {
  const make = () => { const m = sheet('PW_FG0001', 0, 6, 'sand.tga'); m.verts.push(...Array.from({ length: 9 }, (_, j) => [6.3, j, 0]), ...Array.from({ length: 9 }, (_, j) => [9, j, 0])); for (const [a, b] of [[54, 63], [63, 72]]) for (let j = 0; j < 8; j++) m.tris.push([a + j, b + j, b + j + 1], [a + j, b + j + 1, a + j + 1]); m.uvs = m.passes[0].uvs = m.verts.map((v) => [v[0] / 10, v[1] / 10]); m.light = m.verts.map((v) => (v[0] > 6 ? [0.3, 0.3, 0.3] : [1, 1, 1])); return [m]; };
  assert.equal(seen(make())[0].kind, 'strip'); assert.deepEqual(seen(evenSlivers(make(), colour)), []);
});
test('a cliff that carries its rock twice ends with the same mix as its neighbour', () => {
  const m = sheet('PW_FG0001', 0, 6, 'sand.tga'), row = (x) => Array.from({ length: 9 }, (_, j) => [x, j, 0]); m.verts.push(...row(6.3)); for (let j = 0; j < 8; j++) m.tris.push([54 + j, 63 + j, 63 + j + 1], [54 + j, 63 + j + 1, 54 + j + 1]);
  m.uvs = m.passes[0].uvs = m.verts.map((v) => [v[0] / 10, v[1] / 10]); m.light = m.verts.map((v) => (v[0] > 6 ? [0.3, 0.3, 0.3] : [1, 1, 1]));
  const n = structuredClone(m); n.name = 'PW_FGC0001'; for (const k of [0.3, 0.4]) n.passes.push({ texture: 'tiles.tga', uvs: n.uvs, alpha: n.verts.map(() => k) });
  const out = evenSlivers([m, n], colour); m.verts.forEach((v, i) => { if (v[0] < 6) return; /* only the points of the sliver move */ const a = mixAt(out[0], i), b = mixAt(out[1], i); for (const t of ['sand.tga', 'tiles.tga']) assert.ok(Math.abs((a[t] ?? 0) - (b[t] ?? 0)) < 0.02, v + ' ' + t); });
});
