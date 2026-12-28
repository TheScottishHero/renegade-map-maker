// mission-ladders.test.mjs (7 Dec 2026): barns and churches keep their climbable ladders wherever they are placed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels, missionLadders } from './mission-models.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const place = (model, yaw) => missionLadders(loadMissionModels([{ from: 'M01', model, at: [100, 50], yaw }], gameData).placements, { height: () => 2 });

test('barn and church each bring one ladder, bottom straight under top, inside the placed building, at every turn', () => {
  for (const model of ['barn001', 'l01-church02']) for (const yaw of [0, 1, 2, 3]) {
    const L = place(model, yaw), b = L.find((x) => x.preset === 959), t = L.find((x) => x.preset === 960);
    assert.equal(L.length, 2, model);
    assert.ok(Math.hypot(b.transform[3] - t.transform[3], b.transform[7] - t.transform[7]) < 1, model);
    assert.ok(t.transform[11] - b.transform[11] > 1.4, model);
    assert.ok(Math.hypot(b.transform[3] - 100, b.transform[7] - 50) < 16 && b.transform[11] >= 1.9, model + ' ' + b.transform);
  }
});
test('a house without ladders gets none', () => assert.equal(place('l01-f_house', 0).length, 0));
