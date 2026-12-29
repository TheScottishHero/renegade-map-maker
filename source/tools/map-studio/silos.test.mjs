// the Tiberium silos: each team its own colour, the same cover for both, called by the words people use
import test from 'node:test'; import assert from 'node:assert/strict';
import { wished } from './structures.mjs'; import { yardOf } from './realism.mjs';
import { teamLook, dressFor } from '../renegade-builder/finishes.mjs'; import { realSize } from '../renegade-builder/real-pieces.mjs'; import { LAMPS } from '../renegade-builder/effects.mjs';
test('GDI in the west keeps the gold silo, Nod in the east gets the red one, also under snow', () => {
  const d = { extra_models: [{ model: 'rl-tibsilo', at: [-250, 5] }, { model: 'rl-tibsilo', at: [250, 5] }, { model: 'rs-tibsilo', at: [250, 9] }, { model: 'rl-silo', at: [250, 40] }] };
  assert.equal(teamLook(d), 2); assert.deepEqual(d.extra_models.map((m) => m.model), ['rl-tibsilo', 'rl-tibsilonod', 'rs-tibsilonod', 'rl-silo']); assert.equal(teamLook(d), 0);
});
test('both silos are the same size with the same solid parts and light', () => { assert.deepEqual(realSize('rl-tibsilo'), realSize('rl-tibsilonod')); assert.deepEqual(LAMPS['rl-tibsilo'], LAMPS['rl-tibsilonod']); });
test('a silo is a Tiberium silo, unless it is one of a farm or of cement', () => {
  for (const w of ['a desert canyon with silos', 'snow map with a tiberium silo in each base', 'tiberium storage by the refinery']) assert.ok(wished(w).includes('tiberium silo'), w);
  for (const w of ['a farm with a silo', 'a grain silo by the road', 'cement silos in a town', 'a desert canyon', 'a map without silos']) assert.ok(!wished(w).includes('tiberium silo'), w);
  const brief = { wish: 'a desert canyon with silos', cards: {} }; assert.ok(!yardOf('poweryard', brief).some(([m]) => m === 'rl-silo'));
});
test('no sand, snow or moss hides the colours of a silo', () => { for (const look of ['desert', 'snow', 'grass']) { const d = { extra_models: [-40, 40].map((x) => ({ model: 'rl-tibsilo', real: true, at: [x, 3] })) }; dressFor(d, look); assert.ok(d.extra_models.every((m) => m.model === 'rl-tibsilo'), look); } });
