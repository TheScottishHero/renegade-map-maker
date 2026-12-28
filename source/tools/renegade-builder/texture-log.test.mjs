// texture-log.test.mjs: every texture a skin puts on a building is written down, so no texture is used without a note.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readLog, forUse, record } from './texture-log.mjs';

test('every texture a skin uses is in the log', () => {
  const skins = JSON.parse(fs.readFileSync(new URL('preset-library/skins.json', import.meta.url), 'utf8')), log = readLog();
  const missing = [...new Set(Object.values(skins).flatMap((s) => Object.values(s)))].filter((t) => !log.textures[t.toLowerCase()]);
  assert.deepEqual(missing, []);
});

test('towers use the two textures the game gives them', () => assert.deepEqual(forUse('tower').sort(), ['gd_top2.tga', 'gd_wall.tga']));

test('a note without a reason is refused', () => assert.throws(() => record({ textures: {} }, 'a.tga', 'use', [], '')));
