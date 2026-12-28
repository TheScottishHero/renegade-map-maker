// import-game.test.mjs (28 Dec 2026): a new computer: the config, the files out of the game, textures of our own
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { readConfig } from './config.mjs';
import { ARCHIVES, MAPS, MISSIONS, addTextures, blankLevel, dataFolder, importGame, look, safe } from './import-game.mjs';
import { readMix, writeMix } from '../renegade-builder/mix-lib.mjs';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'map-maker-')), tables = path.join(import.meta.dirname, '../../../tables');
// a small stand-in for the game: every archive with one file in it
function fakeGame({ without, backup } = {}) {
  const g = tmp(), D = path.join(g, 'Data'); fs.mkdirSync(D); const mix = (dir, n, text) => writeMix(path.join(dir, n), [{ name: 'a\\b.dds', data: Buffer.from('DDS ' + text) }, { name: 's_a_human.w3d', data: Buffer.from('bones') }]);
  for (const n of [...ARCHIVES.map((a) => a[0]), ...[...MAPS, ...MISSIONS].map((m) => m + '.mix')]) if (n !== without) mix(D, n, 'now');
  if (backup) { const B = path.join(g, 'backup/2/data'); fs.mkdirSync(B, { recursive: true }); for (const m of MAPS) mix(B, m + '.mix', 'first'); }
  return g;
}
test('the config: nothing there gives the usual, a broken file says so in words', () => {
  const f = path.join(tmp(), 'config.json'); assert.equal(readConfig(f).localAi.address, 'http://localhost:11434');
  fs.writeFileSync(f, '{"gameFolder":"C:/Games/Renegade"}'); assert.equal(readConfig(f).gameFolder, 'C:/Games/Renegade'); assert.equal(readConfig(f).localAi.model, '');
  fs.writeFileSync(f, '{"gameFolder":"C:\\Games"}'); assert.throws(() => readConfig(f), /config\.json cannot be read.*Windows path/);
});
test('the game is found by its folder or by its Data folder, and what is lacking is named', () => {
  const g = fakeGame(); assert.equal(dataFolder(g), path.join(g, 'Data')); assert.equal(dataFolder(path.join(g, 'Data')), path.join(g, 'Data')); assert.equal(look(g).ok, true);
  assert.match(look(tmp()).why, /no always\.dat/); assert.deepEqual(look(fakeGame({ without: 'M03.mix' })).lacking, ['M03.mix']); assert.equal(look(fakeGame({ without: 'always3.dat' })).ok, true, 'an unpatched game has no always3.dat');
});
test('the import takes the first maps out of the backup of a patched game, leaves the game as it was, and finishes what was broken off', () => {
  const g = fakeGame({ backup: true }), to = path.join(tmp(), 'data'), before = fs.statSync(path.join(g, 'Data/always.dat')).mtimeMs, read = (p) => fs.readFileSync(path.join(to, p), 'latin1');
  fs.mkdirSync(path.join(to, 'tools/game-data/Archive/always.part'), { recursive: true });
  assert.equal(importGame(g, to).ok, true); assert.equal(read('tools/map-system/stock/C&C_Under/a_b.dds'), 'DDS first'); assert.equal(read('tools/game-data/mixes/C&C_Under__Data/a_b.dds'), 'DDS now'); assert.ok(fs.existsSync(path.join(to, 'InstallDisk/Data/M01.mix')));
  assert.ok(!fs.existsSync(path.join(to, 'tools/game-data/Archive/always.part'))); assert.equal(fs.statSync(path.join(g, 'Data/always.dat')).mtimeMs, before); assert.equal(importGame(g, to).done['M01'], 'was there');
  const plain = path.join(tmp(), 'data'); importGame(fakeGame(), plain); assert.equal(fs.readFileSync(path.join(plain, 'tools/map-system/stock/C&C_Under/a_b.dds'), 'latin1'), 'DDS now');
});
test('a name in an archive cannot lead out of its folder', () => { assert.equal(safe('..\\..\\x.dds'), '.._.._x.dds'); assert.throws(() => safe('..')); });
test('textures of our own are laid beside those of the game, never over them, and go when they are taken out', () => {
  const r = tmp(), A = path.join(r, 'data/tools/game-data/Archive/always'), T = path.join(r, 'textures'); fs.mkdirSync(A, { recursive: true }); fs.mkdirSync(T); fs.writeFileSync(path.join(A, 'sand.dds'), 'the game');
  for (const [n, t] of [['MySand.dds', 'DDS x'], ['sand.tga', 'x'], ['bad.dds', 'png?'], ['a name with spaces.dds', 'DDS x']]) fs.writeFileSync(path.join(T, n), t);
  const a = addTextures(r); assert.deepEqual(a.added, ['mysand.dds']); assert.equal(a.refused.length, 3); assert.equal(fs.readFileSync(path.join(A, 'sand.dds'), 'utf8'), 'the game');
  assert.deepEqual(addTextures(r).added, ['mysand.dds'], 'twice is the same'); fs.rmSync(path.join(T, 'MySand.dds')); addTextures(r); assert.ok(!fs.existsSync(path.join(A, 'mysand.dds')));
});
test('the empty level is whole and holds nothing of the game but the skeleton it takes from there', () => {
  const r = tmp(), A = path.join(r, 'data/tools/game-data/Archive/always'); fs.mkdirSync(A, { recursive: true }); fs.writeFileSync(path.join(A, 's_a_human.w3d'), 'bones'); fs.cpSync(path.join(tables, 'blank-level.json'), path.join(r, 'tables/blank-level.json'));
  blankLevel(r); const E = readMix(path.join(r, 'data/LevelEdit/Renegade/Data/C&C_Peniswar.mix')).entries; assert.deepEqual(E.map((e) => path.extname(e.name)).sort(), ['.ddb', '.dep', '.ldd', '.lsd', '.w3d']); assert.equal(E.find((e) => /w3d/.test(e.name)).data.toString(), 'bones');
});
test('nothing of the game, nothing private and nothing of this computer goes up; our own things do', async () => {
  const { faultsIn } = await import('./ready.mjs'), f = (n, t = 'x', g) => faultsIn(n, Buffer.from(t), g).length;
  for (const n of ['config.json', 'data/a.txt', 'output/b.json', 'source/x.w3d', 'C&C_Map.mix', 'presets/ground.dds', '.env']) assert.ok(f(n), n);
  for (const t of ['me' + '@gmail.com', '/Users/' + 'jane/maps', 'C:\\Users\\' + 'jane', '192.168.' + '1.20', 'ghp_' + 'a'.repeat(36)]) assert.ok(f('source/a.mjs', t), t);
  for (const [n, t] of [['textures/mysand.dds', 'DDS '], ['presets/ideas.json', '{}'], ['source/tools/new-script.mjs', '// a tool']]) assert.equal(f(n, t), 0, n); assert.ok(f('textures/sand.dds', 'DDS ', new Set(['sand'])));
});
test('the game is found inside a CrossOver or Wine bottle, whatever the bottle is called', async () => {
  const os = await import('node:os'), { inBottles, findGame } = await import('./import-game.mjs'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'bottles-')), g = path.join(d, 'my bottle/drive_c/Program Files/EA Games/Renegade');
  try { assert.equal(findGame(inBottles([d]).filter((x) => x.startsWith(d))), null); fs.mkdirSync(path.join(g, 'Data'), { recursive: true }); fs.writeFileSync(path.join(g, 'Data/always.dat'), 'x'); assert.equal(findGame(inBottles([d])), g); } finally { fs.rmSync(d, { recursive: true }); }
});
