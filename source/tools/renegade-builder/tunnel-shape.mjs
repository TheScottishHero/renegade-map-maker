// tunnel-shape.mjs - how stock tunnels are SHAPED (22 Nov): cross-sections of the tunnel meshes of a stock map.
// For a mesh name group (Under V_TUN, Field TUNS, Mesa CAVE, Canyon NODTUNNEL ...): long axis by PCA of the vertices, then slices every
// 4 m along it. Per slice: width at floor level, max height, the ceiling profile (height at 0/25/50/75/100% across), wall lean
// (top width / floor width) and roughness (spread of wall offsets). Summary per group: arch ratio (centre height / side height),
// typical width/height, triangles per metre, how irregular the walls are.
// Usage: node tunnel-shape.mjs [C&C_Under V_TUN] [more map group pairs...]
import { readFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { terrainFile } from './structure-kits.mjs';
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function geometry(b, m) { const ch = kids(b, m.ds, m.de); const v = ch.find((k) => k.t === 2), t = ch.find((k) => k.t === 0x20); if (!v || !t) return null; const verts = []; for (let q = v.ds; q + 12 <= v.de; q += 12) verts.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]); const tris = []; for (let q = t.ds; q + 32 <= t.de; q += 32) tris.push([b.readUInt32LE(q), b.readUInt32LE(q + 4), b.readUInt32LE(q + 8)]); return { verts, tris }; }
const args = process.argv.slice(2); const pairs = []; for (let i = 0; i + 1 < args.length; i += 2) pairs.push([args[i], args[i + 1]]);
if (!pairs.length) pairs.push(['C&C_Under', 'V_TUN'], ['C&C_Field', 'TUNS'], ['C&C_Mesa', 'CAVE'], ['C&C_Canyon', 'NODTUNNEL'], ['C&C_Hourglass', 'INNERHALL'], ['C&C_Islands', 'ND_TUNELS']);
for (const [map, group] of pairs) {
  const b = readFileSync(terrainFile(map)); const ms = listMeshes(b).filter((m) => m.name.toUpperCase().replace(/[^A-Z_]/g, '').startsWith(group.toUpperCase()));
  const pts = [], tris = []; for (const m of ms) { const g = geometry(b, m); if (!g) continue; const off = pts.length; pts.push(...g.verts); tris.push(...g.tris.map((t) => t.map((i) => i + off))); }
  if (!pts.length) { console.log(map, group, 'no meshes'); continue; }
  // long axis (PCA in xy)
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  let sxx = 0, syy = 0, sxy = 0; for (const p of pts) { const x = p[0] - cx, y = p[1] - cy; sxx += x * x; syy += y * y; sxy += x * y; }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), ax = [Math.cos(ang), Math.sin(ang)], sd = [-ax[1], ax[0]];
  const local = pts.map((p) => [(p[0] - cx) * ax[0] + (p[1] - cy) * ax[1], (p[0] - cx) * sd[0] + (p[1] - cy) * sd[1], p[2]]);
  const along = local.map((p) => p[0]), Lmin = Math.min(...along), Lmax = Math.max(...along);
  const slices = [];
  for (let a = Lmin + 2; a < Lmax - 2; a += 4) {
    const sl = local.filter((p) => Math.abs(p[0] - a) < 2); if (sl.length < 8) continue;
    const zf = Math.min(...sl.map((p) => p[2])), zc = Math.max(...sl.map((p) => p[2])), H = zc - zf; if (H < 2) continue;
    const low = sl.filter((p) => p[2] < zf + H * 0.15), high = sl.filter((p) => p[2] > zf + H * 0.6);
    if (low.length < 2 || high.length < 2) continue;
    const wFloor = Math.max(...low.map((p) => p[1])) - Math.min(...low.map((p) => p[1])), wTop = Math.max(...high.map((p) => p[1])) - Math.min(...high.map((p) => p[1]));
    const lo = Math.min(...sl.map((p) => p[1])), hi = Math.max(...sl.map((p) => p[1])), W = hi - lo; if (W < 2) continue;
    const prof = [0, 0.25, 0.5, 0.75, 1].map((f) => { const y = lo + W * f, near = sl.filter((p) => Math.abs(p[1] - y) < Math.max(1, W * 0.08)); return near.length ? +(Math.max(...near.map((p) => p[2])) - zf).toFixed(1) : null; });
    const sideDist = sl.filter((p) => p[2] > zf + 1 && p[2] < zc - 1).map((p) => Math.abs(p[1] - (lo + hi) / 2)); const mean = sideDist.reduce((s, v) => s + v, 0) / Math.max(sideDist.length, 1);
    const rough = Math.sqrt(sideDist.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(sideDist.length, 1));
    slices.push({ W, H, wFloor, wTop, prof, rough });
  }
  const med = (k) => { const v = slices.map((s) => (typeof k === 'function' ? k(s) : s[k])).filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b); return v.length ? +v[Math.floor(v.length / 2)].toFixed(1) : null; };
  const arch = med((s) => (s.prof[0] !== null && s.prof[2] !== null && s.prof[0] > 0.5 ? s.prof[2] / Math.max(s.prof[0], s.prof[4] ?? s.prof[0]) : null));
  console.log(`${map.replace('C&C_', '').padEnd(10)} ${group.padEnd(10)} meshes ${ms.length}, ${tris.length} tris over ${(Lmax - Lmin).toFixed(0)} m (${(tris.length / Math.max(Lmax - Lmin, 1)).toFixed(1)} tris/m), slices ${slices.length}`);
  console.log(`   width ${med('W')} m (floor ${med('wFloor')}, top ${med('wTop')}), height ${med('H')} m, ceiling profile across (m above floor) ${JSON.stringify(slices.length ? [0, 1, 2, 3, 4].map((i) => med((s) => s.prof[i])) : [])}, centre/side ${arch}, wall roughness ${med('rough')} m`);
}
