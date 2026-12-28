// drawn-meshes.mjs (7 Dec 2026): the vertices of a W3D model WHERE THE GAME DRAWS THEM. In a model with a hierarchy each mesh's
// vertices are relative to a bone; the bone's offset and turn (and its parents') must be applied. Hidden meshes are left out.
// Ignoring this put cryo tanks, the AC unit and two rock types up to 2 m off the ground (the owner's photos, 7 Dec).
const HIDDEN = 0x1000, SKIN = 0x20000;   // skins are cloth held up by their own bones: never what an object stands on

function chunks(b, s, e, fn) {
  for (let p = s; p + 8 <= e;) {
    const type = b.readUInt32LE(p), n = b.readUInt32LE(p + 4) & 0x7fffffff, ds = p + 8, de = ds + n;
    if (de > e) break;
    fn(type, ds, de);
    p = de;
  }
}
const text = (b, o, n) => b.toString('latin1', o, o + n).split('\0')[0];
export const turn = ([x, y, z, w], v) => {
  const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]];
};

export function drawnMeshes(buf) {
  const pivots = [], bones = new Map(), meshes = [];
  chunks(buf, 0, buf.length, (type, ds, de) => {
    if (type === 0x100) chunks(buf, ds, de, (t, s, e) => {
      if (t === 0x102) for (let o = s; o + 60 <= e; o += 60) pivots.push({ parent: buf.readInt32LE(o + 16),
        t: [0, 1, 2].map((i) => buf.readFloatLE(o + 20 + i * 4)), q: [0, 1, 2, 3].map((i) => buf.readFloatLE(o + 44 + i * 4)) });
    });
    if (type === 0x700) chunks(buf, ds, de, (t, s, e) => { if (t === 0x702) chunks(buf, s, e, (u, s2) => { if (u === 0x704) bones.set(text(buf, s2 + 4, 32).toUpperCase(), buf.readUInt32LE(s2)); }); });
    if (type === 0) {
      const m = { name: '', container: '', attr: 0, local: [], tris: [] };
      chunks(buf, ds, de, (t, s, e) => {
        if (t === 0x1f) { m.attr = buf.readUInt32LE(s + 4); m.name = text(buf, s + 8, 16); m.container = text(buf, s + 24, 16); }
        if (t === 0x20) for (let q = s; q + 32 <= e; q += 32) m.tris.push([buf.readUInt32LE(q), buf.readUInt32LE(q + 4), buf.readUInt32LE(q + 8)]);
        if (t === 2) for (let q = s; q + 12 <= e; q += 12) m.local.push([buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]);
      });
      meshes.push(m);
    }
  });
  const toModel = (i, v) => {
    for (let n = 0; i > 0 && pivots[i] && n < 64; i = pivots[i].parent, n++) v = turn(pivots[i].q, v).map((x, a) => x + pivots[i].t[a]);
    return v;
  };
  // DTANK, DTANKTOP: the destroyed look of TANK, kept inside the same model
  const destroyed = (m) => m.name.startsWith('D') && meshes.some((o) => m.name.slice(1).startsWith(o.name));
  return meshes.filter((m) => !(m.attr & (HIDDEN | SKIN)) && m.local.length && !destroyed(m)).map((m) => {
    const bone = bones.get((m.container + '.' + m.name).toUpperCase()) ?? 0;
    const verts = m.local.map((v) => toModel(bone, v));
    return { name: m.name, attr: m.attr, tris: m.tris, verts, min: [0, 1, 2].map((a) => Math.min(...verts.map((v) => v[a]))), max: [0, 1, 2].map((a) => Math.max(...verts.map((v) => v[a]))) };
  });
}
