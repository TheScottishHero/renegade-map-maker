import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldFor, fields, zoneCentre, harvestArea, fieldProblems } from './tiberium.mjs';

const refineries = [{ key: 'GDI_Refinery', at: [-300, -20] }, { key: 'Nod_Refinery', at: [300, -20] }];

test('one field is shared by both sides', () => {
  const d = { tiberium: [1, 2, 0] };
  assert.deepEqual(fields(d), [[1, 2, 0]]);
  assert.deepEqual(fieldFor(d, 'Nod_Refinery'), [1, 2, 0]);
});

test('each side can have its own field, mirrored or placed on its own', () => {
  assert.deepEqual(fields({ tiberium: [-236, -50, 0], tiberium_mirror: true }), [[-236, -50, 0], [236, -50, 0]]);
  const d = { tiberium: [-236, -50, 0], tiberium_nod: [250, 40, 0] };
  assert.deepEqual(fieldFor(d, 'GDI_Refinery'), [-236, -50, 0]);
  assert.deepEqual(fieldFor(d, 'Nod_Refinery'), [250, 40, 0]);
  assert.deepEqual(fieldFor(d, 'Hand_of_Nod'), [250, 40, 0]);
});

test('the quarter the harvester drives to is centred on the crystals', () => {
  const a = harvestArea(zoneCentre([-236, -50, 0]));
  assert.ok(Math.abs((a.min[0] + a.max[0]) / 2 + 236) < 1e-6 && Math.abs((a.min[1] + a.max[1]) / 2 + 50) < 1e-6);
  assert.ok(Math.hypot((a.max[0] - a.min[0]) / 2, (a.max[1] - a.min[1]) / 2) < 13, 'corners inside a 13 m field');
});

test('a field too small to hold every harvester stop is a problem', () => {
  assert.match(fieldProblems({ tiberium: [-236, -50, 0], tiberium_radius: 10, harvest_offset: 6 }, refineries).join(), /stop outside the field.*at least 13 m/);
});

test('good fields have no problems; a field nearer the wrong refinery or a route ending outside it does', () => {
  assert.deepEqual(fieldProblems({ tiberium: [-236, -50, 0], tiberium_mirror: true, tiberium_radius: 13, harvest_offset: 6 }, refineries), []);
  assert.match(fieldProblems({ tiberium: [-236, -50, 0], tiberium_nod: [-250, 20, 0] }, refineries).join(), /GDI_Refinery would use the NOD field/);
  assert.match(fieldProblems({ tiberium: [-236, -50, 0], tiberium_radius: 13, harvest_offset: 20 }, refineries).join(), /ends outside the field/);
});
