import { KIT_ROOT } from './kit-root.mjs';
// terrain-study.mjs - how stock maps SHAPE their ground (22 Nov): heights, slopes, cliffs, outline and which texture goes on which slope,
// plus a top-down picture (PNG, hill-shaded, coloured by height, cliffs dark) like the in-game overhead map.
// Per map: every mesh -> triangles; per triangle slope class (flat <12 deg, gentle 12-30, steep 30-55, cliff >55), area per class per base
// texture; passes per mesh (2+ = blended); top heightfield on a 2 m grid -> elevation spread, bump size (local relief), outline shape
// (walkable area vs its bounding box = how "un-square" the map is).
// Usage: node terrain-study.mjs [C&C_Under C&C_Field ...|ours:<file.w3d>] [--png=<dir>]   (default: all 10 stock maps)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { terrainFile } from './structure-kits.mjs';
const args = process.argv.slice(2), pngDir = (args.find((a) => a.startsWith('--png=')) || '').slice(6);
let maps = args.filter((a) => !a.startsWith('--')); if (!maps.length) maps = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const CONT = new Set([0x0, 0x24, 0x25, 0x26, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48, 0x100]);
function meshes(b) {
  const out = [];
  (function walk(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0) { const m = { names: [], passes: 0, blend: false, dcg: [] }; let v, t;
    (function inner(s2, e2, inPrelit) { for (const c of kids(b, s2, e2)) {
      if (c.t === 0x1f) { m.name = b.toString('latin1', c.ds + 8, c.ds + 24).replace(/\0.*$/, ''); m.attrs = b.readUInt32LE(c.ds + 4); }
      if (c.t === 2 && !v) v = c; if (c.t === 0x20 && !t) t = c;
      if (c.t === 0x32 && (inPrelit !== 2)) m.names.push(b.toString('latin1', c.ds, c.de).replace(/\0.*$/, '').toLowerCase());
      if (c.t === 0x38 && inPrelit !== 2) m.passes++; if (c.t === 0x3b && inPrelit !== 2) { m.blend = true; m.dcg.push(b.subarray(c.ds, c.de)); }
      // only the vertex-lit material set (0x24) or the plain one: skip the lightmap variants (0x25/0x26) so passes are not double counted
      if (c.c || CONT.has(c.t)) inner(c.ds, c.de, c.t === 0x25 || c.t === 0x26 ? 2 : c.t === 0x24 ? 1 : inPrelit); } })(k.ds, k.de, 0);
    if (!v || !t) continue; m.v = []; for (let q = v.ds; q + 12 <= v.de; q += 12) m.v.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]);
    m.t = []; for (let q = t.ds; q + 32 <= t.de; q += 32) m.t.push([b.readUInt32LE(q), b.readUInt32LE(q + 4), b.readUInt32LE(q + 8), b.readUInt32LE(q + 12)]);
    m.t = m.t.filter((x) => x[0] < m.v.length && x[1] < m.v.length && x[2] < m.v.length); out.push(m); } else if (k.c) walk(k.ds, k.de); } })(0, b.length);
  return out;
}
function png(file, w, h, rgb) { const crc = (buf) => { let c, cr = ~0; for (const x of buf) { c = (cr ^ x) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; cr = (cr >>> 8) ^ c; } return ~cr >>> 0; };
  const ch = (ty, d) => { const L = Buffer.alloc(4); L.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]); const C = Buffer.alloc(4); C.writeUInt32BE(crc(td)); return Buffer.concat([L, td, C]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))])); }
// average colour of a game texture (DXT1/DXT5 .dds endpoints, or a .tga), for pictures that look like the in-game overhead map
import { existsSync } from 'node:fs';
const TEXDIRS = [(KIT_ROOT + '/tools/game-data/Archive/always/')];
const avgCache = new Map();
function texAvg(name) { if (avgCache.has(name)) return avgCache.get(name); let col = null; const base = name.replace(/.(tga|dds)$/i, '');
  for (const dir of TEXDIRS) { const f = dir + base + '.dds'; if (!existsSync(f)) continue; const b = readFileSync(f); const fcc = b.toString('latin1', 84, 88), w = b.readUInt32LE(16), h = b.readUInt32LE(12);
    const bs = fcc === 'DXT1' ? 8 : 16, off = fcc === 'DXT1' ? 0 : 8, n = Math.max(1, (w / 4) * (h / 4)); let r = 0, g = 0, bl = 0, k = 0;
    for (let i = 0; i < n && 128 + i * bs + off + 4 <= b.length; i += Math.max(1, n >> 12)) { for (const e of [0, 2]) { const v = b.readUInt16LE(128 + i * bs + off + e); r += ((v >> 11) & 31) * 255 / 31; g += ((v >> 5) & 63) * 255 / 63; bl += (v & 31) * 255 / 31; k++; } }
    if (k) col = [r / k, g / k, bl / k]; break; }
  avgCache.set(name, col); return col; }
