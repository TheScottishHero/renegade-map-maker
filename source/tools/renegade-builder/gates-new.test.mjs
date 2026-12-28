// 28 Dec 2026: the rock-cut tunnel front, the sliding blast gate, the search point and two base yards (cool-gates.mjs, presets/real-life.json).
// The two that are drawn in cool-gates.mjs are tested as soon as real-pieces.mjs knows them; until then those tests say "skipped".
import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL } from '../map-studio/realism.mjs';
import { REAL_PIECES, putReal, realBlocks, realBox, realSize } from './real-pieces.mjs';
import { textureColour } from './colour-of.mjs';
import { gaps } from './piece-gaps.mjs';
import { LAMPS } from './effects.mjs';

const FRONTS = ['rl-rock-12', 'rl-rock-8', 'rl-rock-4'], NEW = [...FRONTS, 'rl-blastgate'], drawn = NEW.every((n) => REAL_PIECES[n]), skip = drawn ? false : 'cool-gates.mjs is not hooked into real-pieces.mjs yet';
const faces = (n) => { const out = []; REAL_PIECES[n].make({ face: (tex, c, uv) => out.push({ tex, c, uv }) }); return out; };
const triangles = (n) => faces(n).flatMap(({ c }) => c.slice(2).map((_, k) => [c[0], c[k + 1], c[k + 2]]));
// the lowest thing over the ground plan x0..x1 of a piece, measured on a grid of upright lines; the foot in the ground does not count
function lowest(n, half) {
  let low = 99; const T = triangles(n), { lo, hi } = realSize(n);
  for (let x = -half; x <= half; x += 0.23) for (let y = lo[1] + 0.05; y < hi[1]; y += 0.17) for (const [a, b, c] of T) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue;
    low = Math.min(low, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return low;
}
const between = (blocks) => Math.min(...blocks.filter((q) => q[0][0] >= 0).map((q) => Math.min(...q.map((p) => p[0])))) - Math.max(...blocks.filter((q) => q[0][0] < 0).map((q) => Math.max(...q.map((p) => p[0]))));

test('the rock front leaves the whole width of its tunnel, and nothing hangs into it', { skip }, () => {
  for (const [n, wide, high] of [['rl-rock-12', 12, 5.6], ['rl-rock-8', 8, 5.6], ['rl-rock-4', 4, 4.1]]) { assert.ok(between(realBlocks(putReal(n, 0, 0))) >= wide - 0.1, n + ' ' + between(realBlocks(putReal(n, 0, 0)))); assert.ok(lowest(n, wide / 2 - 0.05) >= high, n + ' ' + lowest(n, wide / 2 - 0.05)); }
});
test('the blast gate stands open: 12 m or more between its posts and 5.5 m or more under it', { skip }, () => { assert.ok(between(realBlocks(putReal('rl-blastgate', 0, 0))) >= 12); assert.ok(lowest('rl-blastgate', 6.5) >= 5.5); });
test('the new pieces are closed, stand in the ground and use pictures the game has', { skip }, () => {
  for (const n of NEW) { assert.ok(n.length <= 15); const r = gaps(n), { lo } = realSize(n); assert.ok(!r.bad, n + ' ' + JSON.stringify(r.where)); assert.ok(lo[2] < -0.1 && lo[2] >= -0.45, n + ' foot ' + lo[2]); for (const { tex, c, uv } of faces(n)) { assert.ok(textureColour(tex), n + ' ' + tex); assert.ok([...c, ...uv].flat().every(Number.isFinite), n); } }
});
test('every new front and gate has its light, before it and within its size', { skip }, () => { for (const n of NEW) { const l = LAMPS[n], { lo, hi } = realSize(n); assert.ok(l && l.y > lo[1] && l.y < 0 && l.z < hi[2] && l.reach > 0, n); } });
// a gate seen from above: across the road at every metre, how wide is the widest free part
for (const name of ['searchpoint', 'blastgate']) test('gate ' + name + ': two tanks pass everywhere, also between the rows', { skip: !REAL.gates[name] && 'not in real-life.json yet' }, () => {
  const all = REAL.gates[name].items.flatMap(([m, x, y, yaw]) => realBlocks(putReal(m, x, y, yaw))).map((q) => ({ x: [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0]))], y: [Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))] }));
  for (let x = -16; x <= 24; x++) { const near = all.filter((q) => q.x[0] < x + 1 && q.x[1] > x - 1).map((q) => q.y).sort((a, b) => a[0] - b[0]); let edge = -14, wide = 0; for (const [a, b] of near) { wide = Math.max(wide, a - edge); edge = Math.max(edge, b); } wide = Math.max(wide, 14 - edge); assert.ok(wide >= 12, name + ' at ' + x + ': ' + wide.toFixed(1) + ' m'); }
  const up = all.filter((q) => q.y[0] > 0), down = all.filter((q) => q.y[1] < 0); assert.equal(up.length + down.length, all.length, 'something stands in the middle of the road');
  for (const a of up) for (const b of down) { const g = Math.hypot(Math.max(0, a.x[0] - b.x[1], b.x[0] - a.x[1]), a.y[0] - b.y[1]); assert.ok(g >= 12, name + ': ' + g.toFixed(1) + ' m between two sides'); }
});
test('the new base yards use known pieces, know where to stand and bring no guns', () => {
  for (const name of ['cementworks', 'salvage']) { const B = REAL.bases[name]; assert.ok(B?.says, name); for (const [m, at] of B.items) { assert.ok(REAL_PIECES[m], m); assert.ok(['Power_Plant', 'Barracks', 'Refinery', 'War_Factory', 'back', 'tunnel', 'gate'].includes(at), at); assert.ok(!faces(m).some(({ tex }) => /l01-brick/.test(tex)), m + ' has the brick picture of one mission'); assert.ok(!/aagun|fieldgun|mgnest|missile|obelisk|rockets|pillbox/.test(m), m); } }
});
test('no two things of a new gate stand in each other', () => {
  for (const name of ['searchpoint', 'blastgate']) { const b = (REAL.gates[name]?.items ?? []).filter(([m]) => REAL_PIECES[m]).map(([m, x, y, yaw]) => [m, realBox(putReal(m, x, y, yaw))]); b.forEach(([m, p], i) => b.slice(i + 1).forEach(([n, q]) => assert.ok(!(p[0] < q[1] - 0.05 && p[1] > q[0] + 0.05 && p[2] < q[3] - 0.05 && p[3] > q[2] + 0.05), name + ': ' + m + ' in ' + n))); }
});
