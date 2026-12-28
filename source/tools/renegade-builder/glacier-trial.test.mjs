import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { designFromRecipe, readRecipe } from './map-recipe.mjs';

const recipe = JSON.parse(readFileSync(new URL('./recipes/glacier-trial.json', import.meta.url), 'utf8'));
test('repair bays default off and trial placements are stock-only, mirrored and balanced', () => {
  assert.equal(readRecipe({ name: 'repair-off' }).features.repairBays, false);
  const d = designFromRecipe(recipe);
  assert.equal(d.repairBayTrial.default, false);
  assert.deepEqual(d.repairBayTrial.bays.map(b => b.model), ['mgrep_ag_1', 'mnrep_ag_1']);
  assert.deepEqual(d.repairBayTrial.bays[1].at, [-d.repairBayTrial.bays[0].at[0], d.repairBayTrial.bays[0].at[1]]);
  assert.equal(d.repairBayTrial.repairPerSecond, 40);
  assert.equal(d.repairBayTrial.health, 500);
  assert.equal(d.repairBayTrial.shield, 0);
  assert.match(d.repairBayTrial.source, /STOCK Glacier/);
  assert.equal(d.props.filter(p => /^REPAIR_/.test(p.group)).length, 2);
});
test('unknown features and enabled-by-default repair bays are rejected', () => {
  assert.throws(() => readRecipe({ name: 'bad-feature', features: { silo: true } }), /unknown feature/);
  assert.throws(() => readRecipe({ name: 'bad-default', features: { repairBays: true } }), /false or/);
});
