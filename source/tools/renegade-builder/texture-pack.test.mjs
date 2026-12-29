// packs of pictures: only names in the package, the pictures come from the person's own zip and never go up
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { deflateRawSync } from 'node:zlib';
import { PACKS, install, installed, packGrounds, readZip, swapPictures, swapsFor } from './texture-pack.mjs'; import { THEMES, GROUNDS } from './themes.mjs'; import { basePiece } from './base-pieces.mjs'; import { decodeDDS } from './dds-to-png.mjs'; import './real-pieces.mjs';
const tga = (c) => { const h = Buffer.alloc(18); h[2] = 2; h.writeUInt16LE(64, 12); h.writeUInt16LE(64, 14); h[16] = 24; return Buffer.concat([h, Buffer.concat(Array(64 * 64).fill(Buffer.from(c)))]); };
function zip(files) { const body = [], list = []; let at = 0; for (const [name, data] of files) { const d = deflateRawSync(data), n = Buffer.from(name), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
  c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42); body.push(h, n, d); list.push(c, n); at += 30 + n.length + d.length; }
  const l = Buffer.concat(list), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(l.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...body, l, e]); }
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pack-')), P = PACKS.renegadetextures, all = Object.values(P.pictures).map((n) => ['x/' + n.toUpperCase() + '.TGA', tga([10, 100, 200])]);
test('a zip with every picture on the list is read, turned into the game\'s kind and its grounds are there', () => {
  const d = dir(), home = path.join(d, 'home'), z = path.join(d, 'a.zip'); fs.writeFileSync(z, zip([...all, ['../evil.tga', tga([1, 1, 1])]])); assert.deepEqual(installed(home), []); assert.deepEqual(packGrounds(home), {});
  const r = install(z, home); assert.equal(r.pictures, all.length); assert.deepEqual(installed(home), ['renegadetextures']); assert.deepEqual(fs.readdirSync(home).sort(), [...Object.keys(P.pictures).map((n) => n + '.dds'), 'have.json'].sort()); assert.ok(!fs.existsSync(path.join(d, 'evil.tga')));
  const im = decodeDDS(fs.readFileSync(path.join(home, 'tp_grass.dds'))); assert.equal(im.w, 64); assert.ok(Math.abs(im.rgb[0] - 200) < 9 && Math.abs(im.rgb[2] - 10) < 9); assert.ok(packGrounds(home).grass.highland);
  assert.ok(swapsFor({ look: { theme: 'grass', ground: 'highland' } }, home)); assert.equal(swapsFor({ look: { theme: 'grass', ground: 'mossy hills' } }, home), null);
});
test('another file, a half pack or no file is refused in plain words and leaves nothing behind', () => {
  const d = dir(), home = path.join(d, 'home'), z = path.join(d, 'a.zip'); fs.writeFileSync(z, zip(all.slice(1))); assert.throws(() => install(z, home), /missing/); fs.writeFileSync(z, zip([['readme.txt', Buffer.from('hi')]])); assert.throws(() => install(z, home), /none of the packs/);
  fs.writeFileSync(z, 'not a zip'); assert.throws(() => install(z, home), /not a zip/); assert.throws(() => install(path.join(d, 'no.zip'), home), /no file/); assert.ok(!fs.existsSync(home)); assert.equal(readZip(zip([])).length, 0);
});
test('the list fits together: every tp_ name has a picture, nothing is called like a ground of the game', () => {
  for (const [n, p] of Object.entries(PACKS)) { const own = Object.keys(p.pictures); for (const o of own) assert.match(o, /^tp_[a-z0-9]{1,12}$/); const used = new Set();
    for (const [look, G] of Object.entries(p.grounds)) { assert.ok(THEMES[look], look); for (const [g, t] of Object.entries(G)) { assert.ok(!GROUNDS[look]?.[g], n + ': ' + g + ' is taken'); for (const f of Object.values(t)) if (f.startsWith('tp_')) { used.add(f); assert.ok(own.includes(f.replace('.tga', '')), f); } } }
    for (const [a, b] of Object.entries(p.swaps)) { assert.ok(b.length <= a.length, a); used.add(b); } for (const o of own) assert.ok(used.has(o + '.tga'), o + ' is on the list and not used'); }
});
test('a brick house gets the bricks of the pack and stays the same size', () => {
  const w = Buffer.from(basePiece('rl-chimney', 'rl-chimney').data ?? basePiece('rl-chimney', 'rl-chimney')), r = swapPictures(w, P.swaps); assert.equal(r.data.length, w.length); if (w.includes('l01-brick.tga')) { assert.ok(r.changed > 0 && r.data.includes('tp_brick.tga') && !r.data.includes('l01-brick.tga')); }
  assert.throws(() => swapPictures(w, Object.fromEntries((w.toString('latin1').match(/[\w-]+\.tga/g) ?? []).map((n) => [n.toLowerCase(), 'a_name_that_is_far_too_long_for_it.tga']))), /longer/);
});
