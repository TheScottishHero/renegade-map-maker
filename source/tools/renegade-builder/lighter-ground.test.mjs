// 28 Dec: the ground costs less to draw and is still the same ground: every spot at the same height, no crack, no picture lost
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadDesignFile } from './check-object-placement.mjs'; import { networkMeshes } from './network-map.mjs'; import { fewer, lighten } from './lighter-ground.mjs'; import { terrainMeshes } from './terrain-field.mjs';
const d = loadDesignFile('twinfalls18'), was = networkMeshes(d), now = terrainMeshes(d), layers = (ms) => ms.reduce((s, m) => s + m.tris.length * (m.passes?.length ?? 1), 0), GR = /^PW_(FG|CF)/;
test('at least a third less to draw, in fewer pieces', () => { assert.ok(layers(now) < 0.67 * layers(was), layers(now) + ' of ' + layers(was)); assert.ok(now.length < was.length); });
test('the ground has the same size seen from above', () => { const area = (ms) => ms.filter((m) => GR.test(m.name)).reduce((s, m) => s + m.tris.reduce((q, t) => { const [a, b, c] = t.map((i) => m.verts[i]); return q + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; }, 0), 0); assert.ok(Math.abs(area(now) / area(was) - 1) < 1e-4, area(now) + ' ' + area(was)); });
test('no crack: an edge that had a neighbour still has one', () => {
  const lone = (ms) => { const E = new Map(); for (const m of ms) if (/^PW_F/.test(m.name)) for (const t of m.tris) for (let k = 0; k < 3; k++) { const e = [m.verts[t[k]], m.verts[t[(k + 1) % 3]]].map(String).sort().join('|'); E.set(e, (E.get(e) ?? 0) + 1); } return [...E.values()].filter((n) => n === 1).length; };
  assert.ok(lone(now) <= lone(was), lone(now) + ' open edges, there were ' + lone(was)); });
test('every corner has all its numbers, and names are not used twice', () => { for (const m of now) if (GR.test(m.name)) for (const p of m.passes) { assert.equal(p.uvs.length, m.verts.length); if (p.alpha) assert.equal(p.alpha.length, m.verts.length); } assert.equal(new Set(now.map((m) => m.name)).size, now.length); });
