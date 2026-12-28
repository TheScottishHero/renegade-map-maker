// bunker-tower.test.mjs (7 Dec 2026, the owner: towers with ladders inside, walls around them and an entrance). Both tower presets, each as
// one piece: a player walks in through the wall gap, into the tower, and climbs; the visible ladder and climb objects travel with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { walkIn, solidTris } from './walk-in.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const skins = JSON.parse(fs.readFileSync(new URL('preset-library/skins.json', import.meta.url), 'utf8'));
for (const id of ['bunker-tower', 'prison-tower', 'bunker-head-tower', 'bunker-head-tower-gdi', 'concrete-base', 'concrete-base-gdi']) {
  const preset = JSON.parse(fs.readFileSync(new URL(`preset-library/${id}.json`, import.meta.url), 'utf8'));
  const parts = preset.parts.map((h) => {
    const p = loadMissionModels([{ from: h.from, model: h.model, at: [0, 0], solid: true, skin: h.skin && skins[h.skin] }], gameData);
    const q = p.placements[0], data = p.files.find((f) => f.name.toLowerCase() === q.stem + '.w3d').data;
    const c = [1, 0, -1, 0][h.yaw], s = [0, 1, 0, -1][h.yaw];
    const move = (v) => [c * (v[0] - q.anchor[0]) - s * (v[1] - q.anchor[1]) + h.offset[0], s * (v[0] - q.anchor[0]) + c * (v[1] - q.anchor[1]) + h.offset[1], v[2] - q.anchor[2]];
    return { names: q.meshes.map((m) => m.name), tris: solidTris(data).map((t) => t.map(move)), ladders: q.ladders.map((l) => ({ preset: l.preset, at: move([l.transform[3], l.transform[7], l.transform[11]]) })) };
  });
  const tris = parts.flatMap((p) => p.tris), ladders = parts.flatMap((p) => p.ladders);

  test(id + ': a visible ladder, a ladder bottom and a ladder top', () => {
    assert.ok(parts.some((p) => p.names.some((n) => /LADD?E?R/i.test(n))), parts[0].names.join(' '));
    assert.deepEqual(ladders.map((l) => l.preset).sort(), [959, 960]);
  });

  test(id + ': walk in from outside the wall, into the tower and up the ladder', () => {
    const up = walkIn(tris, 0, ladders.map((l) => l.at));
    assert.ok(up.highest - up.ground > 4, JSON.stringify(up));
    assert.ok(up.trapM2 <= 2, JSON.stringify(up));
    const without = walkIn(tris, 0);
    assert.ok(without.highest - without.ground < 4, JSON.stringify(without));
  });
}

test('combined tower: open roof stands above the concrete body, one logo', () => {
  const m = loadMissionModels([{ from: 'M06', model: 'combo-tower', at: [0, 0], solid: true, skin: skins.concrete }], gameData);
  const q = m.placements[0], names = q.meshes.map((x) => x.name);
  for (const n of ['GD_TOWER_EXT', 'BUNKER01', 'GD_ROOF', 'GD_LOGO']) assert.ok(names.includes(n), names.join(' '));
});

test('towers are the unchanged open-roof tower from the 7 Dec screenshot, only the GDI badge swapped', () => {
  for (const id of ['bunker-tower', 'bunker-head-tower', 'bunker-head-tower-gdi', 'concrete-base', 'concrete-base-gdi']) {
    const part = JSON.parse(fs.readFileSync(new URL(`preset-library/${id}.json`, import.meta.url), 'utf8')).parts[0];
    assert.equal(part.model, 'gdi-tower', id);
    assert.equal(part.skin, id.endsWith('-gdi') ? 'gdi-logo' : undefined, id);
  }
});
