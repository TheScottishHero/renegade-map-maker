// map-look.mjs (28 Dec 2026): a finished map drawn the way the game draws it: the ground picture, the second one faded over it, then the light and shadow
// pictures. Drawn with the first layer only, soft brown ground looks like hard patches, and a person takes it for a fault.
//   node map-look.mjs <map.mix> <out.png> "eyeX,eyeY,eyeZ/lookX,lookY,lookZ" ["..." more]
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { meshes, renderSheet } from './house-view.mjs';
import { readStatics } from './lsd-statics-survey.mjs';

const chunks = (b, s = 0, e = b.length) => { const o = []; for (let p = s; p + 8 <= e;) { const z = b.readUInt32LE(p + 4) & 0x7fffffff; if (p + 8 + z > e) break; o.push({ t: b.readUInt32LE(p), s: p + 8, e: p + 8 + z }); p += 8 + z; } return o; };
const word = (b, s, e) => b.toString('latin1', s, e).split('\0')[0];
const times = (a, c) => { const o = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o[r * 4 + q] = a[r * 4] * c[q] + a[r * 4 + 1] * c[4 + q] + a[r * 4 + 2] * c[8 + q] + (q === 3 ? a[r * 4 + 3] : 0); return o; };
export const placed = (list, t) => list.map((q) => ({ ...q, v: q.v.map((p) => [0, 1, 2].map((r) => t[r * 4] * p[0] + t[r * 4 + 1] * p[1] + t[r * 4 + 2] * p[2] + t[r * 4 + 3])) }));
// ground and walls with all their layers
export function layered(b) {
  const T = meshes(b); let i = 0;
  for (const me of chunks(b).filter((q) => q.t === 0)) {
    const m = T[i++], c = chunks(b, me.s, me.e).find((q) => q.t === 0x25); if (!c) continue;   // 0x25: the mesh with its light pictures as a layer of their own
    const Q = chunks(b, c.s, c.e), sh = Q.find((q) => q.t === 0x29), names = Q.filter((q) => q.t === 0x30).flatMap((q) => chunks(b, q.s, q.e)).map((q) => { const z = chunks(b, q.s, q.e)[0]; return word(b, z.s, z.e).toLowerCase(); });
    for (const p of Q.filter((q) => q.t === 0x38)) {
      const R = chunks(b, p.s, p.e), which = R.find((q) => q.t === 0x3a), st = R.find((q) => q.t === 0x48); if (!which || !st || !sh) continue;
      const blend = b[sh.s + b.readUInt32LE(which.s) * 16 + 3], Z = chunks(b, st.s, st.e), u = Z.find((q) => q.t === 0x4a), d = Z.find((q) => q.t === 0x49); if (!u || !d || (u.e - u.s) / 8 !== m.v.length) continue;
      const uv = m.v.map((_, j) => [b.readFloatLE(u.s + j * 8), b.readFloatLE(u.s + j * 8 + 4)]), ids = Array.from({ length: (d.e - d.s) / 4 }, (_, j) => b.readUInt32LE(d.s + j * 4));
      if (blend === 2) m.shade = { names, uv, ids };                                              // darkens what is under it
      else if (blend === 5) { const a = R.find((q) => q.t === 0x3b); (m.layers ??= []).push({ texture: names[ids[0]], uvs: uv, alpha: a ? m.v.map((_, j) => b[a.s + j * 4 + 3] / 255) : null }); }   // faded over it
    }
  }
  return T;
}
// a model with joints (a palm, a guard tower): without them its parts lie in a heap, and a tower seems to float
export function jointed(b) {
  const top = chunks(b), H = top.find((q) => q.t === 0x100), L = top.find((q) => q.t === 0x700), all = meshes(b); if (!H || !L) return all;
  const P = chunks(b, H.s, H.e).find((q) => q.t === 0x102), at = []; for (let p = P.s; p + 60 <= P.e; p += 60) { const f = (o) => b.readFloatLE(p + o), up = b.readUInt32LE(p + 16), [x, y, z, w] = [44, 48, 52, 56].map(f), m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), f(20), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), f(24), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), f(28)]; at.push(up === 0xffffffff ? m : times(at[up], m)); }
  const bone = new Map(); for (const l of chunks(b, L.s, L.e).filter((q) => q.t === 0x702).slice(-1)) for (const e of chunks(b, l.s, l.e)) if (e.t === 0x704) bone.set(word(b, e.s + 4, e.s + 36).split('.').pop().toLowerCase(), b.readUInt32LE(e.s));
  return all.flatMap((q) => { const i = bone.get(q.name.toLowerCase()); return i === undefined || q.attr & 0x1000 || /MUZZLE|COLL/.test(q.name) ? [] : placed([q], at[i]); });
}
// a silo holds all its stages in one model and the game shows one of them: the pictures show it whole, not the dark windows of a destroyed one
const DEAD = /^M[GN]SIL\^(DARK|LIGHTOFF)$/i;
// ground, buildings, trees, the map's own objects and the guard towers. The base's inside fittings are left out
export function look(entries, out, views, W = 1100, H = 680) {
  const get = (n) => entries.find((e) => e.name.toLowerCase() === n.toLowerCase())?.data, lsd = entries.find((e) => /\.lsd$/i.test(e.name)).data, ldd = entries.find((e) => /\.ldd$/i.test(e.name)).data, S = readStatics(lsd);
  const model = (n) => get(n + '.w3d') ?? ['always', 'Always2', 'always3'].map((d) => fileURLToPath(new URL('../game-data/Archive/' + d + '/' + n.toLowerCase() + '.w3d', import.meta.url))).filter(existsSync).map((f) => readFileSync(f))[0];
  const land = [...new Set(S.filter((s) => s.name.includes('.')).map((s) => s.name.split('.')[0].toLowerCase()))].map((n) => get(n + '.w3d')).filter(Boolean), all = land.flatMap(layered);
  for (const s of S) { if (s.name.includes('.')) continue; if (!get(s.name + '.w3d') && !/^(PALM|TREE|PINE|BUSH|FERN|CACT)/i.test(s.name)) continue; const m = model(s.name); if (m) all.push(...placed(jointed(m).filter((q) => !DEAD.test(q.name)), s.t)); }
  // the base defences are objects of the level, not statics: GDI's guard towers and Nod's turrets. Both are drawn, so a missing one shows
  const towers = [], turrets = [], guns = [['gd_tower', towers], ['v_nod_turret', turrets]].map(([n, list]) => { const m = model(n); return { n, list, m: m && jointed(m).filter((q) => !/[12]$/.test(q.name) || n === 'gd_tower') }; });
  (function walk(s, e) { for (const k of chunks(ldd, s, e)) { if (ldd.readUInt32LE(k.s - 4) >>> 31) { walk(k.s, k.e); continue; } if (k.t !== 0x555040) continue; const f = {}; for (let q = k.s; q + 2 <= k.e; q += 2 + ldd[q + 1]) f[ldd[q]] = [q + 2, ldd[q + 1]]; if (!f[1] || f[2]?.[1] !== 48) continue; const name = word(ldd, f[1][0], f[1][0] + f[1][1]).toLowerCase(), g = guns.find((q) => name === q.n); if (!g?.m) continue; const t = Array.from({ length: 12 }, (_, i) => ldd.readFloatLE(f[2][0] + i * 4)); g.list.push(t); all.push(...placed(g.m, t)); } })(0, ldd.length);
  const missing = new Set(), files = views.map((v, i) => { const [eye, at] = v.split('/').map((q) => q.split(',').map(Number)), f = views.length > 1 ? out.replace(/\.png$/, '-' + (i + 1) + '.png') : out; for (const n of renderSheet([{ meshes: all, eye, look: at }], get, f, W, H, [0], 1, 0).missing) missing.add(n); return f; });
  return { pictures: files, missing: [...missing], trees: S.filter((s) => /^(PALM|TREE|PINE|BUSH|FERN|CACT)/i.test(s.name)).length, towers: towers.map((t) => [t[3], t[7], t[11]].map((v) => +v.toFixed(1))), turrets: turrets.map((t) => [t[3], t[7], t[11]].map((v) => +v.toFixed(1))) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [mix, out, ...views] = process.argv.slice(2); const r = look(readMix(mix).entries, out, views); console.log(JSON.stringify(r)); process.exitCode = r.missing.length ? 1 : 0; }
