// mission-shells.test.mjs (7 Dec 2026): every mission building placed on a map has walls to see from outside.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadMissionModels, SHELLS } from './mission-models.mjs';
import { listMeshes } from './w3d-move.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const load = (from, model) => loadMissionModels([{ from, model, at: [0, 0] }], gameData);

test('house, barn, cabin and church carry their outside shell, without moving the inside', () => {
  for (const model of Object.keys(SHELLS)) {
    const r = load('M01', model), p = r.placements[0];
    const inside = listMeshes(fs.readFileSync(gameData + '/mixes/M01__Data/' + model + '.w3d'));
    assert.ok(p.meshes.length > inside.length + 4, model + ' ' + p.meshes.length);
    assert.equal(p.anchor[2], Math.min(...inside.map((m) => m.min[2])), model);
  }
});
test('the military hut, which has no shell, is drawn from both sides', () => {
  const r = load('M03', 'q_hut002'), data = r.files.find((f) => f.name === 'q_hut002.w3d').data;
  for (const m of listMeshes(data)) for (let p = m.ds; p + 8 <= m.de; p += 8 + (data.readUInt32LE(p + 4) & 0x7fffffff)) if (data.readUInt32LE(p) === 0x1f) assert.ok(data.readUInt32LE(p + 12) & 0x2000, m.name);
});

test('no side of a placed mission building can be looked through; the church inside alone can', async () => {
  const { triangles, seeThrough } = await import('./see-through.mjs');
  for (const [from, model] of [['M01', 'barn001'], ['M01', 'cabin001'], ['M03', 'q_hut002']]) {
    const data = load(from, model).files.find((f) => f.name.toLowerCase() === model + '.w3d').data;
    assert.ok(Math.max(...Object.values(seeThrough(triangles(data), 1))) <= 3, model);
  }
  const bare = triangles(fs.readFileSync(gameData + '/mixes/M01__Data/l01-church02.w3d'));
  assert.ok(Math.max(...Object.values(seeThrough(bare, 1))) > 20);
});
