import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tunnelMaterials } from './network-map.mjs';
import { networkMeshes } from './network-map.mjs';
import { designFromRecipe, readRecipe } from './map-recipe.mjs';

test('brick, metal and wood select four catalogue-backed real DDS materials', () => {
  const expected = {
    brick: ['l01-brick.dds', 'l05_gravel.dds', 'hnd_cmnt.dds', 'l01-brick02.dds'],
    metal: ['l01-metal-dark.dds', 'cht_cplateflr.dds', 'atr_metal02.dds', 'atr_wall.dds'],
    wood: ['l01-woodplanks.dds', 'l05_wood01.dds', 'l05_wood03.dds', 'l05_wood02.dds'],
  };
  for (const [set, names] of Object.entries(expected)) {
    const actual = tunnelMaterials(set);
    assert.deepEqual(Object.keys(actual), ['wall', 'floor', 'ceiling', 'doorway']);
    assert.deepEqual(Object.values(actual), names);
    assert.ok(Object.values(actual).every(name => name.endsWith('.dds')));
  }
});

test('existing tunnel materials remain default and unknown sets fail closed', () => {
  assert.equal(tunnelMaterials(undefined), null);
  assert.throws(() => tunnelMaterials('snow'), /unknown tunnel material set/);
});

test('the brick test recipe reaches generated tunnel meshes', () => {
  const recipe = JSON.parse(readFileSync(new URL('./recipes/tunnel-looks-brick.json', import.meta.url), 'utf8'));
  const design = designFromRecipe(readRecipe(recipe));
  const textures = new Set(networkMeshes(design).flatMap(mesh => mesh.passes.map(pass => pass.texture)));
  for (const texture of Object.values(tunnelMaterials('brick'))) assert.ok(textures.has(texture), `${texture} missing from generated meshes`);
});
