// texture-pack.mjs (29 Dec 2026, the owner: "can we do things with these textures"): packs of pictures by other people. The package holds only the names
// (presets/texture-packs.json); each person gives the program the zip they downloaded. The pictures go into data/textures-pack, which is never uploaded.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { inflateRawSync } from 'node:zlib';
import { tgaAsDds } from './catalogue-data.mjs'; import { decodeDDS } from './dds-to-png.mjs'; import { ddsFile } from './panel-texture.mjs';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const PACKS = JSON.parse(fs.readFileSync(here('../../../presets/texture-packs.json'), 'utf8')).packs;
// tests see no pack, so they say the same on every computer
export const HOME = process.env.TEXTURE_PACK_HOME ?? (process.env.NODE_TEST_CONTEXT ? null : here('../../../data/textures-pack'));
export const installed = (home = HOME) => (home && fs.existsSync(path.join(home, 'have.json')) ? JSON.parse(fs.readFileSync(path.join(home, 'have.json'), 'utf8')) : []).filter((n) => PACKS[n]);
// the grounds of the packs that are here: { look: { name: {...} } }
export const packGrounds = (home = HOME) => { const out = {}; for (const n of installed(home)) for (const [look, G] of Object.entries(PACKS[n].grounds)) out[look] = { ...out[look], ...G }; return out; };
// on a map that stands on a ground of a pack our own brick and wood change too, so houses and land look alike
export function swapsFor(design, home = HOME) { const n = installed(home).find((k) => PACKS[k].grounds[design?.look?.theme]?.[design?.look?.ground]); return n ? PACKS[n].swaps : null; }
export function swapPictures(w3d, swaps) {
  const b = Buffer.from(w3d); let n = 0;
  (function walk(s, e) { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), z = b.readUInt32LE(p + 4) & 0x7fffffff, d = p + 8; if (d + z > e) return; if (t === 0x32) { const to = swaps[b.toString('latin1', d, d + z).split('\0')[0].toLowerCase()]; if (to) { if (to.length >= z) throw new Error(to + ' is longer than the name it replaces'); b.fill(0, d, d + z); b.write(to, d, 'latin1'); n++; } } else if ([0, 0x30, 0x31, 0x38, 0x48].includes(t)) walk(d, d + z); p = d + z; } })(0, b.length);
  return { data: b, changed: n };
}
// ---- reading the zip, without unpacking it anywhere: only the pictures on our list are taken
export function readZip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('this is not a zip file');
  const out = []; for (let i = 0, p = b.readUInt32LE(e + 16); i < b.readUInt16LE(e + 10); i++) { if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('the zip file is damaged');
    const how = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), full = b.readUInt32LE(p + 24), n = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42), name = b.toString('latin1', p + 46, p + 46 + n);
    out.push({ name, size: full, read: () => { const s = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), d = b.subarray(s, s + size); if (full > 64e6) throw new Error(name + ' is too big'); return how === 0 ? d : how === 8 ? inflateRawSync(d, { maxOutputLength: 64e6 }) : (() => { throw new Error(name + ' is packed in a way this program does not know'); })(); } });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); } return out;
}
const inFolder = (d) => fs.readdirSync(d, { withFileTypes: true, recursive: true }).filter((f) => f.isFile()).map((f) => ({ name: f.name, read: () => fs.readFileSync(path.join(f.parentPath ?? f.path, f.name)) }));
export function install(from, home = HOME) {
  if (!fs.existsSync(from)) throw new Error('there is no file ' + from);
  const files = new Map(); for (const f of fs.statSync(from).isDirectory() ? inFolder(from) : readZip(fs.readFileSync(from))) { const k = f.name.split(/[\\/]/).pop().toLowerCase(); if (/\.tga$/.test(k) && !files.has(k)) files.set(k, f); }
  const count = (P) => Object.values(P.pictures).filter((n) => files.has(n + '.tga')).length, [id, P] = Object.entries(PACKS).sort((a, b) => count(b[1]) - count(a[1]))[0], missing = Object.values(P.pictures).filter((n) => !files.has(n + '.tga'));
  if (missing.length) throw new Error(count(P) ? 'this looks like ' + id + ', but these pictures are missing: ' + missing.join(', ') : 'none of the packs this program knows. It knows: ' + Object.entries(PACKS).map(([n, q]) => n + ' (' + q.page + ')').join(', '));
  const ready = Object.entries(P.pictures).map(([own, theirs]) => { const plain = tgaAsDds(files.get(theirs + '.tga').read()); if (!plain) throw new Error(theirs + ' is no picture this program can read'); return [own, ddsFile(decodeDDS(plain))]; });
  // pictures of an older list go out first
  fs.mkdirSync(home, { recursive: true }); for (const f of fs.readdirSync(home)) if (/^tp_\w+\.dds$/.test(f)) fs.rmSync(path.join(home, f));
  for (const [own, dds] of ready) fs.writeFileSync(path.join(home, own + '.dds'), dds);
  fs.writeFileSync(path.join(home, 'have.json'), JSON.stringify([...new Set([...installed(home), id])])); return { pack: id, says: P.says, pictures: ready.length, megabytes: +(ready.reduce((s, [, d]) => s + d.length, 0) / 1e6).toFixed(1) };
}
