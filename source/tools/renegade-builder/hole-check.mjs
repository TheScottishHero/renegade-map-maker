// hole-check.mjs (8 Dec 2026, the owner's picture of sky showing through a rock wall: "this a major fail"). Looking down at a
// place from every side, nothing but the map may be seen: a patch of sky is a hole (a missing face, or one facing the wrong
// way, which the game does not draw either).
//   node hole-check.mjs <design>      exit 1 when there are holes; prints where, with the view that shows each one
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { networkMeshes } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { renderSheet } from './house-view.mjs';
import { heightAt } from './terrain-field.mjs';

const SKY = [150, 180, 210], W = 640, H = 440, FOCAL = W * 0.95;

// the renderer's own picture back as pixels (8 bit RGB, every row unfiltered)
export function pixels(file) {
  const b = fs.readFileSync(file), data = [];
  for (let p = 8; p < b.length;) {
    const n = b.readUInt32BE(p);
    if (b.toString('latin1', p + 4, p + 8) === 'IDAT') data.push(b.subarray(p + 8, p + 8 + n));
    p += 12 + n;
  }
  const raw = zlib.inflateSync(Buffer.concat(data)), row = W * 3 + 1;
  return (x, y) => raw.subarray(y * row + 1 + x * 3, y * row + 4 + x * 3);
}

// patches of sky in one downward view -> [{ x, y, size }] in pixels
export function patches(at, least = 12) {
  const seen = new Uint8Array(W * H), sky = (i) => at(i % W, Math.floor(i / W)).every((v, k) => v === SKY[k]), out = [];
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !sky(i)) continue;
    const queue = [i]; seen[i] = 1;
    let n = 0, sx = 0, sy = 0, open = false;
    while (queue.length) {
      const j = queue.pop(), x = j % W, y = Math.floor(j / W);
      n++; sx += x; sy += y;
      open ||= x === 0 || y === 0 || x === W - 1 || y === H - 1;
      for (const k of [x > 0 && j - 1, x < W - 1 && j + 1, y > 0 && j - W, y < H - 1 && j + W]) if (k !== false && !seen[k] && sky(k)) { seen[k] = 1; queue.push(k); }
    }
    // sky past the edge of the map runs off the picture; a hole has the map all round it
    if (n >= least && !open) out.push({ x: Math.round(sx / n), y: Math.round(sy / n), size: n });
  }
  return out;
}

// where the map has ground at all, in 2 m squares: sky past the edge of the map is not a hole
export function covered(tris) {
  const set = new Set();
  for (const t of tris) {
    const lo = [0, 1].map((k) => Math.floor(Math.min(t[0][k], t[1][k], t[2][k]) / 2)), hi = [0, 1].map((k) => Math.floor(Math.max(t[0][k], t[1][k], t[2][k]) / 2));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) set.add(x + ',' + y);
  }
  // a square counts when the ground carries on well past it on every side
  return ([x, y]) => [-8, 0, 8].every((dx) => [-8, 0, 8].every((dy) => set.has(Math.floor((x + dx) / 2) + ',' + Math.floor((y + dy) / 2))));
}

// where the ray through a pixel meets the ground level
export function landing(eye, look, x, y, level = 0) {
  const unit = (v) => v.map((a) => a / Math.hypot(...v)), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const f = unit(look.map((v, i) => v - eye[i])), r = unit(cross(f, [0, 0, 1])), u = cross(r, f);
  const ray = f.map((v, i) => v + r[i] * (x - W / 2) / FOCAL - u[i] * (y - H / 2) / FOCAL);
  return ray[2] < 0 ? [0, 1].map((i) => eye[i] - ray[i] * (eye[2] - level) / ray[2]) : null;
}

