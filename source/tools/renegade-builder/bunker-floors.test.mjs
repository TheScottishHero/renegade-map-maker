// bunker-floors.test.mjs: whatever the stack of floors, every room can be walked to and back, with nothing to get stuck in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels } from './mission-models.mjs';
import { solidTris, walkIn } from './walk-in.mjs';
import { levelsHoles, levelsProps, pieceName, roomsOf, floorOf, isNorth, ROOMS } from './bunker-floors.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));

for (const rooms of [['lab'], ['control', 'lab'], ['control', 'barracks', 'lab']]) {
  test(rooms.length + ' floors: every room walkable there and back', () => {
    const name = pieceName(rooms);
    const lib = loadMissionModels([{ from: 'M01', model: name, at: [0, 0], z: 0, anchor: [0, 0, 0], solid: true }], gameData);
    const r = walkIn(solidTris(lib.files.find((f) => f.name.toLowerCase() === name + '.w3d').data), 0, [], levelsHoles(name));
    rooms.forEach((room, i) => {
      const k = i + 1, north = isNorth(k);
      const reached = r.inside.filter(([, y, z]) => (north ? y > 14 : y < -4) && Math.abs(z - floorOf(k)) < 0.1).length * 0.09;
      assert.ok(reached > 150, room + ' on floor ' + k + ' reached ' + reached.toFixed(0) + ' m2');
    });
    assert.equal(r.trapM2, 0, 'traps at ' + r.trapAt);
  });
}

test('names go both ways and bad ones are refused', () => {
  assert.deepEqual(roomsOf('lv-cbl'), ['control', 'barracks', 'lab']);
  assert.equal(roomsOf('lv-zz'), null);
  assert.throws(() => pieceName(['lab', 'lab', 'lab', 'lab']));
  assert.throws(() => pieceName(['kitchen']));
});

test('furniture stays inside its own room', () => {
  for (const room of Object.keys(ROOMS)) for (const p of levelsProps([room, room])) {
    assert.ok(Math.abs(p.at[0]) <= 7.7 && (p.at[1] > 13.4 ? p.at[1] <= 27.2 : p.at[1] >= -17.2 && p.at[1] < -3.4), room + ' ' + p.model + ' at ' + p.at);
  }
});
