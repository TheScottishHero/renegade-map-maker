import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { guide, done, keyOf, JOBS } from './guide.mjs';
import { work } from './ai-build.mjs';

const temp = (fixes = []) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));
  fs.writeFileSync(path.join(dir, '01-t.resolve.json'), JSON.stringify({ fixes, stuck: [] }));
  return dir;
};

test('a known error gets its fix at once, and the third time it stops and is written down', () => {
  const dir = temp([{ when: 'no good layout', do: 'try without seed' }]), g = guide('01', dir);
  assert.match(g.failed('FAILED: no good layout for seed 12', 'a').hint, /try without seed/);
  assert.equal(g.failed('FAILED: no good layout for seed 99', 'a').stuck, false);
  assert.equal(g.failed('FAILED: no good layout for seed 5', 'a').stuck, true);
  assert.equal(JSON.parse(fs.readFileSync(g.file, 'utf8')).stuck.length, 1);
});

test('what put an error right is learned, and used only after it has worked twice', () => {
  const dir = temp();
  for (const round of [1, 2, 3]) {
    const g = guide('01', dir), r = g.failed('refused: wrong theme 7', 'bad step');
    assert.equal(/KNOWN FIX/.test(r.hint), round === 3, 'round ' + round);
    g.worked('good step');
  }
});

test('the shipped resolve files read and their patterns are valid', () => {
  for (const f of fs.readdirSync(JOBS).filter((x) => x.endsWith('.json'))) for (const x of JSON.parse(fs.readFileSync(JOBS + f, 'utf8')).fixes) if (x.when) new RegExp(x.when);
  assert.equal(keyOf('map ai-x-1 seed 42'), 'map NAME seed #');
});

test('the builder shows the fix with the error and stops when stuck', async () => {
  const said = [], seen = [];
  const think = async (talk) => { seen.push(talk.at(-1).content); return { action: 'map', name: 'ai-z' }; };
  const r = await work('Make a map and save it as ai-z', think, () => 'failed: no good layout for seed 3', (t) => said.push(t), guide('01', temp([{ when: 'no good layout', do: 'try without seed' }])));
  assert.equal(r.finished, false);
  assert.match(seen[1], /KNOWN FIX: try without seed/);
  assert.equal(seen.length, 3);
  assert.match(said.at(-1), /STUCK/);
});

test('a fix is counted each time it is needed, and cleared once it is in the base script', () => {
  const dir = temp([{ when: 'it has [0-9]', do: 'use ranges' }, { when: 'floats', do: 'stand it' }]), g = guide('01', dir);
  for (const n of [1, 2, 3]) g.failed('refused: it has 6', 'try ' + n);
  assert.equal(JSON.parse(fs.readFileSync(g.file, 'utf8')).fixes[0].used, 3);
  assert.throws(() => done('01', 1, '', dir), /where/);
  done('01', 1, 'shape-expand.mjs tidy()', dir);
  const left = JSON.parse(fs.readFileSync(g.file, 'utf8'));
  assert.deepEqual([left.fixes.map((f) => f.when), left.stuck.length], [['floats'], 0]);
  assert.match(fs.readFileSync(path.join(dir, 'CONFIRMED.md'), 'utf8'), /needed 3 times.*tidy/);
});
