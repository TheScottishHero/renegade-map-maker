import { KIT_ROOT } from './kit-root.mjs';
// house-study.mjs (25 Nov 2026): measure the house-like models of the mission maps (M01 barn, cabin, church, farmhouse, shacks; M03 hut): size, triangles, collision flag, textures, so they can be added to maps.
// Usage: node house-study.mjs  -> updateforclaude\research\house-study.md
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
const T = (KIT_ROOT + '/tools/game-data/mixes/'), C = [['M01__Data', 'barn001'], ['M01__Data', 'cabin001'], ['M01__Data', 'l01-church02'], ['M01__Data', 'l01-f_house'], ['M01__Data', 'l01-shacks002'], ['M03__Data', 'q_hut002']];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const rows = [];
for (const [d, n] of C) { const b = readFileSync(T + d + '/' + n + '.w3d'), ms = listMeshes(b); let tris = 0, coll = 0; const tex = new Set(); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const m of ms) { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], m.min[k]); mx[k] = Math.max(mx[k], m.max[k]); } (function w(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0x20) tris += (k.de - k.ds) / 32; if (k.t === 0x1f && (b.readUInt32LE(k.ds + 12) & 0x10)) coll++; if (k.t === 0x32) tex.add(b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '')); if (k.c) w(k.ds, k.de); } })(m.ds, m.de); }
  rows.push(`| ${d}/${n}.w3d | ${ms.length} | ${Math.round(tris)} | ${mx.map((v, k) => (v - mn[k]).toFixed(1)).join(' x ')} | ${coll} of ${ms.length} | ${[...tex].slice(0, 6).join(' ')} |`); }
mkdirSync((KIT_ROOT + '/updateforclaude/research'), { recursive: true });
writeFileSync((KIT_ROOT + '/updateforclaude/research/house-study.md'), ['# House-like models in the mission maps', '', '| file | meshes | triangles | size x,y,z (m) | meshes with collision | textures |', '|---|---|---|---|---|---|', ...rows].join('\n')); console.log(rows.join('\n'));
