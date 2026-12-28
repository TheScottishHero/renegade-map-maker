// mountain-score.mjs: measures each numbered mountain sample, and works out which measures follow the owner's ranking.
// It does NOT know what looks good: it only learns from the orders written in mountain-wants.json. Usage:
//   node mountain-score.mjs [--picture out.png]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { entranceTrialMeshes } from './entrance-trial.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export const faces = (meshes) => meshes.filter((m) => m.name.startsWith('PW_EMT')).flatMap((m) => m.tris.map((t) => {
  const p = t.map((i) => m.verts[i]), n = cross(sub(p[1], p[0]), sub(p[2], p[0])), len = Math.hypot(...n) || 1;
  return { p, n: n.map((v) => v / len), area: len / 2, snow: t.reduce((s, i) => s + m.passes.at(-1).alpha[i], 0) / 3, light: m.light[t[0]][0] };
}));

export function measure(meshes) { // the east mountain, samples 1..4
  const east = faces(meshes).filter((f) => f.p[0][0] > 0);
  return [0, 1, 2, 3].map((n) => {
    const u0 = 24 * n, mine = east.filter((f) => { const u = 48 - (f.p[0][1] + f.p[1][1] + f.p[2][1]) / 3; return u >= u0 && u < u0 + 24; });
    const crest = Array.from({ length: 13 }, (_, i) => Math.max(0, ...mine.flatMap((f) => f.p).filter((p) => Math.abs(48 - p[1] - u0 - 2 * i) <= 1).map((p) => p[2])));
    const bend = crest.slice(2).map((z, i) => Math.abs(Math.atan((z - crest[i + 1]) / 2) - Math.atan((crest[i + 1] - crest[i]) / 2)) * 180 / Math.PI);
    const total = mine.reduce((s, f) => s + f.area, 0), share = (test) => mine.filter(test).reduce((s, f) => s + f.area, 0) / total;
    const mean = [0, 1, 2].map((k) => mine.reduce((s, f) => s + f.n[k] * f.area, 0) / total);
    let run = 0, straight = 0;
    for (const b of bend) { run = b < 8 ? run + 2 : 0; straight = Math.max(straight, run); }
    return {
      'skyline bend (deg)': bend.reduce((s, v) => s + v, 0) / bend.length,
      'longest straight skyline (m)': straight,
      'skyline rise and fall (m)': Math.max(...crest) - Math.min(...crest),
      'face variety': 1 - Math.hypot(...mean),
      'ledges (share)': share((f) => f.n[2] > 0.8 && f.p[0][2] > 8),
      'bare rock (share)': share((f) => f.snow < 0.5),
    };
  });
}

// large surfaces showing one texture on its own, where the eye picks up the tiling (3 Dec, the owner). Per 24 m block and surface kind:
// flagged when one texture shows at 90% or more over 250 m2 or more of the block. Needs no ranking to judge.
export function repeats(meshes) {
  const blocks = new Map();
  for (const m of meshes) for (const t of m.tris) {
    const p = t.map((i) => m.verts[i]), area = Math.hypot(...cross(sub(p[1], p[0]), sub(p[2], p[0]))) / 2, mix = {};
    for (const i of t) {
      const mine = {};
      for (const pass of m.passes) { const a = pass.alpha ? pass.alpha[i] : 1; for (const n in mine) mine[n] *= 1 - a; mine[pass.texture] = (mine[pass.texture] ?? 0) + a; }
      for (const n in mine) mix[n] = (mix[n] ?? 0) + mine[n] / 3;
    }
    const kind = m.name.slice(4).replace(/[0-9]+$/, ''), cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3;
    const id = `${kind}|${Math.floor(cx / 24)}|${Math.floor(cy / 24)}`;
    const b = blocks.get(id) ?? blocks.set(id, { kind, x: cx, y: cy, area: 0, alone: {} }).get(id);
    b.area += area;
    for (const n in mix) if (mix[n] >= 0.9) b.alone[n] = (b.alone[n] ?? 0) + area;
  }
  return [...blocks.values()].flatMap((b) => Object.entries(b.alone).filter(([, a]) => a >= 250).map(([texture, a]) => ({ ...b, area: a, texture })));
}

// rank agreement between the owner's order (best first) and one measure: +1 = more is better, -1 = less is better
export function agreement(order, values) {
  const liked = values.map((_, i) => order.length - order.indexOf(i + 1));
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length - 1) / 2);
  const x = rank(liked), y = rank(values), mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  const dot = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0), len = Math.hypot(...x.map((v) => v - mx)) * Math.hypot(...y.map((v) => v - my));
  return len ? Math.round((dot / len) * 1000) / 1000 : 0;
}

function picture(meshes, file) { // the east mountain seen from the map side, for a quick check without the game
  const W = 960, H = 460, px = Buffer.alloc(H * (W * 3 + 1)), depth = new Float64Array(W * H).fill(Infinity);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.set([150, 185, 225], y * (W * 3 + 1) + 1 + x * 3);
  for (const f of faces(meshes).filter((f) => f.p[0][0] > 0)) {
    const s = f.p.map(([x, y, z]) => [(48 - y) * 10, H - 20 - z * 9 - (x - 72) * 2.2, x]);
    const rock = [110, 95, 82], col = rock.map((c, k) => (c + ([236, 240, 246][k] - c) * f.snow) * Math.max(0.35, Math.min(1, f.light)));
    const [a, b, c] = s, det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (!det) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0])); x++) {
        const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det;
        const d = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (u < -0.001 || v < -0.001 || u + v > 1.001 || d >= depth[y * W + x]) continue;
        depth[y * W + x] = d; px.set(col, y * (W * 3 + 1) + 1 + x * 3);
      }
  }
  for (const x of [240, 480, 720]) for (let y = 0; y < 14; y++) px.set([0, 0, 0], y * (W * 3 + 1) + 1 + x * 3);
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(px)), chunk('IEND', Buffer.alloc(0))]));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const meshes = entranceTrialMeshes({ extent: { x: 164, y: 80 }, terrain: { cell: 4, tile: 8, layers: {} } });
  const wants = JSON.parse(readFileSync(new URL('./mountain-wants.json', import.meta.url), 'utf8')), m = measure(meshes);
  const order = wants.shapeOrder ?? [];
  console.log(['measure', 'shape 1', 'shape 2', 'shape 3', 'shape 4', order.length ? 'follows your order' : ''].join(' | '));
  for (const name of Object.keys(m[0])) {
    const v = m.map((s) => s[name]);
    console.log([name, ...v.map((x) => x.toFixed(2)), order.length === 4 ? agreement(order, v).toFixed(2) : ''].join(' | '));
  }
  if (order.length !== 4) console.log('No shape order yet: nothing is scored. Write it in mountain-wants.json (best first).');
  else console.log('Four samples are weak evidence: treat anything near +1 or -1 as a lead, and test it with new shapes.');
  const flat = {};
  for (const r of repeats(meshes)) flat[`${r.kind} ${r.texture}`] = (flat[`${r.kind} ${r.texture}`] ?? 0) + r.area;
  console.log('Large areas showing one texture alone (m2): ' + (Object.entries(flat).map(([k, a]) => `${k} ${Math.round(a)}`).join(', ') || 'none'));
  const at = process.argv.indexOf('--picture');
  if (at > 0) picture(meshes, process.argv[at + 1]);
}
