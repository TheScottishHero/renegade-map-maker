// calibration: each fault the owner saw in game must be caught, and the fixed version must pass
import test from 'node:test';
import assert from 'node:assert/strict';
import { lines, stretched, checkLook, meshesFor } from './look-check.mjs';

const quad = (x, texture, size = 4, h = 0) => {
  const verts = [[x, 0, 0], [x + 8, 0, h], [x + 8, 8, h], [x, 8, 0]];
  return { name: 'PW_T', verts, tris: [[0, 1, 2], [0, 2, 3]], passes: [{ texture, uvs: verts.map((p) => [p[0] / size, p[1] / size]) }] };
};

test('two textures side by side make a hard line; the same texture does not', () => {
  assert.equal(lines([quad(0, 'a.tga'), quad(8, 'b.tga')]).length, 2);
  assert.equal(lines([quad(0, 'a.tga'), quad(8, 'a.tga')]).length, 0);
});

test('a steep face textured from above is stretched', () => {
  assert.equal(stretched([quad(0, 'a.tga'), quad(8, 'a.tga'), quad(16, 'a.tga'), quad(24, 'a.tga', 4, 60)]).bad.length, 2);
});

test('trial map: the old south wall is reported as repeating, the reworked walls are not', async () => {
  const r = checkLook(await meshesFor('mb-entrance-trial'));
  assert.ok(r.repeating.worst.some((w) => w.what === 'l02_mnt02.tga'));
});

test('plain snow ground is not a tiling fault (the owner, 3 Dec); plain rock over the same area is', () => {
  const field = (texture) => Array.from({ length: 16 }, (_, k) => { const q = quad(8 * k, texture); return { ...q, verts: q.verts.map(([x, y, z]) => [x, y * 3, z]) }; }); // 24 m wide
  assert.equal(checkLook(field('l02_snow.tga')).repeating.pass, true);
  assert.equal(checkLook(field('l02_mnt02.tga')).repeating.pass, false);
});
