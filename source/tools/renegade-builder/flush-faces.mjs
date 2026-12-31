// flush-faces.mjs (31 Dec 2026, the owner, with a photo of a gatehouse: "wall glitching out"). A door frame lay in exactly the same plane as the wall
// it stands in. The game cannot tell which of the two is in front, so it shows one in this dot and the other in the next, and it flickers as somebody walks.
// lift() finds faces that look the same way, lie in one plane, overlap and have different pictures, and brings the smaller one forward by a finger's width.
//   node flicker-check.mjs              every built piece: what still flickers          node flicker-check.mjs rl-castlegate
const SAME = 0.0045, OUT = 0.012, LEAST = 0.002;   // metres apart that still flicker, metres brought forward, square metres of overlap worth it
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// the part two flat triangles share
function shared(A, B) {
  let P = area(A) < 0 ? [...A].reverse() : A; const Q = area(B) < 0 ? [...B].reverse() : B;
  for (let i = 0; i < 3 && P.length; i++) { const a = Q[i], b = Q[(i + 1) % 3], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = [];
    P.forEach((p, k) => { const q = P[(k + 1) % P.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if (s * t < 0) { const f = s / (s - t); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } }); P = out; }
  return P.length > 2 ? Math.abs(area(P)) : 0;
}
// parts: [{ texture, verts, tris }]. Gives patches (faces of one picture in one plane that hang together) and which of them lie on each other
export function flush(parts, near = SAME) {
  const by = new Map(), patches = [], foot = parts.reduce((z, m) => m.tris.reduce((q, t) => Math.min(q, ...t.map((v) => m.verts[v][2])), z), Infinity);
  parts.forEach((m, part) => m.tris.forEach((t, i) => { const p = t.map((v) => m.verts[v]), c = cross(sub(p[1], p[0]), sub(p[2], p[0])), l = Math.hypot(...c); if (l < 1e-5) return; const n = c.map((v) => v / l); if (n[2] < -0.9 && p[0][2] < foot + 0.03) return;   /* the underside stands on the ground: nobody sees it */ const k = n.map((v) => Math.round(v * 50) + 0).join(); if (!by.has(k)) by.set(k, []); by.get(k).push({ part, i, p, n, d: dot(n, p[0]), size: l / 2 }); }));
  for (const list of by.values()) {
    if (new Set(list.map((q) => parts[q.part].texture)).size < 2) continue;
    const n = list[0].n, u = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : (() => { const c = cross([0, 0, 1], n), l = Math.hypot(...c); return c.map((v) => v / l); })(), v = cross(n, u);
    list.sort((a, b) => a.d - b.d); for (const q of list) { q.f = q.p.map((p) => [dot(p, u), dot(p, v)]); q.b = [0, 1].flatMap((k) => [Math.min(...q.f.map((p) => p[k])), Math.max(...q.f.map((p) => p[k]))]); }
    const up = list.map((_, k) => k), root = (k) => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; }, corner = new Map(), hits = [];
    list.forEach((q, k) => { for (const p of q.p) { const c = parts[q.part].texture + '|' + p.map((w) => Math.round(w * 500)).join(); if (corner.has(c)) up[root(k)] = root(corner.get(c)); else corner.set(c, k); } });
    list.forEach((q, k) => { for (let j = k + 1; j < list.length && list[j].d - q.d < near; j++) { const r = list[j]; if (parts[q.part].texture === parts[r.part].texture || q.b[0] >= r.b[1] || r.b[0] >= q.b[1] || q.b[2] >= r.b[3] || r.b[2] >= q.b[3]) continue; const s = shared(q.f, r.f); if (s > LEAST / 8) hits.push([k, j, s]); } });
    if (!hits.length) continue;
    const of = new Map(); list.forEach((q, k) => { const r = root(k); if (!of.has(r)) of.set(r, { n, faces: [], size: 0, on: new Map() }); const P = of.get(r); P.faces.push(q); P.size += q.size; });
    for (const [k, j, s] of hits) { const a = of.get(root(k)), b = of.get(root(j)); if (a === b) continue; a.on.set(b, (a.on.get(b) ?? 0) + s); b.on.set(a, (b.on.get(a) ?? 0) + s); }
    patches.push(...[...of.values()].filter((P) => [...P.on.values()].some((s) => s > LEAST)));
  }
  return patches;
}
// parts: [[picture, { verts, tris, uvs }]], as base-pieces.mjs draws them. Changed in place
export function lift(meshes) {
  const parts = meshes.filter(([t]) => !t.includes('=')).map(([texture, m]) => ({ texture, verts: m.verts, tris: m.tris, m })), was = new Map(); let moved = 0;
  for (let turn = 0; turn < 8; turn++) {
    const patches = flush(parts, 0.007); if (!patches.length) break;
    const rank = new Map(); for (const P of patches.sort((a, b) => b.size - a.size)) rank.set(P, Math.max(0, ...[...P.on].filter(([Q, s]) => s > LEAST && rank.has(Q)).map(([Q]) => rank.get(Q) + 1)));
    for (const [P, r] of rank) if (r) { moved++; for (const q of P.faces) { const { m } = parts[q.part], id = q.part + '|' + q.i; if (!was.has(id)) was.set(id, { m, i: q.i, p: q.p }); m.tris[q.i] = m.tris[q.i].map((v) => { m.verts.push(m.verts[v].map((w, k) => w + P.n[k] * (OUT + turn * 0.005) * r)); m.uvs.push(m.uvs[v]); return m.verts.length - 1; }); } }
  }
  // a face that leaves its neighbours leaves a slit one can see through: a narrow strip from where its edge was to where it is now closes it
  const strips = new Set(), rim = new Map(), key = (p) => p.map((w) => Math.round(w * 2000)).join();
  for (const { m, i, p } of was.values()) { const t = m.tris[i], far = t.map((v) => m.verts[v]), step = key(sub(far[0], p[0])); p.forEach((a, k) => { const j = (k + 1) % 3, b = p[j], back = [step, key(b), key(a)].join('|'); if (rim.has(back)) rim.delete(back); else rim.set([step, key(a), key(b)].join('|'), { m, v: [a, b, far[j], far[k]], uv: [m.uvs[t[k]], m.uvs[t[j]], m.uvs[t[j]], m.uvs[t[k]]] }); }); }
  for (const { m, v, uv } of rim.values()) { const o = m.verts.length; m.verts.push(...v); m.uvs.push(...uv); const two = [[o, o + 1, o + 2], [o, o + 2, o + 3]]; m.tris.push(...two); two.forEach((t) => strips.add(t)); }
  // where something else lies in the strip's own plane there is no slit, and the strip would flicker
  for (let turn = 0; turn < 4 && strips.size; turn++) { const drop = new Set(flush(parts).flatMap((P) => P.faces.map((q) => parts[q.part].m.tris[q.i])).filter((t) => strips.has(t))); if (!drop.size) break; for (const { m } of parts) for (let i = m.tris.length; i--;) if (drop.has(m.tris[i])) m.tris.splice(i, 1); }
  return moved;
}