// triangles -> holes seen when looking down at each middle from eight sides
// lift: (x, y) -> [x, y, ground there], where the camera may stand. 27 Dec: under a 44 m mountain the camera stood inside the rock, or behind
// the map's edge, and saw only sky. It is lifted out and pulled in; no view is left out for it
export function holes(tris, middles, height = () => 0, lift = (x, y) => [x, y, -Infinity], real = null) {
  const file = os.tmpdir() + '/hole-check-' + process.pid + '.png', out = [], inMap = covered(tris);
  for (const [mx, my] of middles) {
    // by the triangle's box, not one corner: a large flat triangle's corners can be far off while it is under the camera
    const near = tris.filter((t) => [mx, my].every((m, k) => Math.min(t[0][k], t[1][k], t[2][k]) < m + 130 && Math.max(t[0][k], t[1][k], t[2][k]) > m - 130));
    const mesh = { v: near.flat(), t: near.map((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]), names: [], colour: [90, 90, 90], attr: 0 };
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, at = [mx + 42 * Math.cos(a), my + 42 * Math.sin(a)], floor = Math.max(0, height(mx, my));
      // from inside a hill every face looks away and all is sky: those views are left out
      if (height(...at) > floor + 22 || height(mx, my) > 14) continue;
      const [ex, ey, ground] = lift(...at), eye = [ex, ey, Math.max(floor + 34, ground + 8)], look = [mx, my, floor + 2];
      renderSheet([{ meshes: [mesh], eye, look }], () => null, file, W, H, [0], 1, 0);
      for (const p of patches(pixels(file))) { let g = p.size < W * H / 4 ? landing(eye, look, p.x, p.y, floor) : null;
        // 28 Dec: by a lake the ground lies 6 m lower than the level used here, and the place under a barn was given 12 m beside it. So: to the real ground, step by step
        for (let i = 0; g && real && i < 5; i++) g = landing(eye, look, p.x, p.y, real(...g)) ?? g;
        if (g && inMap(g)) out.push({ middle: [mx, my], eye: eye.map((v) => Math.round(v)), look, ground: g.map((v) => Math.round(v)), ...p }); }
    }
  }
  fs.rmSync(file, { force: true });
  return out;
}

// the places walls stand: round every cliff and at the ends and sides of every cave (west half; the east is its mirror)
export function spots(d) {
  const N = d.terrain.network, all = [
    ...(N.cliffs ?? []).flatMap((c) => c.outline),
    ...(N.tunnels?.caves?.halls ?? []).flatMap((c) => { const mx = (c.min[0] + c.max[0]) / 2, my = (c.min[1] + c.max[1]) / 2; return [[c.min[0], my], [c.max[0], my], [mx, c.min[1]], [mx, c.max[1]]]; }),
    ...(N.tunnels?.caves?.mouths ?? []).map((c) => [(c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2]),
  ];
  // the halves are no longer mirror images: the hills of the east half have their own places
  const own = (N.east?.cliffs ?? []).flatMap((c) => c.outline).filter((p) => p[0] < 0 && !all.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 18)).map(([x, y]) => [-x, y]);
  return [...all.filter((p) => p[0] < 0), ...own].reduce((out, p) => (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 18) ? out : [...out, p]), []);
}

// the ground is cut away under a building whose own floor fills the gap (ground-cut.mjs); that floor is not drawn here
export const underBuilding = (d, [x, y]) => (d.extra_models ?? []).some((m) => m.under === undefined && Math.hypot(Math.abs(m.at[0]) - Math.abs(x), m.at[1] - y) < 9);

// the ground and rock of a design: solid surfaces only (water, spray and light are meant to be open sheets)
export function solid(meshes) {
  const out = [];
  for (const m of meshes) {
    if (!m.passes || !m.tris || m.passes[0].add || /^PW_(WF|WP|WS|SL|TUFT)/.test(m.name)) continue;
    for (const t of m.tris) out.push(t.map((i) => m.verts[i]));
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = loadDesignFile(process.argv[2]), made = networkMeshes(d), tris = solid(made.meshes ?? made);
  const found = holes(tris, spots(d), undefined, (x, y) => { const X = Math.max(-d.extent.x + 6, Math.min(d.extent.x - 6, x)), Y = Math.max(-d.extent.y + 6, Math.min(d.extent.y - 6, y)); return [X, Y, heightAt(d, X, Y)]; }, (x, y) => heightAt(d, x, y)).filter((h) => !underBuilding(d, h.ground));
  console.log(found.length ? `HOLES FAIL: sky seen through the map ${found.length} times` : 'HOLES PASS');
  for (const h of found.sort((a, b) => b.size - a.size).slice(0, 15)) console.log(`  ${h.size} pixels near ${h.middle.join(', ')}: eye ${h.eye.join(',')} look ${h.look.join(',')} (ground ${h.ground.join(',')})`);
  process.exit(found.length ? 1 : 0);
}
