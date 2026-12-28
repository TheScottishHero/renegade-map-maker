// base-pieces.test.mjs (7 Dec 2026): our concrete pieces load like any other building, stop players, and the deck can be walked up.
import { isReal, realSize } from './real-pieces.mjs';
import test from 'node:test';
import { UNDER_PIECES } from './underground.mjs';
import { VAULT_PIECES } from './vault-pieces.mjs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { PIECES } from './base-pieces.mjs';
import { KINDS } from './landmarks.mjs';
import { walkIn, solidTris } from './walk-in.mjs';

const load = (model) => {
  const r = loadMissionModels([{ from: /^town/.test(model) ? 'M07' : 'M01', model, at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  return { p: r.placements[0], tris: solidTris(r.files.find((f) => f.name.toLowerCase() === model + '.w3d').data) };
};
const normal = ([a, b, c]) => { const u = a.map((v, i) => b[i] - v), w = a.map((v, i) => c[i] - v); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };

// not built round their middle, on purpose: the hall floor is a skin laid over rock (its lowest layer 7 cm up, so the two never flicker), and the
// panel bank hangs on a wall, so its front is at 0
const LAID = { 'hall-floor': [2, 0.07], 'panel-bank': [1, -0.01] };
for (const [model, [axis, at]] of Object.entries(LAID)) test(model + ': loads solid and starts at its own face', () => {
  const { tris } = load(model);
  assert.ok(tris.length >= 8); assert.ok(Math.abs(Math.min(...tris.flat().map((v) => v[axis])) - at) < 0.02);
});

// 27 Dec: a crashed ship's nose is longer than its tail and a bent rib leans over, so their middle is not their origin. Every place gives them anchor 0,0,0:
// they must then stand exactly where they were drawn, foot on the ground
const OWN_ORIGIN = ['crashed-ship', 'hull-shard', 'hull-rib', 'dam-lake'];   // the dam has its lake behind it, so its middle is not its origin either
for (const model of OWN_ORIGIN) test(model + ': loads solid, stands on its foot, and is always placed by its own origin', () => {
  const { tris } = load(model); assert.ok(tris.length >= 8); assert.ok(Math.abs(Math.min(...tris.flat().map((v) => v[2]))) < 0.31);
  const used = KINDS[model === 'dam-lake' ? 'dam' : 'crashed ship'].make({}).pieces.filter((p) => p.model === model); assert.ok(used.length); for (const p of used) assert.deepEqual(p.anchor, [0, 0, 0]);
});

// a bridge is measured from its deck: the deck lies on the bank at height 0, its legs go down through the water into the bed (at least 4 m), so it can neither float nor stick up
const DECKED = { 'lake-bridge': -4.6, 'lake-walk': -4.8, 'stream-bridge': -3.4, 'lake-hall': -0.05, 'lake-house': -0.6, 'lake-barn': -0.35 };
for (const [model, foot] of Object.entries(DECKED)) test(model + ': loads solid, its foot where the lake place reckons with it, always placed by its own origin', () => {
  const { tris } = load(model), v = tris.flat(); assert.ok(tris.length >= 8); assert.ok(Math.abs(Math.min(...v.map((p) => p[2])) - foot) < 0.02);
  for (const a of [0, 1]) assert.ok(Math.abs(Math.min(...v.map((p) => p[a])) + Math.max(...v.map((p) => p[a]))) < 1.2, 'not centred');
  const used = KINDS['waterfall lake'].make({}).pieces.filter((p) => p.model === model); assert.ok(used.length); for (const p of used) assert.deepEqual(p.anchor, [0, 0, 0]);
});

for (const model of Object.keys(PIECES).filter((m) => !DECKED[m] && DECKED[m] !== 0 && !UNDER_PIECES[m] && !VAULT_PIECES[m] && !m.startsWith('sh-') && !LAID[m] && !OWN_ORIGIN.includes(m) && !isReal(m))) {   // underground pieces keep their origin at ground level (underground.test.mjs, vaults.test.mjs)
  test(model + ': loads solid, stands on its foot, centred', () => {
    const { p, tris } = load(model);
    assert.ok(tris.length >= 8);
    assert.equal(+p.anchor[2].toFixed(2), 0);
    assert.ok(Math.abs(p.anchor[0]) < 1 && Math.abs(p.anchor[1]) < 0.1, JSON.stringify(p.anchor));
  });
}

// real-life pieces go up to 45 cm into the ground, so none hovers on a slope. Where the file's foot and middle are must be exactly what putReal() reckons with
for (const model of Object.keys(PIECES).filter(isReal)) test(model + ': loads solid, its foot in the ground, its middle where the placer thinks', () => {
  const { p, tris } = load(model), { lo, hi } = realSize(model);
  assert.ok(tris.length >= 8); assert.ok(lo[2] <= 0 && lo[2] >= -0.45, 'foot ' + lo[2]);
  [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]].forEach((v, i) => assert.ok(Math.abs(p.anchor[i] - v) < 0.02, i + ': ' + p.anchor + ' against ' + v));
});

test('wall faces look outwards', () => {
  const { tris } = load('wall-high');
  for (const t of tris) {
    const n = normal(t), mid = [0, 1, 2].map((a) => (t[0][a] + t[1][a] + t[2][a]) / 3);
    assert.ok(n[0] * mid[0] + n[1] * mid[1] + n[2] * (mid[2] - 3) > 0, JSON.stringify(t));
  }
});

test('the gateway opening is 8 m wide and over 5 m high', () => {
  const { tris } = load('wall-gate');
  assert.ok(!tris.some((t) => t.every((v) => Math.abs(v[0]) < 3.9 && v[2] < 5.4)));
});

test('the deck is walked up the ramp, 3 m above the ground', () => {
  const { tris } = load('deck-ramp');
  const lifted = walkIn([...tris, [[2, -2, 6], [6, -2, 6], [6, 2, 6]], [[2, -2, 6], [6, 2, 6], [2, 2, 6]]], 0);   // a test roof so the walker counts the deck
  assert.ok(Math.abs(lifted.highest - 3) < 0.1, JSON.stringify(lifted));
});

test('the pond wall closes all round and is too high to step over', () => {
  const { tris } = load('water-fence');
  const up = walkIn(tris, 0);
  assert.ok(up.insideM2 === 0 || up.highest - up.ground < 1, JSON.stringify(up));
  for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; assert.ok(tris.some((t) => t.some((v) => Math.hypot(v[0] - 21 * Math.cos(a), v[1] - 21 * Math.sin(a)) < 2.5 && v[2] > 1.3)), 'gap at ' + i); }
});

test('the entrance is an arch that stands above the wall and in line with it', () => {
  const v = load('wall-gate').tris.flat(), top = (list) => Math.max(...list.map((p) => p[2]));
  assert.ok(top(v) >= top(load('wall-short').tris.flat()) + 2.5);
  assert.deepEqual([Math.min(...v.map((p) => p[1])), Math.max(...v.map((p) => p[1]))], [-0.5, 0.5]);
});
