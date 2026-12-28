// find-gaps.mjs (25 Nov 2026): look for HOLES in a built map: ground columns (x,y) with no collision surface at all.
// Fires a vertical ray on a grid and reports clusters of columns with zero hits (a player would fall out of the map there), per region.
// Usage: node find-gaps.mjs <map.mix> [x0 x1 y0 y1 step]   default: whole play area x -150..150, y -125..125, step 1
const { readMix } = await import('./mix-lib.mjs');
const [mixPath, ...a] = process.argv.slice(2); const [x0, x1, y0, y1, st] = a.length ? a.map(Number) : [-150, 150, -125, 125, 1];
const m = readMix(mixPath); const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const tris = []; let i = 0;
while (i + 8 <= buf.length) { const id = buf.readUInt32LE(i); let sz = buf.readUInt32LE(i + 4); const sub = !!(sz & 0x80000000); sz &= 0x7fffffff;
  if (id === 0 && sub) { let j = i + 8, end = i + 8 + sz, attr = 0, V = null, T = null; while (j + 8 <= end) { const cid = buf.readUInt32LE(j), cs = buf.readUInt32LE(j + 4) & 0x7fffffff; if (cid === 0x1f) attr = buf.readUInt32LE(j + 12); if (cid === 2) V = [j + 8, cs / 12]; if (cid === 0x20) T = [j + 8, cs / 32]; j += 8 + cs; }
    if (V && T && (attr & 0x10)) for (let t = 0; t < T[1]; t++) { const p = T[0] + t * 32; tris.push([buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map((k) => { const q = V[0] + k * 12; return [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]; })); } }
  i += 8 + sz; }
const C = 4, grid = new Map(), key = (cx, cy) => cx * 100003 + cy;
for (const t of tris) { const xs = t.map((v) => v[0]), ys = t.map((v) => v[1]); for (let cx = Math.floor(Math.min(...xs) / C); cx <= Math.floor(Math.max(...xs) / C); cx++) for (let cy = Math.floor(Math.min(...ys) / C); cy <= Math.floor(Math.max(...ys) / C); cy++) { const k = key(cx, cy); (grid.get(k) || grid.set(k, []).get(k)).push(t); } }
const hit = (x, y) => { for (const [A, B, Cc] of grid.get(key(Math.floor(x / C), Math.floor(y / C))) || []) { const d = (B[1] - Cc[1]) * (A[0] - Cc[0]) + (Cc[0] - B[0]) * (A[1] - Cc[1]); if (Math.abs(d) < 1e-9) continue; const l1 = ((B[1] - Cc[1]) * (x - Cc[0]) + (Cc[0] - B[0]) * (y - Cc[1])) / d, l2 = ((Cc[1] - A[1]) * (x - Cc[0]) + (A[0] - Cc[0]) * (y - Cc[1])) / d; if (l1 >= -1e-6 && l2 >= -1e-6 && 1 - l1 - l2 >= -1e-6) return true; } return false; };
const holes = []; for (let x = x0; x <= x1; x += st) for (let y = y0; y <= y1; y += st) if (!hit(x, y)) holes.push([x, y]);
// cluster holes that touch (within 1.5 steps)
const cl = []; for (const h of holes) { let c = cl.find((q) => q.pts.some((p) => Math.hypot(p[0] - h[0], p[1] - h[1]) <= st * 1.5)); if (!c) cl.push(c = { pts: [] }); c.pts.push(h); }
console.log(`triangles with collision: ${tris.length}; columns tested: ${Math.round(((x1 - x0) / st + 1) * ((y1 - y0) / st + 1))}; columns with NO surface: ${holes.length}; clusters: ${cl.length}`);
for (const c of cl.sort((p, q) => q.pts.length - p.pts.length).slice(0, 25)) { const xs = c.pts.map((p) => p[0]), ys = c.pts.map((p) => p[1]); console.log(`  hole ${c.pts.length} columns: x ${Math.min(...xs)}..${Math.max(...xs)}, y ${Math.min(...ys)}..${Math.max(...ys)}`); }