const CLASS = [['flat', 12], ['gentle', 30], ['steep', 55], ['cliff', 91]];
const results = [];
for (const map of maps) {
  const file = map.startsWith('ours:') ? map.slice(5) : terrainFile(map); const b = readFileSync(file); const ms = meshes(b);
  const solid = args.includes('--top') ? ms : ms.filter((m) => m.attrs & 0x10 || m.attrs & 0x20 || m.attrs & 0x80);   // physical / projectile / camera collision
  const area = {}, texBy = {}; let blended = 0, blendedTris = 0, allTris = 0;
  let mn = [1e9, 1e9], mx = [-1e9, -1e9];
  for (const m of solid) { allTris += m.t.length; if (m.passes >= 2 || m.blend) { blended++; blendedTris += m.t.length; }
    for (const [a, c, d] of m.t) for (const p of [m.v[a], m.v[c], m.v[d]]) { mn = [Math.min(mn[0], p[0]), Math.min(mn[1], p[1])]; mx = [Math.max(mx[0], p[0]), Math.max(mx[1], p[1])]; } }
  // heightfield of the highest upward-facing surface per 2 m cell, and slope per cell
  const G = 2, W = Math.ceil((mx[0] - mn[0]) / G) + 1, H = Math.ceil((mx[1] - mn[1]) / G) + 1, top = new Float32Array(W * H).fill(NaN), cls = new Uint8Array(W * H), texC = new Int16Array(W * H).fill(-1), colR = new Float32Array(W * H), colG = new Float32Array(W * H), colB = new Float32Array(W * H);
  const texIds = []; const tid = (n) => { let i = texIds.indexOf(n); if (i < 0) { texIds.push(n); i = texIds.length - 1; } return i; };
  for (const m of solid) {
    const tex = m.names[0] || '?', key = m.passes >= 2 || m.blend ? tex + ' (+' + (m.names.slice(1).join('+') || 'blend') + ')' : tex;
    for (const [a, c, d] of m.t) {
      const A = m.v[a], B = m.v[c], C = m.v[d]; const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n); if (L < 1e-6) continue;
      const ar = L / 2, slope = (Math.acos(Math.min(1, Math.abs(n[2]) / L)) * 180) / Math.PI, k = CLASS.findIndex(([, lim]) => slope < lim);
      const up = n[2] / L > 0.05; area[CLASS[k][0]] = (area[CLASS[k][0]] || 0) + ar;
      const tb = (texBy[key] ||= { flat: 0, gentle: 0, steep: 0, cliff: 0 }); tb[CLASS[k][0]] += ar;
      if (!up && k < 3) continue;
      // rasterise the triangle into the cells (barycentric z)
      const x0 = Math.floor((Math.min(A[0], B[0], C[0]) - mn[0]) / G), x1 = Math.ceil((Math.max(A[0], B[0], C[0]) - mn[0]) / G), y0 = Math.floor((Math.min(A[1], B[1], C[1]) - mn[1]) / G), y1 = Math.ceil((Math.max(A[1], B[1], C[1]) - mn[1]) / G);
      const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-9) continue;
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const px = mn[0] + xx * G, py = mn[1] + yy * G;
        const l1 = ((B[1] - C[1]) * (px - C[0]) + (C[0] - B[0]) * (py - C[1])) / den, l2 = ((C[1] - A[1]) * (px - C[0]) + (A[0] - C[0]) * (py - C[1])) / den, l3 = 1 - l1 - l2;
        if (l1 < -0.01 || l2 < -0.01 || l3 < -0.01) continue; const z = l1 * A[2] + l2 * B[2] + l3 * C[2], i = yy * W + xx;
        if (!(top[i] >= z)) { top[i] = z; cls[i] = k; texC[i] = tid(tex);
          // blended colour: base texture, then each later pass over it by its vertex alpha; baked light from the first pass rgb
          let col = texAvg(m.names[0] || '') || [150, 140, 120]; for (let p = 1; p < m.names.length && p < m.dcg.length; p++) { const t2 = texAvg(m.names[p]); if (!t2) continue; const al = (l1 * m.dcg[p][a * 4 + 3] + l2 * m.dcg[p][c * 4 + 3] + l3 * m.dcg[p][d * 4 + 3]) / 255; col = col.map((v, q2) => v + (t2[q2] - v) * al); }
          const lit = m.dcg[0] ? (l1 * m.dcg[0][a * 4] + l2 * m.dcg[0][c * 4] + l3 * m.dcg[0][d * 4]) / 255 : 1; colR[i] = col[0] * lit; colG[i] = col[1] * lit; colB[i] = col[2] * lit; } }
    }
  }
  // walkable = flat/gentle cells; outline = how much of the bounding box is walkable; relief = height spread in 16 m windows
  const zs = []; let walk = 0, cells = 0; for (let i = 0; i < W * H; i++) if (!Number.isNaN(top[i])) { cells++; if (cls[i] < 2) { walk++; zs.push(top[i]); } }
  zs.sort((a, b) => a - b); const q = (f) => zs[Math.floor(f * (zs.length - 1))];
  const relief = []; for (let y = 4; y < H - 4; y += 8) for (let x = 4; x < W - 4; x += 8) { const v = []; for (let yy = y - 4; yy < y + 4; yy++) for (let xx = x - 4; xx < x + 4; xx++) { const i = yy * W + xx; if (cls[i] < 2 && !Number.isNaN(top[i])) v.push(top[i]); } if (v.length > 40) relief.push(Math.max(...v) - Math.min(...v)); }
  relief.sort((a, b) => a - b);
  const cliffH = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (cls[i] !== 3) continue; let lo = 1e9; for (const j of [i - 1, i + 1, i - W, i + W]) if (cls[j] < 2) lo = Math.min(lo, top[j]); if (lo < 1e9) cliffH.push(top[i] - lo); }
  cliffH.sort((a, b) => a - b);
  const tot = Object.values(area).reduce((s, v) => s + v, 0);
  const r = { map, size: [Math.round(mx[0] - mn[0]), Math.round(mx[1] - mn[1])], solid_meshes: solid.length, blended_meshes: blended, blended_tri_share: +(blendedTris / Math.max(allTris, 1)).toFixed(2),
    slope_share: Object.fromEntries(CLASS.map(([n]) => [n, +((area[n] || 0) / tot).toFixed(2)])),
    walkable_heights: { p5: +q(0.05)?.toFixed(1), median: +q(0.5)?.toFixed(1), p95: +q(0.95)?.toFixed(1) }, bump_16m: { median: +(relief[relief.length >> 1] || 0).toFixed(1), p90: +(relief[Math.floor(relief.length * 0.9)] || 0).toFixed(1) },
    walkable_of_box: +(walk / (W * H)).toFixed(2), cliff_drop_median: +(cliffH[cliffH.length >> 1] || 0).toFixed(1),
    textures: Object.entries(texBy).map(([k, v]) => { const s = v.flat + v.gentle + v.steep + v.cliff; return { tex: k, m2: Math.round(s), on: Object.fromEntries(Object.entries(v).map(([c, a]) => [c, +(a / s).toFixed(2)])) }; }).sort((a, b) => b.m2 - a.m2).slice(0, 8) };
  results.push(r);
  console.log(`\n== ${map}  ${r.size.join('x')} m, ${r.solid_meshes} solid meshes (${r.blended_meshes} blended, ${(r.blended_tri_share * 100) | 0}% of tris)`);
  console.log(`   slopes ${JSON.stringify(r.slope_share)}  walkable ${(r.walkable_of_box * 100) | 0}% of the box  heights p5/med/p95 ${Object.values(r.walkable_heights).join('/')} m  bumps per 16 m med ${r.bump_16m.median} p90 ${r.bump_16m.p90} m  cliff drop med ${r.cliff_drop_median} m`);
  for (const t of r.textures) console.log(`   ${t.tex.padEnd(44)} ${String(t.m2).padStart(7)} m2  ${Object.entries(t.on).filter(([, v]) => v >= 0.05).map(([c, v]) => c + ' ' + ((v * 100) | 0) + '%').join(', ')}`);
  if (pngDir) { mkdirSync(pngDir, { recursive: true }); const S = 2, img = Buffer.alloc(W * S * H * S * 3); const zl = q(0.02) ?? 0, zh = Math.max(q(0.98) ?? 1, zl + 1);
    for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) { const cx = Math.floor(x / S), cy = H - 1 - Math.floor(y / S), i = cy * W + cx, o = (y * W * S + x) * 3; const z = top[i];
      if (Number.isNaN(z)) { img[o] = 110; img[o + 1] = 150; img[o + 2] = 200; continue; }
      const zx = (top[i + 1] ?? z) - z, zy = (top[i + W] ?? z) - z, shade = Math.max(0.35, Math.min(1.25, 0.85 - 0.12 * (Number.isNaN(zx) ? 0 : zx) + 0.12 * (Number.isNaN(zy) ? 0 : zy)));
      const t = Math.max(0, Math.min(1, (z - zl) / (zh - zl))); let c = cls[i] === 3 ? [95, 85, 80] : cls[i] === 2 ? [130, 115, 95] : [120 + 80 * t, 110 + 50 * t, 60 + 30 * t];
      if (colR[i] || colG[i] || colB[i]) c = [colR[i] * 1.15, colG[i] * 1.15, colB[i] * 1.15];   // real texture colour (blended, baked light)
      for (let k = 0; k < 3; k++) img[o + k] = Math.max(0, Math.min(255, c[k] * shade)); }
    const f = `${pngDir}/${map.replace(/^ours:.*[\\/]/, 'ours_').replace(/[&:]/g, '_')}.png`; png(f, W * S, H * S, img); console.log('   picture', f); }
}
if (args.includes('--json')) console.log(JSON.stringify(results, null, 1));
