import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const design = JSON.parse(readFileSync(new URL('./designs/water-center-block.design.json', import.meta.url), 'utf8'));

test('water-center block stays compact with mirrored bases around shallow central water', () => {
  assert.deepEqual(design.extent, { x: 180, y: 120 });
  assert.equal(design.water.texture, 'water_texture.tga');
  assert.equal(design.water.half_x, 24);
  assert.equal(design.water.z, -2);
  assert.equal(design.floor.z, -5);
  assert.equal(design.base.mirror, true);
  assert.ok(Math.abs(design.base.shapes[0].c[0]) > design.water.half_x);
  assert.equal(design.bridge.x_end, design.water.half_x);
  assert.equal(design.bridge.crest_z, 18);
  assert.equal(design.tunnels.length, 0);
});
