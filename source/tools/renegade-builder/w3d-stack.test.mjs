// w3d-stack.test.mjs (7 Dec 2026): the bunker head keeps its shape when moved onto the tower, and the tower roof is gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { solidTris } from './walk-in.mjs';

test('bunker stands centred on the tower deck, nothing of the old roof above it', () => {
  const r = loadMissionModels([{ from: 'M06', model: 'bunker-up-tower', at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url))), p = r.placements[0];
  const bunker = p.meshes.find((m) => m.name === 'BUNKER01'), tower = p.meshes.find((m) => m.name === 'GD_TOWER_EXT');
  for (const a of [0, 1]) assert.ok(Math.abs((bunker.min[a] + bunker.max[a]) - (tower.min[a] + tower.max[a])) < 0.1);
  assert.ok(Math.abs(bunker.min[2] - p.anchor[2] - 4.9) < 0.01);
  assert.ok(Math.abs(bunker.max[0] - bunker.min[0] - 6) < 0.1);
  const real = solidTris(r.files.find((f) => f.name.toLowerCase() === 'bunker-up-tower.w3d').data).filter((t) => new Set(t.map(String)).size === 3);
  assert.ok(Math.max(...real.flatMap((t) => t.map((v) => v[2]))) <= bunker.max[2] + 0.01);
});

test('moved collision tree: the face list is untouched and the top box holds every vertex', () => {
  const r = loadMissionModels([{ from: 'M06', model: 'bunker-up-tower', at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
  const data = r.files.find((f) => f.name.toLowerCase() === 'bunker-up-tower.w3d').data;
  const each = (s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = data.readUInt32LE(p), n = data.readUInt32LE(p + 4) & 0x7fffffff; fn(t, p + 8, p + 8 + n); p += 8 + n; } };
  let seen = 0;
  each(0, data.length, (t, s, e) => {
    let name = '', verts = [], ids = null, root = null, faces = 0;
    each(s, e, (u, a, b) => {
      if (u === 0x1f) name = data.toString('latin1', a + 8, a + 24).split('\0')[0];
      if (u === 2) for (let o = a; o + 12 <= b; o += 12) verts.push([0, 4, 8].map((k) => data.readFloatLE(o + k)));
      if (u === 0x20) faces = (b - a) / 32;
      if (u === 0x90) each(a, b, (v, c, d) => { if (v === 0x92) ids = Array.from({ length: (d - c) / 4 }, (_, i) => data.readUInt32LE(c + i * 4)); if (v === 0x93) root = [0, 4, 8, 12, 16, 20].map((k) => data.readFloatLE(c + k)); });
    });
    if (name !== 'BUNKER01' || !root) return;
    seen++;
    assert.ok(ids.every((i) => i < faces), 'face list damaged');
    assert.ok(verts.every((v) => v.every((x, k) => x >= root[k] - 0.01 && x <= root[k + 3] + 0.01)), JSON.stringify(root));
  });
  assert.equal(seen, 1);
});
