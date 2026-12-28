import test from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from './rules.mjs';
import { prompt as mapPrompt } from './map-task.mjs';
import { prompt as streetPrompt } from './street-lab.mjs';
import { prompt as entrancePrompt } from './entrance-lab.mjs';
import { cavePrompt } from './cave-build.mjs';
import { presets, noTreesUnderRoof, KINDS } from './landmarks.mjs';

test('every AI tool is told the owner\'s rules', () => {
  assert.ok(RULES.length >= 10);
  const told = { map: mapPrompt('x'), street: streetPrompt('x'), entrance: entrancePrompt('x', []), cave: cavePrompt('x', new Map(), new Map()) };
  for (const [name, text] of Object.entries(told)) for (const r of RULES) assert.ok(text.includes(r), name + ' is not told: ' + r);
});

test('no tree or bush is left under a cave roof in any place', () => {
  const part = noTreesUnderRoof({ halls: [{ kind: 'cave', min: [-10, -10], max: [10, 10] }], set: [['dsp_tibtree2', 0, 0], ['dsp_tibtree2', 30, 0], ['dsp_metdrum01', 0, 0]] });
  assert.deepEqual(part.set.map((p) => p[1] + p[0]), ['30dsp_tibtree2', '0dsp_metdrum01']);
  for (const p of presets().filter((q) => KINDS[q.kind])) {
    const made = KINDS[p.kind].make({ ...Object.fromEntries(Object.entries(KINDS[p.kind].numbers).map(([k, v]) => [k, v[2]])), ...p.numbers }, p);
    assert.deepEqual(noTreesUnderRoof(made).set, made.set, p.name + ' has a tree under its roof');
  }
});

test('every tool that asks the local AI to build gives it the rules', async () => {
  const fs = await import('node:fs');
  for (const f of ['ai-build', 'build-mode', 'cave-build', 'entrance-lab', 'idea', 'map-task', 'room-lab', 'street-lab']) {
    const code = fs.readFileSync(new URL(f + '.mjs', import.meta.url), 'utf8');
    assert.match(code, /([.]{3}RULES[.,]|OWNERS[.]join)/, f + ' does not put the rules in its instructions');
  }
});
