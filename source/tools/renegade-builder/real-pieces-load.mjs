// real-pieces-load.mjs (28 Dec 2026): the loading test of the real-life pieces, a quarter of them for each of real-pieces-1.test.mjs to real-pieces-4.test.mjs. One file took over ten minutes.
// Real-life pieces go up to 45 cm into the ground, so none hovers on a slope. Where the file's foot and middle are must be exactly what putReal() reckons with.
import test from 'node:test'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
import { isReal, realSize } from './real-pieces.mjs'; import { loadMissionModels } from './mission-models.mjs'; import { PIECES } from './base-pieces.mjs'; import { solidTris } from './walk-in.mjs';
export const PARTS = 4, real = Object.keys(PIECES).filter(isReal), base = (m) => m.replace(/^r[a-z]-/, ''), names = [...new Set(real.map(base))];
// all colours of one object go to the same part: their shape is worked out once
export const share = (k) => { const mine = new Set(names.filter((_, i) => i % PARTS === k)); return real.filter((m) => mine.has(base(m))); };
export const run = (k) => { for (const model of share(k)) test(model + ': loads solid, its foot in the ground, its middle where the placer thinks', () => {
  const r = loadMissionModels([{ from: 'M01', model, at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url))), p = r.placements[0], tris = solidTris(r.files.find((f) => f.name.toLowerCase() === model + '.w3d').data), { lo, hi } = realSize(model);
  assert.ok(tris.length >= 8); assert.ok(lo[2] <= 0 && lo[2] >= -0.45, 'foot ' + lo[2]);
  [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]].forEach((v, i) => assert.ok(Math.abs(p.anchor[i] - v) < 0.02, i + ': ' + p.anchor + ' against ' + v));
}); };
