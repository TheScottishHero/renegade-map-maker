// bunkers.test.mjs (7 Dec 2026, the owner: "any of these on other maps"): bunkers lifted from online and mission maps are walked into on foot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { walkIn, solidTris } from './walk-in.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
for (const [from, model] of [['C&C_FIELD', 'field-bunker'], ['C&C_MESA', 'mesa-bunker'], ['C&C_CANYON', 'canyon-gdibunk'], ['C&C_CANYON', 'canyon-nodbunk'], ['M03', 'm03-bunker']]) {
  test(model + ': loads, walk in on foot, no drop-in trap', () => {
    const r = loadMissionModels([{ from, model, at: [0, 0], solid: true }], gameData), p = r.placements[0];
    const w = walkIn(solidTris(r.files.find((f) => f.name.toLowerCase() === model + '.w3d').data), p.anchor[2] + p.sink);
    assert.ok(w.insideM2 >= 20 && w.insideM2 >= 0.7 * w.floorM2, JSON.stringify(w));
    assert.equal(w.trapM2, 0, JSON.stringify(w));
  });
}
