// grass-edges.mjs (29 Dec 2026, the owner: "add some grass effects to that ... snow desert city etc"): tufts where the soft ground meets the stone of a cliff.
// Every land has its own: green grass, grass with frost on it, dry straw, weeds in a city. They stand ONLY on that edge (over the top of a cliff and at its foot),
// never on a road, never in the open, never inside a tunnel. A player walks through them and they stop no bullet.
// The game has one picture of a tuft (desergrass1). The other colours are made from it on every machine, so no game picture is stored in the package.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lookOf } from './themes.mjs';
import { mixAt } from './soft-joins.mjs';

const SOURCE = fileURLToPath(new URL('../game-data/Archive/always/desergrass1.dds', import.meta.url));
// colour: what the light of the picture is multiplied with [red, green, blue]; high: how tall in metres; every: one try per so many square metres of edge
export const TUFTS = {
  grass: { picture: 'pws_tuftgreen', colour: [0.5, 0.78, 0.42], high: [0.45, 0.95], every: 0.6 },
  village: { picture: 'pws_tuftgreen', colour: [0.5, 0.78, 0.42], high: [0.45, 0.9], every: 0.6 },
  town: { picture: 'pws_tuftgreen', colour: [0.5, 0.78, 0.42], high: [0.4, 0.8], every: 0.6 },
  snow: { picture: 'pws_tuftfrost', colour: [1.1, 1.35, 1.95], high: [0.35, 0.7], every: 0.6 },
  desert: { picture: 'desergrass1', high: [0.4, 0.85], every: 0.6 },
  city: { picture: 'pws_tuftweed', colour: [0.46, 0.52, 0.4], high: [0.35, 0.75], every: 0.6 },
};
export const MOST = 2400, TOP = 14, CLUMP = 2.6;   // tufts in a map: 9600 small triangles in two dozen pieces. Above TOP metres nobody stands beside them: that is the far mountains
const BARREN = /lava|lvrock|scorch|ash/i;   // nothing grows on lava or burnt rock
export const tuftsFor = (d) => { const look = lookOf(d), t = TUFTS[d.look?.theme ?? 'snow']; return t && d.terrain?.tufts !== false && !d.look?.pavedCity && !d.terrain?.network?.grid &&   /* a city of streets has no cliffs to speak of, and not a triangle to spare */
    !BARREN.test([look.ground, look.rock, look.caveRock].join()) ? t : null; };

// the game's tuft in another colour: only the colours of each little block are changed, the see-through part stays bit for bit
export function recolour(bytes, [r, g, b]) {
  const out = Buffer.from(bytes); if (out.toString('latin1', 84, 88) !== 'DXT5') return out;
  const mul = (v) => { const c = [(v >> 11) & 31, (v >> 5) & 63, v & 31], most = [31, 63, 31]; const [x, y, z] = c.map((q, k) => Math.max(0, Math.min(most[k], Math.round(q * [r, g, b][k])))); return (x << 11) | (y << 5) | z; };
  for (let o = 128; o + 16 <= out.length; o += 16) for (const k of [8, 10]) out.writeUInt16LE(mul(out.readUInt16LE(o + k)), o + k);   // with alpha blocks beside them the order of the two colours means nothing
  return out;
}
// [file name, bytes] of a picture made here, or null when the name is not one of ours
export function tuftPicture(name) { const t = Object.values(TUFTS).find((q) => q.colour && q.picture === name.toLowerCase().replace(/\.(tga|dds)$/, '')); return t && existsSync(SOURCE) ? recolour(readFileSync(SOURCE), t.colour) : null; }

