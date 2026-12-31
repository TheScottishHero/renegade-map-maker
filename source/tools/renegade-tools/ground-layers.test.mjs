import test from 'node:test'; import assert from 'node:assert/strict';
import { OVER, fadesOf, joinLayers, overName, splitLayers } from './ground-layers.mjs';
const V = [[0, 0, 0], [4, 0, 0], [4, 4, 1], [0, 4, 1]], uv = V.map((p) => [p[0] / 8, p[1] / 8]), L = (texture, alpha, more) => ({ texture, uvs: uv, ...(alpha && { alpha }), ...more });
const mesh = (...passes) => ({ name: 'PW_FG0001', verts: V, tris: [[0, 1, 2], [0, 2, 3]], uvs: uv, passes, light: V.map(() => [1, 1, 1]) });
test('one fade for each mesh: that is all the game can draw', () => {
  const m = mesh(L('grass'), L('dirt', [0, 1, 0, 0]), L('rock', [0, 0, 0, 1]), L('rock', [1, 1, 1, 0.5])), s = splitLayers(m);
  assert.deepEqual(s.map((q) => q.name), ['PW_FG0001', 'O1_FG0001', 'O2_FG0001']); assert.ok(s.every((q) => fadesOf(q) <= 1)); assert.deepEqual(s.map((q) => q.sort), [undefined, 32, 31]);
  assert.equal(s[1].tris.length, 1, 'only where it is seen'); assert.ok(s.slice(1).every((q) => q.solid === false && q.over));
  const back = joinLayers(structuredClone(s)); assert.equal(back.length, 1); assert.deepEqual(back[0].passes.map((p) => p.alpha), m.passes.map((p) => p.alpha));
});
test('what the game can already draw stays one mesh', () => {
  for (const m of [mesh(L('a')), mesh(L('a'), L('b', [0, 1, 0, 1])), mesh(L('a'), L('b', null, { add: true }), L('c', null, { add: true }))]) assert.equal(splitLayers(m).length, 1);
  assert.equal(splitLayers(mesh(L('a'), L('b', null, { add: true }), L('c', [0, 1, 0, 1]))).length, 1);
  assert.equal(splitLayers(mesh(L('a'), L('glow', [0, 1, 0, 1], { add: true }))).length, 2);
  assert.equal(splitLayers(mesh(L('a'), L('b', [0, 1, 0, 1]), L('c', null, { add: true }))).length, 2);
});
test('no tool that draws a finished map takes a loose fade for a thing of its own', async () => {
  const { readFileSync } = await import('node:fs'), src = (f) => readFileSync(new URL('../renegade-builder/' + f, import.meta.url), 'utf8');
  assert.ok(OVER.test(overName('PW_FG0001', 1)) && !OVER.test('PW_FG0001')); assert.match(src('look.mjs'), /!OVER\.test\(m\.name\)/); assert.match(src('city-view.mjs'), /O\\d_/);
});
