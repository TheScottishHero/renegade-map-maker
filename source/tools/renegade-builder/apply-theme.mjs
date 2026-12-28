import { KIT_ROOT } from './kit-root.mjs';
// apply-theme.mjs - re-texture a stock map archive from a theme file. Writes a new .mix; the stock file is only read.
// The terrain W3D inside the archive refers to textures by name. A swap replaces one name with another game texture,
// padded with NULs to the old length (so the new name must not be longer than the old one).
// Only the terrain-owned ground texture names listed in the theme are changed. Building textures are never touched.
//
// Usage: node apply-theme.mjs <theme.json> <out-dir>
// theme.json:
// {
//   "maps": [ { "map": "C&C_Canyon", "terrain": "mp_canyon.w3d",
//               "swaps": { "L07_dedgrs.tga": "cc_grass1.tga", "L10_sandruff.tga": "d_tk_sand.tga" } } ],
//   "installed": "C:/Program Files/EA Games/Renegade/Data"
// }
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { findEntry } from './mix-lib.mjs';

const ARCHIVE = (KIT_ROOT + '/tools/game-data/Archive/always');
const [themeFile, outDir] = process.argv.slice(2);
if (!themeFile || !outDir) { console.error('usage: node apply-theme.mjs <theme.json> <out-dir>'); process.exit(1); }
const theme = JSON.parse(readFileSync(themeFile, 'utf8'));
mkdirSync(outDir, { recursive: true });
const report = [];

for (const m of theme.maps) {
  // In-place patch: copy the stock archive byte for byte and overwrite names inside the terrain entry only.
  // Sizes, offsets, the directory and the name table are never changed, so the archive stays exactly as shipped.
  const src = join(theme.installed, m.map + '.mix');
  const buf = Buffer.from(readFileSync(src));
  const ent = findEntry(buf, m.terrain);
  if (!ent) throw new Error(`${m.map}: terrain ${m.terrain} not found in the archive`);
  const data = buf.subarray(ent.offset, ent.offset + ent.size); // a view into buf: edits land in buf
  const log = [];
  for (const [oldName, newName] of Object.entries(m.swaps)) {
    if (Buffer.byteLength(newName) > Buffer.byteLength(oldName)) throw new Error(`${newName} is longer than ${oldName}`);
    if (!existsSync(join(ARCHIVE, newName.replace(/\.tga$/i, '.dds')))) throw new Error(`${newName} is not a texture in the game archive`);
    const from = Buffer.from(oldName + '\0', 'latin1'); const to = Buffer.alloc(from.length); Buffer.from(newName, 'latin1').copy(to);
    let n = 0, p = 0;
    while ((p = data.indexOf(from, p)) !== -1) { to.copy(data, p); p += from.length; n++; }
    log.push(`${oldName} -> ${newName}: ${n} references`);
  }
  const out = join(outDir, m.map + '.mix');
  writeFileSync(out, buf);
  let changed = 0; const orig = readFileSync(src); for (let i = 0; i < buf.length; i++) if (buf[i] !== orig[i]) changed++;
  report.push({ map: m.map, bytes: buf.length, same_size_as_stock: buf.length === orig.length, bytes_changed: changed, swaps: log });
  console.log(`${m.map}: ${buf.length} bytes (stock ${orig.length}), ${changed} bytes differ -> ${out}\n  ` + log.join('\n  '));
}
writeFileSync(join(outDir, 'theme-report.json'), JSON.stringify(report, null, 1));
