import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseEdit, applyEdit, EDITABLE, functionText, facts } from './selffix.mjs';

test('only an edit of an allowed script is taken', () => {
  const good = { file: 'shape-repair.mjs', old: 'const CLIMB = 0.3', new: 'const CLIMB = 0.35' };
  assert.deepEqual(parseEdit('here: ' + JSON.stringify(good)), good);
  assert.equal(parseEdit(JSON.stringify({ ...good, file: 'shape-check.mjs' })), null);     // the rules themselves are never edited
  assert.equal(parseEdit(JSON.stringify({ ...good, file: '../x.mjs' })), null);
  assert.equal(parseEdit('no'), null);
});

test('an edit goes in only where its old text is found exactly once', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-'));
  fs.writeFileSync(path.join(dir, 'a.mjs'), 'let one = 1;\r\nlet two = 2;\nlet two = 2;\n');
  assert.equal(applyEdit(dir, { file: 'a.mjs', old: 'let two = 2;', new: 'x' }), false);
  assert.equal(applyEdit(dir, { file: 'a.mjs', old: 'let one = 1;\n', new: 'let one = 3;\n' }), true);
  assert.match(fs.readFileSync(path.join(dir, 'a.mjs'), 'utf8'), /one = 3/);
});

test('the guide names every function it may change, so it stays true to the code', () => {
  const guide = fs.readFileSync(new URL('trainer/CODE-GUIDE.md', import.meta.url), 'utf8');
  for (const file of EDITABLE) for (const [, name] of fs.readFileSync(new URL(file, import.meta.url), 'utf8').matchAll(/^(?:export )?function (\w+)/gm)) assert.ok(guide.includes(name), file + ' ' + name + ' is not in the code guide');
});

test('one function is cut out whole, and the facts say what is at the failing spot', () => {
  const source = fs.readFileSync(new URL('shape-repair.mjs', import.meta.url), 'utf8');
  assert.match(functionText(source, 'carve'), /^function carve[\s\S]*\n}$/);
  assert.equal(functionText(source, 'nothing'), null);
  assert.match(facts({ title: 'x', parts: [{ x: [0, 4], y: [0, 4], z: [0, 3], look: 'wood' }] }), /boxes/);
});
