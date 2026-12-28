// 8 Dec 2026, the owner: "have it task to build the map"
import test from 'node:test';
import assert from 'node:assert/strict';
import { faults, prompt, menu, nextName, RULES, INSIDE } from './map-task.mjs';
import { made as fronts } from './entrance-lab.mjs';

const good = () => ({ theme: 'grass', time: 'day', places: [menu()[0].name, menu()[1].name], cave: { site: 'south', front: fronts()[0].id, inside: 'mine' } });

test('a plan from the lists passes', () => assert.deepEqual(faults(good()), []));

test('what is not on the lists is refused with what to choose', () => {
  assert.match(faults({ ...good(), theme: 'lava' }).join(), /theme/);
  assert.match(faults({ ...good(), places: ['moon-base', menu()[0].name] }).join(), /no place called/);
  assert.match(faults({ ...good(), cave: { site: 'south', front: 'nothing', inside: 'mine' } }).join(), /cave.front/);
  assert.match(faults({ ...good(), cave: undefined }).join(), /cave/);
});

test('the model is told the rules, the places, the mouths and past mistakes', () => {
  const text = prompt('a green valley', [{ verdict: 'bin', why: 'nothing in the south' }]);
  for (const word of [RULES[1], menu()[0].name, fronts()[0].id, Object.keys(INSIDE)[0], 'nothing in the south']) assert.ok(text.includes(word), word);
});

test('each map gets a name not used before', () => assert.match(nextName(), /^ai-task-\d+$/));

test('a build that fails the checks is tried again under a new name', async () => {
  const fs = await import('node:fs');
  const { task } = await import('./map-task.mjs');
  const names = [], lessonFile = new URL('map-tasks/lessons.jsonl', import.meta.url), before = fs.existsSync(lessonFile) ? fs.readFileSync(lessonFile) : null;
  const design = (n) => new URL('designs/' + n + '.design.json', import.meta.url);
  try {
    await task('test', async () => good(), 'test', () => {}, (name) => { names.push(name); fs.writeFileSync(design(name), '{}'); return { ok: false, why: 'x' }; });
  } finally {
    for (const n of names) { fs.rmSync(design(n)); fs.rmSync(new URL('landmarks/' + n + '-cave.json', import.meta.url), { force: true }); }
    if (before) fs.writeFileSync(lessonFile, before); else fs.rmSync(lessonFile, { force: true });
  }
  assert.equal(new Set(names).size, names.length);
});
