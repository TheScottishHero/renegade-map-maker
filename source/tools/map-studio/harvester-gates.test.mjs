// the harvester's own gate: asked for by the words people use, kept when a small AI shortens the wish, and refused by the check when a harvester could not get through
import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from './expand.mjs';
import { harvesterWaysIn, tankWaysIn, wantsHarvesterGates, wantsTankGates, wantsTeleporters, waysIn, forSoldiers } from './teleport-words.mjs';
import { placeHarvesterGates } from './harvester-gates.mjs';
import { RULE, drivenLines, hasHarvesterGates, pathData, roadsFor } from '../renegade-builder/harvester-gate.mjs';

test('the words that ask for a harvester gate, and those that do not', () => {
  for (const w of ['a snow map with a harvester gate', 'teleporters for the harvesters', 'a gate for harvesters', 'a desert with harvester gates to the north']) { assert.ok(wantsHarvesterGates(w), w); assert.ok(!wantsTankGates(w) && !wantsTeleporters(w), w); }
  for (const w of ['no harvester gates', 'lots of harvesters and a gate', 'a valley with teleporters', 'a desert with tank gates']) assert.ok(!wantsHarvesterGates(w), w);
  assert.deepEqual(harvesterWaysIn('a harvester gate with the field near the bridge'), { to: 'the bridge' }); assert.deepEqual(harvesterWaysIn('a desert with harvester teleporters from the base to the south side'), { from: 'the base', to: 'the south side' });
});
test('three kinds in one wish keep their own places', () => {
  const w = 'A valley. Teleporters from the base to the middle. Tank gates from the front gate to the south side. Harvester gates to the north side';
  assert.deepEqual(waysIn(forSoldiers(w)), { from: 'the base', to: 'the middle' }); assert.deepEqual(tankWaysIn(w), { from: 'the front gate', to: 'the south side' }); assert.deepEqual(harvesterWaysIn(w), { to: 'the north side' });
  const b = expand('a green valley with gates', { gates: w }); assert.deepEqual(b.harvesterGates, { to: 'the north side' }); assert.deepEqual(b.teleporters, { from: 'the base', to: 'the middle' });
  assert.equal(expand('a valley with teleporters', { gates: 'a valley' }).teleporters, undefined, 'the AI adds no gates the person did not ask for');
});
test('a map without such a gate gets no path data, and one without room says why', () => {
  const d = { extent: { x: 360, y: 220 }, terrain: { flat: [] }, extra_models: [] }; assert.ok(!hasHarvesterGates(d)); assert.equal(pathData(d, () => 0), null);
  const r = placeHarvesterGates(d); assert.equal(r.report.made, 0); assert.match(r.report.why, /streets/); assert.equal(RULE.guns, 2); assert.equal(typeof drivenLines, 'function'); assert.equal(typeof roadsFor, 'function');
});