const roll = (a, b, c) => { let h = (Math.round(a * 64) * 73856093) ^ (Math.round(b * 64) * 19349663) ^ ((c + 1) * 83492791); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export function grassEdges(meshes, d) {
  const kind = tuftsFor(d); if (!kind) return [];
  const look = lookOf(d), stone = new Set([look.rock, look.caveRock].filter((t) => t && t !== look.ground)), way = new Set([look.dirt, look.gravel, look.conc].filter((t) => t && t !== look.ground && !stone.has(t))), found = [];
  for (const m of meshes) {
    if (!/^PW_FG\d/.test(m.name) || m.passes?.some((p) => p.add) || !m.passes?.some((p) => stone.has(p.texture))) continue;
    const share = m.verts.map((_, i) => { const x = mixAt(m, i); let s = 0, w = 0; for (const t in x) { if (stone.has(t)) s += x[t]; if (way.has(t)) w += x[t]; } return [s, w]; });
    for (const t of m.tris) {
      const [A, B, C] = t.map((i) => m.verts[i]), S = t.map((i) => share[i]); if (Math.min(...S.map((q) => q[0])) > 0.72 || Math.max(...S.map((q) => q[0])) < 0.28) continue;
      const u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], twice = Math.hypot(...n); if (twice < 1e-6 || n[2] / twice < 0.42 || Math.max(A[2], B[2], C[2]) > TOP) continue;
      const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3, want = twice / 2 / kind.every, tries = Math.floor(want) + (roll(Math.abs(cx), cy, 0) < want % 1 ? 1 : 0);
      for (let k = 0; k < tries; k++) {
        let p = roll(Math.abs(cx), cy, 5 * k + 1), q = roll(Math.abs(cx), cy, 5 * k + 2); if (p + q > 1) { p = 1 - p; q = 1 - q; } const W = [1 - p - q, p, q], at = (f) => W[0] * f(0) + W[1] * f(1) + W[2] * f(2);
        const s = at((i) => S[i][0]), road = at((i) => S[i][1]); if (s < 0.28 || s > 0.72 || road > 0.2) continue;
        const l = Array.isArray(m.light) ? [0, 1, 2].map((c) => at((i) => [m.light[t[i]]].flat()[c] ?? [m.light[t[i]]].flat()[0])) : [1, 1, 1];
        found.push({ p: [0, 1, 2].map((c) => at((i) => [A, B, C][i][c])), n: n.map((v) => v / twice), l, r: [0, 1, 2].map((c) => roll(Math.abs(cx), cy, 5 * k + 3 + c * 97)) });
      }
    }
  }
  // grass grows in clumps: whole squares of CLUMP metres are kept or left bare, by their own number, so both halves keep the same ones. In a big clump the middle is tall and the rim is low
  const own = (f) => roll(Math.floor(Math.abs(f.p[0]) / CLUMP), Math.floor(f.p[1] / CLUMP), 7), keep = found.length > MOST ? found.filter((f) => own(f) * found.length < MOST) : found, cells = new Map();
  for (const f of keep) { const [a, b] = [Math.abs(f.p[0]), f.p[1]].map((v) => Math.abs((((v / CLUMP) % 1) + 1) % 1 - 0.5) * 2); f.r[0] *= 1 - 0.6 * Math.max(a, b); }
  for (const f of keep) {
    const key = f.p.slice(0, 2).map((v) => Math.floor(v / 130)).join(); if (!cells.has(key)) cells.set(key, { verts: [], tris: [], uvs: [], light: [] }); const c = cells.get(key);
    const h = kind.high[0] + (kind.high[1] - kind.high[0]) * f.r[0], half = h * 0.62, turn = f.r[1] * Math.PI, up = [f.n[0] * 0.5, f.n[1] * 0.5, 0.5 + f.n[2] * 0.5], long = Math.hypot(...up);
    for (const a of [turn, turn + Math.PI / 2]) {
      const e = [Math.cos(a), Math.sin(a)], drop = -(f.n[0] * e[0] + f.n[1] * e[1]) / Math.max(0.42, f.n[2]), i = c.verts.length;   // the foot of the tuft follows the slope, so neither end stands in the air
      for (const [s, z, uv] of [[-1, -0.12, [0, 0.02]], [1, -0.12, [1, 0.02]], [1, 1, [1, 0.99]], [-1, 1, [0, 0.99]]]) { c.verts.push([0, 1, 2].map((k) => +(f.p[k] + s * half * (k < 2 ? e[k] : drop) + up[k] / long * h * z).toFixed(3))); c.uvs.push(uv); c.light.push(f.l.map((v) => +(v * (z > 0 ? 1 : 0.7)).toFixed(3))); }
      c.tris.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
    }
  }
  return [...cells.values()].map((c, n) => ({ name: `PW_TUFT${String(n + 1).padStart(4, '0')}`, ...c, passes: [{ texture: kind.picture + '.tga', uvs: c.uvs }], cut: true, solid: false }));
}
