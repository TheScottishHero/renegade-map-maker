// the rule "use these over others" (guides/TEXTURES.md)
import test from 'node:test'; import assert from 'node:assert/strict'; import { BETTER, firstGrounds, kindsFor } from './realism.mjs'; import { groundOf } from './expand.mjs'; import { PACKS } from '../renegade-builder/texture-pack.mjs';
const pack = PACKS.renegadetextures.grounds;
test('with a pack here its better sets come first; the others take turns with the pictures of the game', () => {
  for (const look of Object.keys(pack)) { const got = firstGrounds({ look, wish: 'a map with two bases' }, pack), better = Object.keys(pack[look]).filter((g) => BETTER.has(g)), own = firstGrounds({ look, wish: '' }, {}); assert.deepEqual(got, better.length ? better : [...own, ...Object.keys(pack[look])], look); }
  assert.ok(BETTER.size); for (const g of BETTER) assert.ok(Object.values(pack).some((G) => G[g]), g);
});
test('the pictures of the game when the wish asks for them, or without a pack', () => {
  for (const wish of ['a desert with the old textures', "a desert with the game's own textures", 'a desert, no new textures', 'a desert with the original textures']) assert.ok(!firstGrounds({ look: 'desert', wish }, pack).includes('badlands'), wish);
  for (const wish of ['an old castle in a desert', 'a desert with the new textures', 'an old mine with good textures']) assert.ok(firstGrounds({ look: 'desert', wish }, pack).includes('badlands'), wish);
  assert.ok(firstGrounds({ look: 'desert', wish: 'a desert' }, {}).includes('red canyon'));
});
test('a ground named in the wish wins over the pack, and a land with its own ground keeps it', () => { assert.equal(groundOf('a desert like a red canyon', { look: 'desert' }), 'red canyon'); assert.equal(groundOf('a moor', { look: 'grass', ground: 'autumn moor' }), 'autumn moor'); assert.equal(kindsFor({ look: 'desert', ground: 'red canyon', wish: '' }, 3).ground, 'red canyon'); });
