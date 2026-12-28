// hook-pieces.mjs: the text edits by themselves, and the whole command in a small copy of the program in the computer's temporary folder (never here)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { homeUnderground, hookFile, hookGlow, hookPieces, hookScenes, readGates, readScenes } from './hook-pieces.mjs';
import { ALL } from '../map-studio/structures.mjs'; import { insideOf } from './real-pieces.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('an edit done twice is the same as done once', () => {
  const twice = (f, t) => { const a = f(t); assert.notEqual(a, t); assert.equal(f(a), a); return a; };
  assert.match(twice((t) => hookPieces(t, 'cool-zz.mjs', 'ZZ'), read('source/tools/renegade-builder/real-pieces.mjs')), /import \{ ZZ \} from '\.\/cool-zz\.mjs';[^]*const DRAWN = \{\n {2}\.\.\.ZZ,\n/);
  const g = twice((t) => hookGlow(t, 'cool-zz.mjs', 'ZZ_GLOW'), read('source/tools/renegade-builder/effects.mjs')); assert.match(g, /\.\.\.ZZ_GLOW\.effects,/); assert.match(g, /LAMPS = \{ \.\.\.ZZ_GLOW\.lamps,/);
  assert.ok(JSON.parse(twice((t) => hookFile(t, 'source/tools/renegade-builder/cool-zz.mjs'), read('presets/package-files.json'))).files.includes('source/tools/renegade-builder/cool-zz.mjs'));
  const s = JSON.parse(twice((t) => hookScenes(t, { 'zz scene': { rows: ['rl-hut'] } }, { 'zz scene': 'zz(es)?' }), read('presets/structures.json'))); assert.deepEqual(s.structures['zz scene'], { rows: ['rl-hut'] }); assert.equal(s.called['zz scene'], 'zz(es)?');
});
test('a list whose name is in use already comes in under another name', () => { const t = hookPieces(read('source/tools/renegade-builder/real-pieces.mjs'), 'cool-zz.mjs', 'HOMES'); assert.match(t, /import \{ HOMES as COOL_ZZ \}/); assert.match(t, /\n {2}\.\.\.COOL_ZZ,\n/); });
test('home rooms are found in a tunnel, and no scene of the library is blamed', () => {
  assert.ok(homeUnderground('cave kitchen', { at: ['tunnel'], says: 'pots', rows: ['rl-hut'] })); assert.equal(homeUnderground('stores', { at: ['cavern'], says: 'x', rows: ['rl-hut rl-stove@90'] }), 'rl-stove'); assert.equal(homeUnderground('kitchen', { at: ['road'], says: 'x', rows: ['rl-stove'] }), null);
  assert.deepEqual(Object.entries(ALL).filter(([n, s]) => homeUnderground(n, s, insideOf)).map(([n]) => n), []);
});
test('scenes may come plain, with their words, or as a list; gates are no scenes', () => {
  assert.deepEqual(Object.keys(readScenes('{"_about":"x","a":{"rows":[]}}').scenes), ['a']); assert.deepEqual(readScenes('{"structures":{"a":{}},"called":{"a":"b"}}').called, { a: 'b' }); assert.deepEqual(readScenes('[{"name":"a","rows":[]}]').scenes, { a: { rows: [] } });
  assert.ok(readGates('{"gates":{"g":{"items":[]}}}')); assert.equal(readGates('{"a":{"rows":[]}}'), null);
});

