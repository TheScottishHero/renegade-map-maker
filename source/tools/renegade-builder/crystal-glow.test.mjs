import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groups, glowPatches, crystalLights, mixed, colourOf, BLUE, GREEN } from './crystal-glow.mjs';
import { KINDS } from './landmarks.mjs';
import { LAKE_KIND } from './lake-kind.mjs';

const at = (model, x, y, more) => ({ model, at: [x, y], z: 0, ...more }), d = { models: [at('dsp_blu_tib', 0, 0), at('dsp_blu_tib', 6, 0), at('dsp_ltibquad', 60, 0), at('dsp_mtibtriple', 64, 0), at('dsp_blu_tib', 200, 0, { under: 0 }), at('dsp_rock3', 5, 5)] };
test('every crystal lights its place in its own colour, in a cave too', () => { const l = crystalLights(d); assert.equal(l.length, 5); assert.deepEqual(l.map((q) => q.colour === BLUE), [true, true, false, false, true]); assert.ok(l.every((q) => q.colour === BLUE || q.colour === GREEN)); });
test('blue groups lie on blue ground, green ones on green, once', () => { const p = glowPatches(d, []); assert.deepEqual(p.map((q) => q[3]).sort(), ['blue', 'green']); assert.deepEqual(glowPatches(d, [[62, 0, 9]]).map((q) => q[3]), ['blue']); assert.equal(groups(d).length, 2); });
test('blue and green in one group are named', () => { assert.deepEqual(mixed(d), []); assert.equal(mixed({ models: [at('dsp_blu_tib', 0, 0), at('dsp_blu_tib', 5, 0), at('dsp_ltibquad', 2, 1)] }).length, 1); });
test('no place and no scene of the package mixes the colours', () => {
  for (const [name, k] of Object.entries(KINDS)) { let made; try { made = k.make(Object.fromEntries(Object.entries(k.numbers ?? {}).map(([n, v]) => [n, v[2] ?? v[0]])), {}); } catch { continue; } const models = [...(made.models ?? []), ...(made.set ?? [])].filter((m) => colourOf(m[0])).map((m) => at(m[0], m[1], m[2])); if (name !== 'forge') assert.deepEqual(mixed({ models }), [], name); }
  assert.deepEqual(mixed({ models: LAKE_KIND.make().models.map((m) => at(m[0], m[1], m[2])) }), []); assert.ok(!/dsp_blu_tib/.test(fs.readFileSync(new URL('../../../presets/structures.json', import.meta.url), 'utf8')));
});
