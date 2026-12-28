// ground-cut.mjs (7 Dec 2026): a building floor laid level with the ground lets the snow show through, and a building sunk so that its
// entrance is flush has floors below ground. The ground is therefore removed exactly where a floor covers it.
export function triangles(data) {
  const out = [];
  const each = (s, e, fn) => { for (let p = s; p + 8 <= e;) { const t = data.readUInt32LE(p), n = data.readUInt32LE(p + 4) & 0x7fffffff; if (p + 8 + n > e) break; fn(t, p + 8, p + 8 + n); p += 8 + n; } };
  each(0, data.length, (type, s, e) => {
    if (type !== 0) return;
    let attr = 0, name = ''; const V = [], T = [];
    each(s, e, (t, a, b) => {
      if (t === 0x1f) { attr = data.readUInt32LE(a + 4); name = data.toString('latin1', a + 8, a + 24).split('\0')[0]; }
      if (t === 2) for (let q = a; q + 12 <= b; q += 12) V.push([data.readFloatLE(q), data.readFloatLE(q + 4), data.readFloatLE(q + 8)]);
      if (t === 0x20) for (let q = a; q + 32 <= b; q += 32) T.push([0, 4, 8].map((o) => data.readUInt32LE(q + o)));
    });
    if (!(attr & 0x1000)) for (const i of T) out.push({ name, attr, two: !!(attr & 0x2000), v: i.map((k) => V[k]) });
  });
  return out;
}

const PHYSICAL = 0x10;   // players stand on it: never cut the ground under a floor without this

// upward faces a player can stand on, whose height ends up from 0.45 m below the ground to just above it once the building is seated
// lowest: how far below the ground a face may lie and still be a floor. A part of our own objects that is under the ground is its foot, never a floor (28 Dec)
export function floorFaces(data, anchorZ, sink, lowest = -0.45) {
  return triangles(data).filter(({ attr, v: [a, b, c] }) => {
    if (!(attr & PHYSICAL)) return false;
    const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n);
    return len > 1e-6 && n[2] / len > 0.95 && [a, b, c].every((p) => p[2] - anchorZ - sink > lowest && p[2] - anchorZ - sink < 0.06);
  }).map((t) => t.v.map((p) => [p[0], p[1]]));
}

// the parts of a ground triangle (x, y, z) that lie outside a floor triangle (x, y)
export function subtract(tri, cut) {
  const area = (cut[1][0] - cut[0][0]) * (cut[2][1] - cut[0][1]) - (cut[2][0] - cut[0][0]) * (cut[1][1] - cut[0][1]);
  if (Math.abs(area) < 1e-9) return [tri];
  for (const a of [0, 1]) if (Math.max(...tri.map((p) => p[a])) <= Math.min(...cut.map((p) => p[a])) || Math.min(...tri.map((p) => p[a])) >= Math.max(...cut.map((p) => p[a]))) return [tri];
  const ccw = area > 0 ? cut : [cut[0], cut[2], cut[1]];
  const clip = (poly, side) => poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length], s = side(p), t = side(q), keep = s >= 0 ? [p] : [];
    if ((s > 0 && t < 0) || (s < 0 && t > 0)) keep.push(p.map((v, k) => +(v + (q[k] - v) * (s / (s - t))).toFixed(4)));
    return keep;
  });
  const outside = [];
  let rest = tri;
  for (let e = 0; e < 3 && rest.length >= 3; e++) {
    const a = ccw[e], b = ccw[(e + 1) % 3], inside = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const out = clip(rest, (p) => -inside(p));
    for (let k = 1; k + 1 < out.length; k++) outside.push([out[0], out[k], out[k + 1]]);
    rest = clip(rest, inside);
  }
  const overlap = rest.length >= 3 && rest.some((p, i) => i > 1 && Math.abs((rest[i - 1][0] - rest[0][0]) * (p[1] - rest[0][1]) - (p[0] - rest[0][0]) * (rest[i - 1][1] - rest[0][1])) > 1e-6);
  return overlap ? outside : [tri];
}
