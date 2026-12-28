// ground-cut.test.mjs (7 Dec 2026, the owner: raised entrances; snow poking through house floors)
import test from 'node:test';
import assert from 'node:assert/strict';
import { subtract } from './ground-cut.mjs';
import { loadMissionModels, missionGroundCuts, missionObjects } from './mission-models.mjs';
import { fileURLToPath } from 'node:url';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const area = (t) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2;
const flat = { height: () => 0 };

test('the ground inside a floor triangle is removed and the rest is kept', () => {
  const ground = [[0, 0, 0], [8, 0, 0], [0, 8, 0]], floor = [[1, 1], [1, 3], [3, 1]];   // clockwise on purpose
  const left = subtract(ground, floor);
  assert.ok(Math.abs(left.reduce((s, t) => s + area(t), 0) - (32 - 2)) < 1e-6);
});

test('ground the floor does not touch is returned unchanged', () => {
  const ground = [[0, 0, 0], [4, 0, 0], [0, 4, 0]];
  assert.deepEqual(subtract(ground, [[10, 10], [12, 10], [10, 12]]), [ground]);
});

test('the cabin is sunk 0.4 m so its raised entrance floor is flush, and the snow under it is cut', () => {
  const { placements } = loadMissionModels([{ from: 'M01', model: 'cabin001', at: [0, 0], solid: true }], gameData);
  const bottom = Math.min(...missionObjects(placements, flat).map((o) => o.box.min[2]));
  assert.ok(Math.abs(bottom + 0.4) < 0.05, 'bottom ' + bottom);
  const cut = missionGroundCuts(placements).reduce((s, t) => s + area(t), 0);
  assert.ok(cut > 80, 'cut area ' + cut);   // 31 m2 lower floor + 68 m2 upper floor
});

test('a farmhouse stays at ground height and its floor area is cut so snow cannot show through', () => {
  const { placements } = loadMissionModels([{ from: 'M01', model: 'l01-f_house', at: [0, 0], solid: true }], gameData);
  assert.ok(Math.abs(Math.min(...missionObjects(placements, flat).map((o) => o.box.min[2]))) < 0.05);
  assert.ok(missionGroundCuts(placements).reduce((s, t) => s + area(t), 0) > 50);
});

test('no ground is cut under a floor that players would fall through', () => {
  const { placements } = loadMissionModels([{ from: 'M01', model: 'cabin001', at: [0, 0], solid: false }], gameData);
  const solid = loadMissionModels([{ from: 'M01', model: 'cabin001', at: [0, 0], solid: true }], gameData).placements;
  assert.ok(missionGroundCuts(placements).length <= missionGroundCuts(solid).length);
});

test('the church floor, 2 cm above the ground, is cut too', () => {
  const { placements } = loadMissionModels([{ from: 'M01', model: 'l01-church02', at: [0, 0], solid: false }], gameData);
  assert.ok(missionGroundCuts(placements).reduce((s, t) => s + area(t), 0) > 250);
});

// 28 Dec: the bent underside of a canal lock gate, 30 cm down in the ground, was split into triangles of which one came out facing up. It was taken for a
// floor and the ground over it was cut away: a strip of sky beside the lock
test('no object of our own makes a hole over a part of it that is buried in the ground', async () => {
  const { putReal, REAL_PIECES } = await import('./real-pieces.mjs');
  const names = ['rl-lockgate', 'rl-colossus', 'rl-icecore', 'rl-snowdoor', 'rl-avafence'].filter((n) => REAL_PIECES[n]);
  const { placements } = loadMissionModels(names.map((n, i) => putReal(n, i * 40, 0)), gameData);
  for (const p of placements) assert.equal(p.floors.length, 0, p.model + ' cuts the ground over its foot');
});