// ---- the command itself, in a copy
const DIR = path.join(os.tmpdir(), 'hook-pieces-test-' + path.basename(ROOT)), B = path.join(DIR, 'source/tools/renegade-builder');
const good = `import { X, piece as P } from './cool-draw.mjs';\nexport const ZED = { 'rl-zzbox': P('Test box', 'a test', ({ b }) => b(-1, 1, -1, 1, -0.3, 1, X.conc)), 'rl-zzpost': P('Test post', 'a test', ({ b }) => b(-0.2, 0.2, -0.2, 0.2, -0.3, 2, X.wood)) };\n`;
const scene = (more) => ({ kind: 'town', at: ['road'], looks: ['city'], says: 'a box', found: 'a street', rows: ['rl-zzbox rl-zzpost'], next_to: [], needs: ['street'], ...more });
const link = (from, to) => { if (fs.existsSync(from) && !fs.lstatSync(to, { throwIfNoEntry: false })) fs.symlinkSync(from, to); };   // the copy is used again by the next run
const put = (code, scenes) => { fs.writeFileSync(path.join(B, 'cool-zed.mjs'), code); fs.writeFileSync(path.join(DIR, 'logs/_zed-scenes.json'), JSON.stringify(scenes)); };
const run = (...more) => { const r = spawnSync(process.execPath, ['hook-pieces.mjs', 'cool-zed.mjs', '_zed-scenes.json', ...more], { cwd: B, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const FOUR = ['source/tools/renegade-builder/real-pieces.mjs', 'source/tools/renegade-builder/effects.mjs', 'presets/structures.json', 'presets/package-files.json'], state = () => FOUR.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8'));
test('the command in a copy', async (t) => {
  for (const d of [...fs.readdirSync(path.join(ROOT, 'source/tools'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => 'source/tools/' + e.name), 'presets', 'rules']) { const from = path.join(ROOT, d), to = path.join(DIR, d); if (!fs.existsSync(from)) continue; fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from, { withFileTypes: true })) if (f.isDirectory()) link(path.join(from, f.name), path.join(to, f.name)); else if (f.isFile() && /\.(mjs|json|w3d)$/.test(f.name) && fs.statSync(path.join(from, f.name)).size < 3e6) fs.copyFileSync(path.join(from, f.name), path.join(to, f.name)); }
  fs.mkdirSync(path.join(DIR, 'logs'), { recursive: true }); link(fs.realpathSync(path.join(ROOT, 'source/tools/game-data')), path.join(DIR, 'source/tools/game-data'));
  const before = state();
  await t.test('a piece that breaks off is named', () => { put(good.replace('=> b(-0.2', "=> { throw new Error('oh no'); } + b(-0.2").replace("{ throw new Error('oh no'); } + b(-0.2, 0.2, -0.2, 0.2, -0.3, 2, X.wood)", "{ throw new Error('oh no'); }"), {}); const r = run('--write'); assert.equal(r.code, 1); assert.match(r.out, /FAULT rl-zzpost: cannot be drawn: oh no/); assert.deepEqual(state(), before); });
  await t.test('faults are told, and --write is refused', () => {
    put(`import { X, piece as P } from './cool-draw.mjs';\nexport const ZED = { 'rl-hut': P('Hut', 'x', ({ b }) => b(-1, 1, -1, 1, -0.3, 1, X.conc)), 'rl-averylongname1': P('Long', 'x', ({ b }) => b(-7, 7, -1, 1, 0.5, 1, 'no_such_pic.tga')), 'rl-zzopen': P('Open', 'x', ({ face, b }) => { b(-1, 1, -1, 1, -0.3, 0.1, X.conc); face(X.conc, [[-1, 0, 0], [1, 0, 0], [1, 0, 2], [-1, 0, 2]], [[0, 0], [1, 0], [1, 1], [0, 1]]); }) };\nexport const ZED_GLOW = { lamps: { 'rl-nobody': { x: 0, y: 0, z: 1, reach: 4, colour: [1, 1, 1] } }, effects: { 'rl-zzopen': [['e_nothing', 0, 0, 1]] } };\n`,
      { 'patrol camp': scene(), 'zz a': scene({ rows: ['rl-ghost'] }), 'zz b': scene({ looks: ['moon'], at: ['sky'], needs: ['luck'], rows: ['rl-zzopen'] }), 'zz kitchen': scene({ at: ['cavern'], rows: ['rl-zzopen'] }), 'zz c': { rows: 'x' } });
    const r = run('--write'); assert.equal(r.code, 1); assert.match(r.out, /Nothing was written/); assert.deepEqual(state(), before);
    for (const m of [/rl-hut: this name is used already in real-pieces/, /rl-averylongname1: name has 17/, /rl-averylongname1: is 14.0 m long/, /rl-averylongname1: its foot/, /not in the game: no_such_pic/, /rl-zzopen: has gaps/, /lamp rl-nobody/, /e_nothing is not one of/, /scene patrol camp: this name/, /scene zz a: no piece called rl-ghost/, /no look called moon/, /no place called sky/, /no reason called luck/, /scene zz kitchen: a home room/, /scene zz c: missing/, /note {2}no scene: rl-hut/]) assert.match(r.out, m);
  });
  for (const [say, glow] of [['no glow list', ''], ['an empty glow list', 'export const ZED_GLOW = {};\n'], ['a glow list without effects', "export const ZED_GLOW = { lamps: { 'rl-zzpost': { x: 0, y: 0, z: 2, reach: 5, colour: [1, 0.8, 0.5] } } };\n"]]) await t.test('a good file with ' + say + ' has no faults', () => { put(good + glow, { 'zz box': scene() }); const r = run(); assert.equal(r.code, 0, r.out); assert.match(r.out, /Ready/); assert.deepEqual(state(), before); });
  await t.test('--write hooks it in, twice changes nothing, and no .new is left', () => {
    const r = run('--write'); assert.equal(r.code, 0, r.out); assert.match(r.out, /Hooked in/); const once = state(); once.forEach((s, i) => assert.notEqual(s, before[i], FOUR[i]));
    const q = run('--write'); assert.equal(q.code, 0, q.out); assert.match(q.out, /Nothing to write/); assert.deepEqual(state(), once); for (const f of FOUR) assert.ok(!fs.existsSync(path.join(DIR, f + '.new')));
    const p = spawnSync(process.execPath, ['--input-type=module', '-e', "const a = await import('./effects.mjs'), b = await import('./real-pieces.mjs'), c = await import('../map-studio/structures.mjs'); console.log(!!b.REAL_PIECES['rl-zzbox'], a.LAMPS['rl-zzpost'].reach, c.check().length)"], { cwd: B, encoding: 'utf8' }); assert.equal(p.stdout.trim(), 'true 5 0', p.stderr);
  });
});
