// import-game.mjs (28 Dec 2026): fills data/ from a person's own copy of C&C Renegade. The game is only read, never changed.
//   node map.mjs import            uses gameFolder from config.json
// What we measured ourselves (tables/) is laid beside it. No game file is part of this package.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { readMix, writeMix } from '../renegade-builder/mix-lib.mjs';

export const ARCHIVES = [['always.dat', 'always'], ['Always2.dat', 'Always2'], ['always3.dat', 'always3', 'only patched games have it'], ['always.dbs', 'always-dbs']];
export const MAPS = ['Canyon', 'City', 'City_Flying', 'Complex', 'Field', 'Glacier_Flying', 'Hourglass', 'Islands', 'Mesa', 'Under', 'Volcano', 'Walls', 'Walls_Flying'].map((n) => 'C&C_' + n);
export const MISSIONS = ['M00_Tutorial', 'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M10', 'M11', 'M13', 'Skirmish00'];
const USUAL = ['C:/Program Files (x86)/Steam/steamapps/common/Command & Conquer Renegade', 'C:/Program Files (x86)/EA Games/Renegade', 'C:/Program Files/EA Games/Renegade', 'C:/Westwood/Renegade', 'C:/Program Files (x86)/Origin Games/Command and Conquer Renegade/Renegade', ...['C', 'D', 'E', 'F', 'G'].flatMap((d) => ['SteamLibrary/steamapps/common/Command & Conquer Renegade', 'Steam/steamapps/common/Command & Conquer Renegade', 'Games/Steam/steamapps/common/Command & Conquer Renegade', 'EA Games/Renegade', 'Games/Renegade'].map((f) => d + ':/' + f))];

// a name in a folder, whatever its capitals
const inside = (dir, name) => { if (!dir || !fs.existsSync(dir)) return null; const f = fs.readdirSync(dir).find((q) => q.toLowerCase() === name.toLowerCase()); return f ? path.join(dir, f) : null; };
export function dataFolder(game) { if (!game || !fs.existsSync(game)) return null; return inside(game, 'always.dat') ? game : inside(game, 'Data') && inside(inside(game, 'Data'), 'always.dat') ? inside(game, 'Data') : null; }
// on a Mac or Linux the game sits in a CrossOver, Wine or Steam folder that has its own drive C
export const BOTTLES = ['Library/Application Support/CrossOver/Bottles', '.cxoffice', '.local/share/bottles/bottles', '.steam/steam/steamapps/compatdata'].map((d) => path.join(os.homedir(), d));
const IN_C = ['Program Files/EA Games/Renegade', 'Program Files (x86)/EA Games/Renegade', 'Westwood/Renegade', 'Program Files (x86)/Steam/steamapps/common/Command & Conquer Renegade', 'Program Files/Steam/steamapps/common/Command & Conquer Renegade', 'Program Files (x86)/Origin Games/Command and Conquer Renegade', 'Program Files/EA Games/Command and Conquer Renegade'];
export const inBottles = (dirs = BOTTLES) => [...dirs.filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).map((b) => path.join(d, b))), path.join(os.homedir(), '.wine')].flatMap((b) => [path.join(b, 'drive_c'), path.join(b, 'pfx/drive_c')]).flatMap((c) => IN_C.map((g) => path.join(c, g)));
export const findGame = (list = [...USUAL, ...inBottles()]) => list.find((g) => dataFolder(g)) ?? null;
// a patched game keeps the maps as they first were in backup/<number>/data
export function firstMaps(game) { const b = inside(path.basename(game).toLowerCase() === 'data' ? path.dirname(game) : game, 'backup'); if (!b) return null; return fs.readdirSync(b).map((n) => inside(path.join(b, n), 'data')).find((d) => d && inside(d, 'C&C_Under.mix')) ?? null; }

export function look(game) {
  const data = dataFolder(game); if (!data) return { ok: false, why: game ? 'there is no always.dat in ' + game : 'no game folder was given' };
  const lacking = [...ARCHIVES.filter((a) => !a[2]).map((a) => a[0]), ...[...MAPS, ...MISSIONS].map((m) => m + '.mix')].filter((n) => { const f = inside(data, n); return !f || !fs.statSync(f).size; });
  return lacking.length ? { ok: false, why: 'the game lacks files the map maker needs', lacking } : { ok: true, data, first: firstMaps(game) };
}

function unpack(file, dir) {
  const { entries, unnamed } = readMix(file); if (unnamed) throw new Error(path.basename(file) + ': ' + unnamed + ' files without a name');
  fs.mkdirSync(dir, { recursive: true }); for (const e of entries) fs.writeFileSync(path.join(dir, safe(e.name)), e.data); return entries.length;
}
// a name out of an archive never leads out of its folder
export const safe = (name) => { const n = name.replace(/[\\/]/g, '_'); if (!n || n === '.' || n === '..' || n.includes('\0')) throw new Error('a bad file name in an archive: ' + JSON.stringify(name)); return n; };

