import { KIT_ROOT } from './kit-root.mjs';
// build-unique-terrain.mjs - stock-clone map whose terrain loads from a UNIQUE path and ID.
// Why: the stock terrain path/ID (5387) is also in the game's own archive, which seems to win over the map's copy.
// A unique ID in the map's own .ddb (as C&C_TestHills had) points the level at a terrain file that only our map holds.
//
// Usage: node build-unique-terrain.mjs <out-dir> [--grass]
//   --grass  re-point the ground textures of the terrain copy to the game's grass texture (visible test)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const BS = String.fromCharCode(92);
const ROOT = (KIT_ROOT + '/tools');
const SRC = ROOT + '/map-system/newmap/C&C_TestSpawn';       // original stock-clone level files
const ARCH = ROOT + '/game-data/Archive/always';
const [outDir, flag] = process.argv.slice(2);
if (!outDir) { console.error('usage: node build-unique-terrain.mjs <out-dir> [--grass]'); process.exit(1); }
mkdirSync(outDir, { recursive: true });

const NEW_ID = 900000002;
const MODEL = ['terrain', 'testspawn', 'ts_terrain.w3d'].join(BS);
const LIGHT = ['terrain', 'testspawn', 'ts_terrain.wlt'].join(BS);

// 1. terrain copy (optionally grass-pointed; name padded with NULs inside the existing 16-byte-or-longer fields)
const terrain = Buffer.from(readFileSync(ARCH + '/mp_under.w3d'));
if (flag === '--grass') {
  const grass = Buffer.from('cc_grass1.tga', 'latin1');
  for (const old of ['L01-rock2.tga', 'L03_wetdrt.tga', 'L02_snow.tga', 'L03_tibgrnd.tga']) {
    const from = Buffer.from(old + '\0', 'latin1'); const to = Buffer.alloc(from.length); grass.copy(to);
    let n = 0, p = 0; while ((p = terrain.indexOf(from, p)) !== -1) { to.copy(terrain, p); p += from.length; n++; }
    console.log(`texture ${old} -> cc_grass1.tga (${n} references)`);
  }
}
const terrainFile = join(outDir, 'ts_terrain.w3d');
writeFileSync(terrainFile, terrain);
const lightFile = join(outDir, 'ts_terrain.wlt');
copyFileSync(ARCH + '/mp_under.wlt', lightFile);

// 2. per-map database with one terrain definition at the new ID
const ddbFile = join(outDir, 'C&C_TestSpawn.ddb');
console.log(execFileSync('node', [ROOT + '/renegade-tools/ddb-terrain-def.mjs', ddbFile, String(NEW_ID), 'TestSpawn - terrain', MODEL, LIGHT], { encoding: 'utf8' }).trim());

// 3. level static file: copy the stock-clone .lsd and point its terrain record at the new ID
const lsd = Buffer.from(readFileSync(SRC + '/C&C_TestSpawn.lsd'));
const REC = 276525;                                   // 0x101 record holding the terrain (verified in the stock file)
if (lsd.readUInt32LE(REC) !== 0x101 || lsd.readUInt32LE(REC + 8) !== 0x104) throw new Error('terrain record not where expected');
const idOff = REC + 8 + 8 + 32;
console.log('terrain id in level file before:', lsd.readUInt32LE(idOff));
if (lsd.readUInt32LE(idOff) !== 5387) throw new Error('unexpected terrain id');
lsd.writeUInt32LE(NEW_ID, idOff);
const lsdFile = join(outDir, 'C&C_TestSpawn.lsd');
writeFileSync(lsdFile, lsd);

// 4. manifest and pack
const manifest = [
  { name: 'C&C_TestSpawn.ldd', path: SRC + '/C&C_TestSpawn.ldd' },
  { name: 'C&C_TestSpawn.lsd', path: lsdFile },
  { name: 'C&C_TestSpawn.dep', path: SRC + '/C&C_TestSpawn.dep' },
  { name: 'C&C_TestSpawn.ddb', path: ddbFile },
  { name: MODEL, path: terrainFile },
  { name: LIGHT, path: lightFile },
];
const manifestFile = join(outDir, 'manifest.json');
writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));
const mix = join(outDir, 'C&C_TestSpawn.mix');
execFileSync('node', [ROOT + '/renegade-tools/mix-write.mjs', mix, manifestFile], { encoding: 'utf8' });
console.log(execFileSync('node', [ROOT + '/renegade-tools/mix-write.mjs', '--check', mix], { encoding: 'utf8' }).trim().split('\n')[0]);
console.log('built', mix);
