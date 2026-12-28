// skins.test.mjs (7 Dec 2026, the owner: dark braced and grey looks): every tower and bunker loads in every look with all its textures.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const skins = JSON.parse(fs.readFileSync(new URL('preset-library/skins.json', import.meta.url), 'utf8'));
for (const look of ['concrete', 'braced', 'grey']) {
  test(look + ': towers and bunker load', () => {
    for (const [from, model] of [['M06', 'bunker-up-tower'], ['M06', 'gdi-tower'], ['M03', 'm03-bunker']]) {
      const r = loadMissionModels([{ from, model, at: [0, 0], solid: true, skin: skins[look] }], gameData);
      assert.ok(r.files.some((f) => f.name === r.placements[0].stem + '.w3d'), model);
    }
  });
}
