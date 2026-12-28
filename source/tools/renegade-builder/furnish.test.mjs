// furnish.test.mjs: rooms make sense (TV opposite the couch, nothing outside the floor or in the doorway) and places hold only what belongs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, sizeOf, SETS, roomFor } from './furnish.mjs';
import { belonging } from './compose.mjs';

const floor = [], doors = [];
for (let i = 0; i <= 33; i++) for (let j = 0; j <= 20; j++) floor.push([i * 0.3, j * 0.3]);
for (let i = 14; i <= 18; i++) doors.push([i * 0.3, 6]);

test('a house gets couch, table and TV in a line, clear of the door', () => {
  const placed = arrange(floor, doors, SETS.rooms.house.items, sizeOf);
  const one = (m) => placed.find((p) => p.model === m);
  const couch = one('dsp_couch'), tv = one('dsp_tvmonitor');
  assert.ok(couch && tv && one('dsp_cofeetable'));
  assert.ok(Math.abs(Math.hypot(tv.at[0] - couch.at[0], tv.at[1] - couch.at[1]) - 3) < 0.5);
  for (const p of placed) assert.ok(p.at[0] >= -0.2 && p.at[0] <= 10.1 && p.at[1] >= -0.2 && p.at[1] <= 6.2 && doors.every((d) => Math.hypot(p.at[0] - d[0], p.at[1] - d[1]) >= 1.3), p.model);
});

test('the room is chosen from what the building is', () => {
  assert.equal(roomFor('stone house with shingled roof'), 'house');
  assert.equal(roomFor('red wooden shed'), 'barn');
});

test('a farm holds farm things and no loose fragments', () => {
  const objects = { a: { title: 'red wooden shed' }, b: { title: 'GDI Tower' }, c: { title: 'roof fragment with shingled texture' } };
  assert.deepEqual(Object.keys(belonging('farm yard', objects)), ['a']);
});
