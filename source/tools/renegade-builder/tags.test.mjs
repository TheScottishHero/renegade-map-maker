import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { made, mark, remove, atRandom } from './tags.mjs';

function temp() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tags-')) + path.sep;
  for (const d of ['landmarks', 'shapes', 'jobs']) fs.mkdirSync(root + d);
  fs.writeFileSync(root + 'jobs/02-idea.job.md', '');
  for (const n of ['ai-good', 'ai-bad']) { fs.writeFileSync(root + 'landmarks/' + n + '.json', JSON.stringify({ idea: true })); fs.writeFileSync(root + 'shapes/' + n + '.json', '{}'); }
  fs.writeFileSync(root + 'landmarks/hand.json', JSON.stringify({ title: 'made by hand' }));
  return root;
}

test('only what the local AI made is tagged, and random maps pick an idea only once it is marked use', () => {
  const root = temp();
  assert.deepEqual(made(root).map((p) => [p.name, p.status]), [['ai-bad', 'new'], ['ai-good', 'new']]);
  assert.equal(atRandom(made(root)[0]), false);
  mark(['ai-good'], 'use', '', root);
  assert.equal(atRandom(made(root)[1]), true);
  assert.equal(atRandom({ title: 'hand' }), true);
  assert.equal(atRandom({ title: 'hand', status: 'no' }), false);
  assert.throws(() => mark(['hand'], 'no', '', root), /not something the local AI made/);
});

test('a no with a reason is taught to the designer, and remove moves it aside without deleting', () => {
  const root = temp();
  mark(['ai-bad'], 'no', 'just a box', root);
  assert.match(fs.readFileSync(root + 'jobs/02-idea.job.md', 'utf8'), /said no to bad: just a box/);
  assert.deepEqual(remove(root), ['ai-bad']);
  assert.ok(fs.existsSync(root + 'rejected/ai-bad.shape.json') && fs.existsSync(root + 'rejected/ai-bad.landmark.json'));
  assert.deepEqual(made(root).map((p) => p.name), ['ai-good']);
});

test('a build mode layout is tagged and removed the same way', () => {
  const root = temp();
  fs.mkdirSync(root + 'preset-library');
  fs.writeFileSync(root + 'preset-library/ai-yard-x.json', JSON.stringify({ kind: 'yard' }));
  fs.writeFileSync(root + 'preset-library/farm-yard.json', JSON.stringify({}));
  mark(['ai-yard-x'], 'no', 'scattered', root);
  assert.match(fs.readFileSync(root + 'jobs/03-layout.md', 'utf8'), /scattered/);
  assert.deepEqual(remove(root), ['ai-yard-x']);
  assert.ok(fs.existsSync(root + 'rejected/ai-yard-x.yard.json') && fs.existsSync(root + 'preset-library/farm-yard.json'));
});
