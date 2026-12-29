// new-themes.test.mjs (28 Dec 2026): autumn-moor and ash-land. Their ground is their own, its pictures exist and lie close together in colour,
// loose rocks match the cliffs, and plain words lead to them without taking maps from the older themes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, brief } from '../map-studio/expand.mjs';
import { kindsFor } from '../map-studio/realism.mjs';
import { GROUNDS, lookOf } from './themes.mjs';
import { FIT } from './theme-check.mjs';
import { apart, modelColour, textureColour } from './colour-of.mjs';

const NEW = ['autumn-moor', 'ash-land'];
const pictures = (id, time = 'day') => lookOf({ look: { theme: THEMES[id].look, ground: THEMES[id].ground, time } });

test('a new theme always gets its own ground, whatever the seed and the hour', () => {
  for (const id of NEW) for (const time of ['day', 'dusk', 'night']) for (const seed of [1, 2, 3, 7]) {
    const b = brief('two bases', { theme: id, time }); assert.equal(b.time, time);
    assert.ok(GROUNDS[b.look][THEMES[id].ground]); assert.equal(kindsFor(b, seed).ground, THEMES[id].ground);
  }
});
test('ground, path and cliff are near enough to blend and far enough to tell apart', () => {
  for (const id of NEW) {
    const p = pictures(id), c = (k) => { const v = textureColour(p[k]); assert.ok(v, id + ' ' + k); return v; };
    for (const k of ['dirt', 'rock']) { const n = apart(c('ground'), c(k)); assert.ok(n >= 12 && n <= 50, id + ' ' + k + ' ' + n); }
    for (const r of FIT.looks[THEMES[id].look].rocks) assert.ok(Math.min(apart(modelColour(r), c('ground')), apart(modelColour(r), c('rock'))) <= 45, id + ' ' + r);
  }
});
test('the ground differs from every other theme', () => {
  const ground = (id) => textureColour(pictures(id).ground);
  for (const id of NEW) for (const other of Object.keys(THEMES)) if (other !== id) assert.ok(apart(ground(id), ground(other)) >= 12, id + ' ' + other + ' ' + apart(ground(id), ground(other)));
});
test('plain words find the new themes, older wishes stay where they were', () => {
  const at = (w) => brief(w, {}).theme;
  for (const [w, id] of [['an autumn moor with a farm', 'autumn-moor'], ['heath and hills in November', 'autumn-moor'], ['a volcano by night', 'ash-land'], ['a black land of ash and lava', 'ash-land'],
    ['hourglass desert with an open canyon like volcano', 'desert-canyon'], ['a snowy pass', 'alpine-pass'], ['green farmland', 'green-valley'], ['a ruined city', 'night-city'], ['a waterfall lake in green hills', 'green-valley']]) assert.equal(at(w), id, w);
});
test('a volcano has no bank, town hall or city street, unless the person asks for one', () => {
  const b = brief('a volcano land with a crashed spaceship and sniper cliffs', { answers: { streets: 'one', outposts: 'city', gate: 'street' } });
  assert.notEqual(b.cards.streets.pick, 'one'); assert.notEqual(b.cards.outposts.pick, 'city'); assert.notEqual(b.cards.gate.pick, 'street'); assert.deepEqual(b.never.scenes, ['town']);
  assert.equal(brief('a volcano land with city streets', {}).cards.streets.pick, 'one'); assert.equal(brief('a ruined city', {}).never, undefined);
});
