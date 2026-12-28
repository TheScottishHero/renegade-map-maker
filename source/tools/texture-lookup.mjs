#!/usr/bin/env node
// texture-lookup.mjs (27 Dec 2026): which model wears which texture, from the public lists of https://onoes.uk/projects/texturedb/
// node source/tools/texture-lookup.mjs <part of a texture, model or object name>
// The two lists are read as data, never run. They come with this package (tables/texturedb, laid into data/ by setup). The remade textures need a login there and are not fetched.
import fs from 'node:fs';
const list = (f) => { const t = fs.readFileSync(new URL(`../../data/texturedb/${f}.js`, import.meta.url), 'utf8'), i = t.indexOf('['), end = t.lastIndexOf('];'); return JSON.parse(t.slice(i, end + 1)); };
const word = (process.argv[2] ?? '').toLowerCase();
if (word.length < 2) { console.log(JSON.stringify({ ok: false, why: 'give part of a texture, model or object name' })); process.exit(1); }
let all; try { all = list('texture-catalog'); } catch (e) { console.log(JSON.stringify({ ok: false, why: 'the lists are not on this machine: save texture-catalog.js from https://onoes.uk/projects/texturedb/ in data/texturedb' })); process.exit(1); }
const hits = all.filter((t) => t.name.toLowerCase().includes(word) || (t.usages ?? []).some((u) => `${u.object} ${u.models}`.toLowerCase().includes(word)));
console.log(JSON.stringify({ ok: true, found: hits.length, textures: hits.slice(0, 40).map((t) => ({ texture: t.name, size: [t.sourceWidth, t.sourceHeight], used_by: (t.usages ?? []).map((u) => `${u.object}: ${u.models}`).slice(0, 4) })) }, null, 1));
