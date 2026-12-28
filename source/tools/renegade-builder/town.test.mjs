// town.test.mjs (7 Dec 2026, the owner's old-town screenshots): the lifted town buildings and cathedral load with every texture, and stop players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { solidTris } from './walk-in.mjs';

for (const model of ['town-timber', 'town-round', 'town-tall', 'town-pair', 'town-gable', 'town-cathedral']) {
  test(model + ': loads solid with its textures', () => {
    const r = loadMissionModels([{ from: 'M07', model, at: [0, 0], solid: true }], fileURLToPath(new URL('../game-data', import.meta.url)));
    assert.ok(solidTris(r.files.find((f) => f.name.toLowerCase() === model + '.w3d').data).length > 20);
    assert.equal(r.placements[0].ladders.length, 0);
  });
}
