// one-mesh.mjs (28 Dec 2026, the owner: frame drop on Twin Falls). A bush of the game is ten little sheets, each a piece of its own: 57 bushes were 570 calls
// to the graphics card. oneMesh() gives the same model with all its sheets in one piece. Same corners, same picture, same light.
// It returns null, and the model stays as it was, unless every piece has the same material, picture and flags and nothing in it moves.
const HEAD = 8, chunks = (b, s, e) => { const out = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), l = raw & 0x7fffffff; if (p + 8 + l > e) return null; out.push({ id: b.readUInt32LE(p), box: raw >>> 31 === 1, a: p + 8, b: p + 8 + l }); p += 8 + l; } return out; };
const pack = (id, box, data) => { const h = Buffer.alloc(HEAD); h.writeUInt32LE(id, 0); h.writeUInt32LE((data.length | (box ? 0x80000000 : 0)) >>> 0, 4); return Buffer.concat([h, data]); };
const turn = ([x, y, z, w], [a, b, c]) => { const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]; return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]; };
const three = (b, p) => [0, 4, 8].map((k) => b.readFloatLE(p + k)), text = (b, p, n) => b.toString('latin1', p, p + n).split('\0')[0].toUpperCase();
// does a recording move anything? More than a centimetre, or half a degree, counts
const moves = (b, c) => (chunks(b, c.a, c.b) ?? [{ id: -1 }]).some((q) => { if (q.id === 0x201) return false; if (q.id !== 0x202) return true; const n = b.readUInt16LE(q.a + 2) - b.readUInt16LE(q.a) + 1, w = b.readUInt16LE(q.a + 4); for (let k = w; k < n * w; k++) if (Math.abs(b.readFloatLE(q.a + 12 + k * 4) - b.readFloatLE(q.a + 12 + (k % w) * 4)) > 0.01) return true; return false; });
const PER = { 2: 12, 3: 12, 0x20: 32, 0x22: 4 }, SAME = [0x28, 0x2a, 0x29, 0x30];
export function oneMesh(b) {
  const top = chunks(b, 0, b.length); if (!top || top.some((c) => ![0, 0x100, 0x200, 0x700].includes(c.id) || c.id === 0x200 && moves(b, c))) return null;   // a bush carries a recording in which nothing moves: left out
  const meshes = top.filter((c) => c.id === 0), H = top.filter((c) => c.id === 0x100), L = top.filter((c) => c.id === 0x700); if (meshes.length < 2 || H.length !== 1 || L.length !== 1) return null;
  const pivots = chunks(b, H[0].a, H[0].b).find((c) => c.id === 0x102), P = []; for (let p = pivots.a; p < pivots.b; p += 60) P.push({ up: b.readInt32LE(p + 16), at: three(b, p + 20), q: [44, 48, 52, 56].map((k) => b.readFloatLE(p + k)) });
  const place = (i, v, move = true) => { for (let k = i, n = 0; k >= 0 && P[k] && n < 50; k = P[k].up, n++) { v = turn(P[k].q, v); if (move) v = v.map((c, j) => c + P[k].at[j]); } return v; };
  const lods = chunks(b, L[0].a, L[0].b), arrays = lods.filter((c) => c.id === 0x702); if (arrays.length !== 1 || lods.some((c) => ![0x701, 0x702].includes(c.id))) return null;
  const inside = chunks(b, arrays[0].a, arrays[0].b), bones = new Map(inside.filter((c) => c.id === 0x704).map((c) => [text(b, c.a + 4, 32).split('.').pop(), b.readUInt32LE(c.a)])); if (bones.size !== meshes.length) return null;
  const parts = []; let kind = null;
  for (const m of meshes) {
    const c = chunks(b, m.a, m.b), by = new Map(c.map((q) => [q.id, q])), h = by.get(0x1f), pass = by.get(0x38); if (!h || !pass || by.size !== c.length || c.some((q) => ![0x1f, 0x38, ...SAME, 2, 3, 0x20, 0x22].includes(q.id))) return null;
    const verts = b.readUInt32LE(h.a + 44), tris = b.readUInt32LE(h.a + 40), inner = chunks(b, pass.a, pass.b), stage = inner.find((q) => q.id === 0x48), st = stage && chunks(b, stage.a, stage.b), uv = st?.find((q) => q.id === 0x4a);
    if (!uv || uv.b - uv.a !== verts * 8 || st.some((q) => q.id !== 0x4a && q.b - q.a !== 4) || inner.some((q) => q.id !== 0x48 && q.b - q.a !== 4)) return null;   // one material for the whole piece, no colours of its own
    if ([2, 3, 0x20, 0x22].some((id) => !by.has(id) || by.get(id).b - by.get(id).a !== PER[id] * (id === 0x20 ? tris : verts))) return null;
    const sig = [b.subarray(h.a, h.a + 8), b.subarray(h.a + 48, h.a + 76), ...SAME.map((id) => (by.has(id) ? b.subarray(by.get(id).a, by.get(id).b) : Buffer.alloc(1))), ...inner.filter((q) => q !== stage).map((q) => b.subarray(q.a, q.b)), ...st.filter((q) => q !== uv).map((q) => b.subarray(q.a, q.b))].map((q) => q.toString('hex')).join('|');
    if (kind !== null && kind !== sig) return null; kind = sig; const bone = bones.get(text(b, h.a + 8, 16)); if (bone === undefined || b.readUInt32LE(h.a + 4) & 0x00ff0000) return null;   // a skin or a mesh that turns to the viewer stays as it is
    parts.push({ c, by, h, pass, inner, stage, st, uv, verts, tris, bone });
  }
  const V = [], N = [], T = [], S = [], U = []; let first = 0;
  const put = (v) => { const o = Buffer.alloc(12); v.forEach((q, k) => o.writeFloatLE(q, k * 4)); return o; };
  for (const p of parts) {
    const from = (id) => p.by.get(id).a; for (let k = 0; k < p.verts; k++) { V.push(place(p.bone, three(b, from(2) + k * 12))); N.push(put(place(p.bone, three(b, from(3) + k * 12), false))); const s = Buffer.alloc(4); s.writeUInt32LE(b.readUInt32LE(from(0x22) + k * 4) + first); S.push(s); }
    for (let k = 0; k < p.tris; k++) { const t = Buffer.from(b.subarray(from(0x20) + k * 32, from(0x20) + k * 32 + 32)); for (let j = 0; j < 3; j++) t.writeUInt32LE(t.readUInt32LE(j * 4) + first, j * 4); const n = place(p.bone, three(t, 16), false), v = V[t.readUInt32LE(0)]; put(n).copy(t, 16); t.writeFloatLE(n.reduce((s, q, j) => s + q * v[j], 0), 28); T.push(t); }
    U.push(b.subarray(p.uv.a, p.uv.b)); first += p.verts;
  }
  if (first > 65000) return null; const lo = [0, 1, 2].map((k) => Math.min(...V.map((v) => v[k]))), hi = [0, 1, 2].map((k) => Math.max(...V.map((v) => v[k]))), mid = lo.map((v, k) => (v + hi[k]) / 2);
  const f = parts[0], head = Buffer.from(b.subarray(f.h.a, f.h.b)); head.writeUInt32LE(T.length, 40); head.writeUInt32LE(first, 44); put(lo).copy(head, 76); put(hi).copy(head, 88); put(mid).copy(head, 100); head.writeFloatLE(Math.max(...V.map((v) => Math.hypot(...v.map((q, k) => q - mid[k])))), 112);
  const NEW = { 0x1f: head, 2: Buffer.concat(V.map(put)), 3: Buffer.concat(N), 0x20: Buffer.concat(T), 0x22: Buffer.concat(S) }, raw = (c) => pack(c.id, c.box, b.subarray(c.a, c.b));
  const stage = pack(0x48, true, Buffer.concat(f.st.map((q) => (q === f.uv ? pack(0x4a, false, Buffer.concat(U)) : raw(q))))), pass = pack(0x38, true, Buffer.concat(f.inner.map((q) => (q === f.stage ? stage : raw(q)))));
  const mesh = pack(0, true, Buffer.concat(f.c.map((c) => (NEW[c.id] ? pack(c.id, false, NEW[c.id]) : c === f.pass ? pass : raw(c)))));
  let kept = false; const array = pack(0x702, true, Buffer.concat(inside.flatMap((c) => { const d = Buffer.from(b.subarray(c.a, c.b)); if (c.id === 0x703) d.writeUInt32LE(1, 0); else if (c.id === 0x704) { if (kept || !text(d, 4, 32).endsWith('.' + text(b, f.h.a + 8, 16))) return []; kept = true; d.writeUInt32LE(0, 0); } return [pack(c.id, c.box, d)]; })));
  if (!kept || P[0].at.some((v) => v) || Math.abs(P[0].q[3]) < 0.9999) return null;
  return Buffer.concat([...top.filter((c) => c.id === 0x100).map(raw), mesh, pack(0x700, true, Buffer.concat(lods.map((c) => (c === arrays[0] ? array : raw(c)))))]);
}
