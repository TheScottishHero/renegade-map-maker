// the Level Editor files of a map: everything the .mix says is in the level again, and every number in it is known. A real map is needed: without one the test says so
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { editorFiles, contents, markers } from './editor-files.mjs'; import { readMix } from '../renegade-builder/mix-lib.mjs'; import { readConfig } from './config.mjs'; import { best, caption } from './album.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), find = () => { const g = readConfig().gameFolder, d = [g && path.join(g, 'Data'), g && path.join(g, 'data'), g].find((x) => x && fs.existsSync(path.join(x, 'C&C_Field.mix'))); return d && path.join(d, 'C&C_Field.mix'); };
test('Level Editor files: a map of the game becomes a level with everything in it', (t) => {
  const mix = find(); if (!mix) return t.skip('the game folder is not known'); const to = fs.mkdtempSync(path.join(os.tmpdir(), 'lvl-')); try {
    const r = editorFiles(mix, { to }), c = contents(readMix(mix)); assert.equal(r.ok, true, JSON.stringify(r.why)); assert.deepEqual(r.left, []); assert.equal(r.count.spawners, c.spawners.length); assert.equal(r.count.paths, c.paths.length); assert.equal(r.count.sounds, c.sounds.length); assert.equal(r.count.buildings, 8);
    const land = c.terrain.map((n) => [fs.readFileSync(path.join(to, 'C&C_Field/Levels/C&C_Field', n + '.w3d')), Buffer.from(readMix(mix).entries.find((e) => e.name.toLowerCase() === n + '.w3d').data)]);
    assert.ok(land.some(([, was]) => markers(was).length > 0), 'the game marks where its rooms go'); for (const [now] of land) assert.equal(markers(now).length, 0, 'no second set of rooms in the editor');
    for (const f of ['C&C_Field/Levels/C&C_Field.lvl', 'C&C_Field/Levels/C&C_Field/mp_field.w3d', 'C&C_Field/Presets/temps20.ddb', 'READ-ME.txt']) assert.ok(fs.existsSync(path.join(to, f)), f); assert.match(fs.readFileSync(path.join(to, 'READ-ME.txt'), 'utf8'), /Export Mod Package/);
  } finally { fs.rmSync(to, { recursive: true, force: true }); } });
test('the album: big places first, one bare tunnel at most, plain words', () => {
  const l = ['passage at 1,2', 'link at 3,4', 'lava falls from the field', 'lava falls from the field', 'gate of the base: rl-hut', 'timber bunkhouse'].map((what) => ({ what })), b = best(l, 9).map((q) => q.what); assert.deepEqual(b, ['lava falls from the field', 'timber bunkhouse', 'gate of the base: rl-hut', 'passage at 1,2']);
  assert.equal(caption('lava falls from the field'), 'Lava falls'); assert.equal(caption('gate of the base: rl-hut'), 'The gate of the GDI base'); });