export function importGame(game, to, { tables, say = () => {} } = {}) {
  const g = look(game); if (!g.ok) return g;
  const G = path.join(to, 'tools/game-data'), done = {}, once = (what, dir, make) => { if (fs.existsSync(dir)) { done[what] = 'was there'; return; } say(what); const part = dir + '.part'; fs.rmSync(part, { recursive: true, force: true }); done[what] = make(part) + ' files'; fs.renameSync(part, dir); };   // a folder gets its name only when it is whole, so a broken-off import starts that one again
  for (const [file, dir] of ARCHIVES) { const f = inside(g.data, file); if (f) once(file, path.join(G, 'Archive', dir), (to) => unpack(f, to)); else done[file] = 'not in this game'; }
  for (const m of [...MAPS, ...MISSIONS]) once(m, path.join(G, 'mixes', m + '__Data'), (to) => unpack(inside(g.data, m + '.mix'), to));
  for (const m of MAPS) once(m + ' as first sold', path.join(to, 'tools/map-system/stock', m), (at) => unpack(inside(g.first, m + '.mix') ?? inside(g.data, m + '.mix'), at));
  for (const m of MISSIONS.filter((n) => /^M(?!00)/.test(n))) { const t = path.join(to, 'InstallDisk/Data', m + '.mix'); if (!fs.existsSync(t)) { fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(inside(g.data, m + '.mix'), t); } }
  if (tables && fs.existsSync(tables)) (function lay(from, at) { for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name), b = path.join(at, e.name); if (e.isDirectory()) lay(a, b); else if (e.name !== 'blank-level.json' && e.name !== 'README.md' && !fs.existsSync(b)) { fs.mkdirSync(at, { recursive: true }); fs.copyFileSync(a, b); } } })(tables, to);
  return { ok: true, game: g.data, firstMaps: g.first ? 'from the backup folder of the game' : 'this game has no backup folder: the maps in Data were used', done };
}

// textures/: pictures of our own. They are laid beside the game's, so every tool finds them. One with the name of a game picture is refused: it would change the game's own look
export function addTextures(root) {
  const A = path.join(root, 'data/tools/game-data/Archive'), added = [], refused = [], list = path.join(A, 'own-textures.json'), had = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : [];
  if (!fs.existsSync(A)) return { added, refused };
  const base = (f) => f.toLowerCase().replace(/\.(dds|tga)$/, ''), game = new Set(['always', 'Always2', 'always3'].flatMap((d) => fs.existsSync(path.join(A, d)) ? fs.readdirSync(path.join(A, d)) : []).filter((f) => /\.(dds|tga)$/i.test(f) && !had.includes(f)).map(base));
  for (const f of had) fs.rmSync(path.join(A, 'always', f), { force: true });
  for (const from of [path.join(root, 'textures'), path.join(root, 'data/textures-pack')]) for (const f of fs.existsSync(from) ? fs.readdirSync(from).filter((q) => /\.(dds|tga)$/i.test(q)) : []) {
    const why = game.has(base(f)) ? 'the game has a picture of that name' : !/^[a-z0-9_-]{1,27}\.(dds|tga)$/i.test(f) ? 'a name of at most 27 letters, digits, _ and -' : /\.dds$/i.test(f) && fs.readFileSync(path.join(from, f)).toString('latin1', 0, 4) !== 'DDS ' ? 'not a DDS picture' : null;
    if (why) { refused.push(f + ': ' + why); continue; } fs.copyFileSync(path.join(from, f), path.join(A, 'always', f.toLowerCase())); added.push(f.toLowerCase());
  }
  fs.writeFileSync(list, JSON.stringify(added)); return { added, refused };
}
// the empty level every map starts from: its four files stand in tables/blank-level.json, the skeleton of a person comes out of the game
export function blankLevel(root) {
  const to = path.join(root, 'data/LevelEdit/Renegade/Data/C&C_Peniswar.mix'), bone = path.join(root, 'data/tools/game-data/Archive/always/s_a_human.w3d'); if (fs.existsSync(to) || !fs.existsSync(bone)) return;
  const L = JSON.parse(fs.readFileSync(path.join(root, 'tables/blank-level.json'), 'utf8')).files; fs.mkdirSync(path.dirname(to), { recursive: true });
  writeMix(to, L.map((f) => ({ name: f.name, data: f.base64 ? Buffer.from(f.base64, 'base64') : fs.readFileSync(bone) })));
}
