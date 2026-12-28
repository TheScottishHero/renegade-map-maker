import { KIT_ROOT } from './kit-root.mjs';
// map-view.mjs - looks inside any map terrain without the game.
//   node map-view.mjs <terrain.w3d> layers <out.png>                      top view; floors with a floor above them (tunnels, ledges, bridges) in colour by height
//   node map-view.mjs <terrain.w3d> eye <out.png> x,y,z tx,ty,tz [fov]    3D view from a point
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { deflateSync } from "node:zlib";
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
const TEXDIRS = [(KIT_ROOT + '/tools/game-data/Archive/always/')];
const avgCache = new Map();
function texAvg(name) { if (avgCache.has(name)) return avgCache.get(name); let col = null; const base = name.replace(/.(tga|dds)$/i, '');
  for (const dir of TEXDIRS) { const f = dir + base + '.dds'; if (!existsSync(f)) continue; const b = readFileSync(f); const fcc = b.toString('latin1', 84, 88), w = b.readUInt32LE(16), h = b.readUInt32LE(12);
    const bs = fcc === 'DXT1' ? 8 : 16, off = fcc === 'DXT1' ? 0 : 8, n = Math.max(1, (w / 4) * (h / 4)); let r = 0, g = 0, bl = 0, k = 0;
    for (let i = 0; i < n && 128 + i * bs + off + 4 <= b.length; i += Math.max(1, n >> 12)) { for (const e of [0, 2]) { const v = b.readUInt16LE(128 + i * bs + off + e); r += ((v >> 11) & 31) * 255 / 31; g += ((v >> 5) & 63) * 255 / 63; bl += (v & 31) * 255 / 31; k++; } }
    if (k) col = [r / k, g / k, bl / k]; break; }
  avgCache.set(name, col); return col; }

const [file, mode, out, a, b, fov = "75"] = process.argv.slice(2);
const only = process.env.ONLY && new RegExp(process.env.ONLY, "i"); const ms = meshes(readFileSync(file)).filter((m) => !only || only.test(m.name));
const sub = (p, q) => [p[0]-q[0], p[1]-q[1], p[2]-q[2]], dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const cross = (p, q) => [p[1]*q[2]-p[2]*q[1], p[2]*q[0]-p[0]*q[2], p[0]*q[1]-p[1]*q[0]], unit = (p) => { const L = Math.hypot(...p) || 1; return p.map((v) => v / L); };
const tris = [];
for (const m of ms) for (const t of m.t) { const P = [m.v[t[0]], m.v[t[1]], m.v[t[2]]]; const n = unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))); tris.push({ P, n, col: texAvg(m.names[0] || "") || [150, 140, 120] }); }
function raster(W, H, pts, fn) { const [A, B, C] = pts; const den = (B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]); if (Math.abs(den) < 1e-9) return;
  for (let y = Math.max(0, Math.floor(Math.min(A[1],B[1],C[1]))); y <= Math.min(H-1, Math.ceil(Math.max(A[1],B[1],C[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0],B[0],C[0]))); x <= Math.min(W-1, Math.ceil(Math.max(A[0],B[0],C[0]))); x++) {
    const l1 = ((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/den, l2 = ((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/den, l3 = 1-l1-l2; if (l1 >= -0.001 && l2 >= -0.001 && l3 >= -0.001) fn(y*W+x, l1, l2, l3); } }
if (mode === "layers") {
  let mn = [1e9, 1e9], mx = [-1e9, -1e9]; for (const t of tris) for (const p of t.P) for (let k = 0; k < 2; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
  const S = 3, W = Math.ceil((mx[0]-mn[0])*S)+1, H = Math.ceil((mx[1]-mn[1])*S)+1, floors = new Map();
  const toPx = (p) => [(p[0]-mn[0])*S, (mx[1]-p[1])*S];
  for (const t of tris) if (t.n[2] > 0.75) raster(W, H, t.P.map(toPx), (i, l1, l2, l3) => { const z = l1*t.P[0][2]+l2*t.P[1][2]+l3*t.P[2][2]; (floors.get(i) ?? floors.set(i, []).get(i)).push(z); });
  const img = Buffer.alloc(W*H*3, 30);
  for (const [i, zs] of floors) { zs.sort((p, q) => p - q); const top = zs.at(-1); const under = zs.find((z) => top - z > 2.5);
    let c; if (under === undefined) { const g = Math.max(50, Math.min(220, 90 + top * 1.6)); c = [g, g, g]; } else { const h = Math.max(0, Math.min(1, (under + 15) / 60)); c = [255*h, 200*(1-Math.abs(h-0.5)*2)+40, 255*(1-h)]; }
    img[i*3] = c[0]; img[i*3+1] = c[1]; img[i*3+2] = c[2]; }
  png(out, W, H, img); console.log("origin x", mn[0].toFixed(0), "top y", mx[1].toFixed(0), "pixels per metre", S, W, H);
} else {
  const eye = a.split(",").map(Number), f = unit(sub(b.split(",").map(Number), eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f);
  const W = 1200, H = 750, K = W / 2 / Math.tan(Number(fov) * Math.PI / 360), depth = new Float32Array(W*H).fill(Infinity), img = Buffer.alloc(W*H*3);
  for (let i = 0; i < W*H; i++) { img[i*3] = 150; img[i*3+1] = 180; img[i*3+2] = 215; }
  for (const t of tris) {
    let poly = t.P.map((p) => { const d = sub(p, eye); return [dot(d, r), dot(d, u), dot(d, f)]; }), clip = [];
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i+1)%poly.length]; if (p[2] > 0.3) clip.push(p); if ((p[2] > 0.3) !== (q[2] > 0.3)) { const s = (0.3-p[2])/(q[2]-p[2]); clip.push(p.map((v, k) => v+(q[k]-v)*s)); } }
    const light = 0.45 + 0.55 * Math.abs(dot(t.n, unit([0.4, -0.3, 0.85])));
    for (let i = 2; i < clip.length; i++) { const three = [clip[0], clip[i-1], clip[i]]; const scr = three.map((p) => [W/2 + p[0]/p[2]*K, H/2 - p[1]/p[2]*K]);
      raster(W, H, scr, (j, l1, l2, l3) => { const z = 1 / (l1/three[0][2] + l2/three[1][2] + l3/three[2][2]); if (z < depth[j]) { depth[j] = z; const fade = Math.max(0.55, 1 - z/600); for (let k = 0; k < 3; k++) img[j*3+k] = Math.min(255, t.col[k]*light*fade*1.25); } }); }
  }
  png(out, W, H, img);
}
