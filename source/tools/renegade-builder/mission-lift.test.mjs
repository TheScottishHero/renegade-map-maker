// mission-lift.test.mjs (7 Dec 2026): grouping, naming, and that a structure cut from a level file loads by name like any mission model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { cluster, category } from './mission-lift.mjs';
import { loadMissionModels, lifted } from './mission-models.mjs';

const part = (x) => ({ min: [x, 0, 0], max: [x + 1, 1, 1] });

test('parts that touch form one structure; far parts stay apart; a middle part joins two groups', () => {
  assert.deepEqual(cluster([part(0), part(2), part(30)]).map((g) => g.length).sort(), [1, 2]);
  assert.equal(cluster([part(0), part(5), part(2.5)]).length, 1);
});

test('bunk beds are furniture, not bunkers', () => {
  assert.equal(category('bunkbed'), 'furniture');
  assert.equal(category('m_bunker_a'), 'bunker');
  assert.equal(category('AR3-BRIDGE'), 'bridge');
});

test('every lifted structure kept in the list loads by name with its textures (first of each category)', () => {
  const first = new Map(Object.entries(lifted()).filter(([, v]) => v.category).map(([k, v]) => [v.category, [k, v]]));
  assert.ok(first.size >= 6, 'categories: ' + first.size);
  for (const [key, v] of first.values()) {
    const [from, model] = key.split(':');
    const r = loadMissionModels([{ from, model, at: [0, 0] }], fileURLToPath(new URL('../game-data', import.meta.url)));
    assert.equal(r.placements[0].meshes.length, v.meshes.length, key);
  }
});
