// w3d-stack.mjs (7 Dec 2026): move lifted mesh chunks so a part of one building can sit on another, and drop the faces above a height.
const each = (b, s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), r = b.readUInt32LE(p + 4), n = r & 0x7fffffff; fn(t, p + 8, p + 8 + n); p += 8 + n; } };
const vec = (b, o) => [b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)];
const put = (b, o, v) => v.forEach((x, i) => b.writeFloatLE(x, o + i * 4));
const vertices = (b, s, e) => { let at; each(b, s, e, (t, p) => { if (t === 2 && at === undefined) at = p; }); return (i) => vec(b, at + i * 12); };

// min and max corner of all vertices in a run of mesh chunks
export function bounds(data) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  each(data, 0, data.length, (t, s, e) => each(data, s, e, (u, p, q) => {
    if (u === 2) for (let o = p; o + 12 <= q; o += 12) vec(data, o).forEach((v, a) => { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); });
  }));
  return { lo, hi };
}

// turn quarter turns about `from`, then put `from` at `to`
export function moveMeshes(data, from, to, turn = 0) {
  const out = Buffer.from(data), c = [1, 0, -1, 0][turn], s = [0, 1, 0, -1][turn];
  const dir = (v) => [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
  const point = (v) => dir([v[0] - from[0], v[1] - from[1], v[2] - from[2]]).map((x, a) => x + to[a]);
  const box = (o) => {   // min then max
    const a = point(vec(out, o)), b = point(vec(out, o + 12));
    put(out, o, a.map((v, i) => Math.min(v, b[i]))); put(out, o + 12, a.map((v, i) => Math.max(v, b[i])));
  };
  each(out, 0, out.length, (type, ms, me) => {
    const before = vertices(data, ms, me);
    each(out, ms, me, (t, p, q) => {
      if (t === 0x1f) { box(p + 76); put(out, p + 100, point(vec(out, p + 100))); }
      if (t === 2) for (let o = p; o + 12 <= q; o += 12) put(out, o, point(vec(out, o)));
      if (t === 3) for (let o = p; o + 12 <= q; o += 12) put(out, o, dir(vec(out, o)));
      if (t === 0x20) for (let o = p; o + 32 <= q; o += 32) {   // face: 3 vertex ids, surface, normal, plane distance
        const n = dir(vec(out, o + 16)), v = point(before(data.readUInt32LE(o)));
        put(out, o + 16, n); out.writeFloatLE(n[0] * v[0] + n[1] * v[1] + n[2] * v[2], o + 28);
      }
      // collision tree: move the node boxes (0x93). 0x92 is the face list and must not move.
      if (t === 0x90) each(out, p, q, (u, a, b) => { if (u === 0x93) for (let o = a; o + 32 <= b; o += 32) box(o); });
    });
  });
  return out;
}

// faces reaching above z are flattened to nothing: not drawn, nothing to bump into
export function dropAbove(data, z) {
  const out = Buffer.from(data);
  each(out, 0, out.length, (type, ms, me) => {
    const at = vertices(out, ms, me);
    each(out, ms, me, (t, p, q) => {
      if (t === 0x20) for (let o = p; o + 32 <= q; o += 32) {
        const ids = [0, 4, 8].map((k) => out.readUInt32LE(o + k));
        if (ids.some((i) => at(i)[2] > z)) { out.writeUInt32LE(ids[0], o + 4); out.writeUInt32LE(ids[0], o + 8); }
      }
    });
  });
  return out;
}

// faces reaching below z are flattened to nothing (keeps just the top of a building)
export function dropBelow(data, z) {
  const out = Buffer.from(data);
  each(out, 0, out.length, (type, ms, me) => {
    const at = vertices(out, ms, me);
    each(out, ms, me, (t, p, q) => {
      if (t === 0x20) for (let o = p; o + 32 <= q; o += 32) {
        const ids = [0, 4, 8].map((k) => out.readUInt32LE(o + k));
        if (ids.some((i) => at(i)[2] < z)) { out.writeUInt32LE(ids[0], o + 4); out.writeUInt32LE(ids[0], o + 8); }
      }
    });
  });
  return out;
}

// give a single lifted mesh another name, so one mesh can be used twice in a model
export function renameMesh(data, name) {
  const out = Buffer.from(data);
  each(out, 0, out.length, (type, ms, me) => each(out, ms, me, (t, p) => { if (t === 0x1f) { out.fill(0, p + 8, p + 24); out.write(name.slice(0, 15), p + 8, 15, 'latin1'); } }));
  return out;
}
