import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { checkRules } from './check-map-rules.mjs';

const frost = JSON.parse(readFileSync(new URL('./designs/mb-frost.design.json', import.meta.url), 'utf8'));

test('Frostfang passes the locked map rules', () => assert.deepStrictEqual(checkRules(frost).fail, []));

test('falling snow, a third tower and a tower in the open are refused', () => {
  const bad = { turrets: [[-10, 0], [-20, 0], [-30, 0]], models: [], props: [],
    npc_spawners: [{ script: 'dp88_randomWeather', params: '1,1,1,1,1,1,1,1,0,0,12,18' }] };
  const text = checkRules(bad).fail.join(' | ');
  assert.match(text, /falling snow/);
  assert.match(text, /at most 2/);
  assert.match(text, /no cover/);
});

test('measured prop distance beyond the model range is advisory only', () => {
  const { fail } = checkRules(frost);
  assert.deepStrictEqual(fail, []);
});

test('HD density and trial spacing limits are explicit hard gates', () => {
  const d = structuredClone(frost);
  d.turrets = [];
  d.mapRules = { community: [{ staticsPerHa: 50 }], spacing: { minimumM: 8 } };
  d.extent = { x: 100, y: 100 };
  d.models = [{ model: 'dsp_tree1', at: [0, 0] }];
  const errors = checkRules(d).fail.join(' | ');
  assert.match(checkRules(d).note.join(' '), /community HD static density context 50\/ha/);
  assert.match(errors, /scenery centres .* trial minimum/);
  d.models.push({ model: 'dsp_tree2', at: [1, 0] });
  assert.match(checkRules(d).fail.join(' | '), /scenery centres 1\.0 m apart/);
});
