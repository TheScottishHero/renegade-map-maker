// pictures.mjs (27 Dec 2026, the owner: "review the images to make sure anything you build looks correct"): photographs of every tunnel system,
// passage, way in and structure of a finished map, and one page with all of them and what to look for.
//   node map.mjs pictures <map>        -> output/maps/<map>/review/index.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sceneOf, shot } from '../renegade-builder/look.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { sizeOf } from './fit-out.mjs';
import { isFront, isReal, realSize } from '../renegade-builder/real-pieces.mjs';
import { caveFloor } from '../renegade-builder/network-map.mjs';
import { TUNNEL_KINDS } from '../renegade-builder/tunnel-kinds.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), SYSTEM = { test: (kind) => Object.hasOwn(TUNNEL_KINDS, kind) };   // every tunnel system there is, a new one too
export const LOOK_FOR = ['pink or grey-check: a missing picture', 'sky through a wall or floor: a hole', 'a post or a crate in a doorway', 'things that hang in the air or are half inside rock', 'a thing with no reason to be there', 'two grounds that meet in a hard line', 'too dark to see the way'];
const mid = (h) => [0, 1].map((k) => (h.min[k] + h.max[k]) / 2), long = (h) => Math.max(h.max[0] - h.min[0], h.max[1] - h.min[1]);

const sizeAt = (m) => { try { const { lo, hi } = isReal(m.model) ? realSize(m.model) : sizeOf(m.model); return Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2; } catch { return 2; } };
// 28 Dec: one picture in six was the inside of a wall. The camera now looks first: it goes round the thing until it sees it, with nothing right before the lens
export function clearEye(tris, { eye, look, orbit }) {
  if (!orbit) return eye;
  const dx = eye[0] - look[0], dy = eye[1] - look[1], far = Math.hypot(dx, dy), turn = Math.atan2(dy, dx), reach = far * 1.4 + 6;
  // 28 Dec: by the box round a triangle. A big wall whose corners are all far away still stands in the middle of the picture
  const off = (t, k) => Math.max(Math.min(t[0][k], t[1][k], t[2][k]) - look[k], 0, look[k] - Math.max(t[0][k], t[1][k], t[2][k])), near = tris.filter((t) => Math.hypot(off(t, 0), off(t, 1)) < reach);
  const hit = (o, u, most) => near.some(([a, b, c]) => { const e = b.map((q, k) => q - a[k]), f = c.map((q, k) => q - a[k]), p = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-9) return false; const w = o.map((q, k) => q - a[k]), i = (w[0] * p[0] + w[1] * p[1] + w[2] * p[2]) / det; if (i < 0 || i > 1) return false; const q = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]], j = (u[0] * q[0] + u[1] * q[1] + u[2] * q[2]) / det; if (j < 0 || i + j > 1) return false; const t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; return t > 0.02 && t < most; });
  let best = [-1, eye];
  for (const k of [1, 1.3, 0.75]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1]) {
    const x = k === 1 && !a ? eye[0] : look[0] + Math.cos(turn + a) * far * k, y = k === 1 && !a ? eye[1] : look[1] + Math.sin(turn + a) * far * k, z = orbit.z(x, y); if (z === null || x > -0.5) continue;
    const o = [x, y, z], d = Math.hypot(look[0] - x, look[1] - y, look[2] - z), u = [look[0] - x, look[1] - y, look[2] - z].map((q) => q / d), side = [-u[1], u[0], 0]; let score = 0;
    for (const s of [-0.55, -0.25, 0, 0.25, 0.55]) for (const up of [-0.15, 0.15]) { const v = [u[0] + side[0] * s, u[1] + side[1] * s, u[2] + up], l = Math.hypot(...v); if (!hit(o, v.map((q) => q / l), 3)) score++; }
    for (const s of [-1, 0, 1]) { const to = [look[0] + side[0] * s, look[1] + side[1] * s, look[2] + 0.4], v = to.map((q, i) => q - o[i]), l = Math.hypot(...v); if (!hit(o, v.map((q) => q / l), Math.max(1, l - orbit.r))) score += 5; }
    if (score > best[0]) best = [score, o]; if (score === 25) return o;
  }
  return best[1];
}

// every place to photograph -> [{ name, what, eye, look }]
export function views(d) {
  const out = [], H = (d.terrain.network.tunnels?.caves?.halls ?? []).filter((h) => h.min[0] < 0), ground = (x, y) => heightAt(d, x, y);
  const add = (what, eye, look, orbit) => out.push({ what, eye, look, ...(orbit && { orbit }) }), inside = (x, y) => H.some((h) => !h.open && x > h.min[0] && x < h.max[0] && y > h.min[1] && y < h.max[1]);
  for (const l of (d.landmarks ?? []).filter((q) => SYSTEM.test(q.kind) && q.half !== 'east')) {
    const [x0, x1, y0, y1] = l.box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = cy > 0 ? 1 : -1, front = s > 0 ? y0 : y1;
    for (const dx of [-30, 0, 30]) { const e = [cx + dx, front - s * 10], z = Math.max(...[0, 0.2, 0.4, 0.6].map((t) => ground(e[0] + (cx - e[0]) * t, e[1] + (cy - e[1]) * t))) + 9; add(l.title + ' from the field', [...e, z], [cx, cy, Math.min(4, ground(cx, cy))]); }
  }
  // 28 Dec: a wish named a bridge, and none of the fifty pictures showed it: big places under the open sky had no picture of their own
  for (const l of (d.landmarks ?? []).filter((q) => q.box && !SYSTEM.test(q.kind) && !/cave|tunnel|mine/.test(q.kind) && q.half !== 'east')) {
    const [x0, x1, y0, y1] = l.box, c = [(x0 + x1) / 2, (y0 + y1) / 2], r = Math.hypot(x1 - x0, y1 - y0) / 2, far = Math.max(16, Math.min(46, r * 1.15)), e = [c[0] - far * 0.6, c[1] + (c[1] > 0 ? -1 : 1) * far * 0.8];
    add(l.title, [...e, Math.max(ground(...c), ground(...e)) + 9], [...c, ground(...c) + 2], { r: Math.min(r * 0.5, 12), z: (x, y) => Math.max(ground(...c), ground(x, y)) + 9 });
  }
  for (const h of H) {
    const [x, y] = mid(h), a = h.max[0] - h.min[0] >= h.max[1] - h.min[1], w = Math.min(h.max[0] - h.min[0], h.max[1] - h.min[1]), z = (p, q) => caveFloor(h, p, q), what = h.link ? 'link' : h.room ? 'room' : 'passage';
    if (h.open) {   // a way up or a court: from outside its high end, off to the side
      const up = (h.z?.[1] ?? 0) >= (h.z?.[0] ?? 0) ? 1 : -1, end = up > 0 ? h.max : h.min, e = h.axis === 'x' ? [end[0] + up * 8, y + w * 0.7] : [x + w * 0.7, end[1] + up * 8];
      // a court deep in a mountain: from beside it you see only the hill, so the camera stands in its corner
      if (ground(...e) > z(x, y) + 6) { const p = [h.min[0] + 1, h.min[1] + 1], q = [h.max[0] - 1, h.max[1] - 1]; add('court under the sky', [...p, z(...p) + 2], [...q, z(...q) + 2.5]); continue; }
      add((h.link ? 'way up of a link' : 'open cutting'), [...e, Math.max(ground(...e), 0) + 7], [x, y, z(x, y) + 0.5]); continue;
    }
    if (long(h) < 9) continue;
    const ends = a ? [[h.min[0] + 1.2, y], [h.max[0] - 1.2, y]] : [[x, h.min[1] + 1.2], [x, h.max[1] - 1.2]];
    for (const [i, j] of h.room ? [[0, 1], [1, 0]] : [[0, 1]]) add(what + ' at ' + ends[i].map(Math.round), [...ends[i], z(...ends[i]) + 1.9], [...ends[j], z(...ends[j]) + 1.3]);
  }
  // 28 Dec: the tunnel fronts, the gate and what stands in the yards of a base belong to no scene, so nobody was ever shown them
  const over = (c, r) => ({ r, z: (x, y) => Math.max(ground(...c), ground(x, y)) + 4.5 }), plain = (d.extra_models ?? []).filter((m) => m.at?.[0] < 0 && m.real && m.under === undefined && !m.scene && !m.fit && !m.group_of);
  const front = (m) => isFront(m.model);
  for (const m of plain.filter(front)) { const a = (m.yaw ?? 0) * Math.PI / 2, e = [m.at[0] + Math.sin(a) * 19, m.at[1] - Math.cos(a) * 19], c = m.at; add('tunnel front ' + m.model + ' at ' + c.slice(0, 2).map(Math.round), [...e, Math.max(ground(...e), 0) + 3], [c[0], c[1], 3], { ...over(c, 4), z: (x, y) => Math.max(ground(x, y), 0) + 3 }); }
  const yards = []; for (const m of plain.filter((q) => !front(q) && !/lamp|flood$|bollard|cone/.test(q.model))) { const gate = Math.abs(m.at[1] + 83) < 16 && m.at[0] > -185, y = yards.find((q) => q.gate === gate && Math.hypot(q.all[0].at[0] - m.at[0], q.all[0].at[1] - m.at[1]) < (gate ? 60 : 16)); if (y) y.all.push(m); else yards.push({ gate, all: [m] }); }
  for (const { gate, all } of yards) {
    const c = [0, 1].map((k) => all.reduce((s, m) => s + m.at[k], 0) / all.length), big = Math.max(...all.map((m) => Math.hypot(m.at[0] - c[0], m.at[1] - c[1]) + sizeAt(m))); if (big < 1.2) continue;
    const far = Math.max(10, Math.min(36, 1.5 * big + 5)), v = gate ? [1, 0] : [-215 - c[0], -c[1]], L = Math.hypot(...v) || 1, e = [c[0] + v[0] / L * far, c[1] + v[1] / L * far];
    add((gate ? 'gate of the base: ' : 'yard of the base: ') + [...new Set(all.map((m) => m.model))].slice(0, 6).join(', '), [...e, Math.max(ground(...c), ground(...e)) + 4.5], [...c, ground(...c) + 2.2], over(c, Math.min(big + 1, far * 0.6)));
  }
  // what stands on one side only (a lake turned half round: the house here, the barn there) is shown on its own side, and so is every Tiberium field with a light
  const own = (d.extra_models ?? []).filter((m) => m.only && m.at && !m.scene && (/^lake-/.test(m.model) || sizeAt(m) > 2.4) && !/fence|trailer|trough/.test(m.model)), glow = (d.terrain.network.lights ?? []).filter((l) => l.only && l.reach > 20).map((l) => ({ field: true, at: [(l.only === 'west' ? -1 : 1) * Math.abs(l.at[0]), l.at[1]] }));
  for (const m of [...own, ...glow]) { const [x, y] = m.at, s = Math.sign(x), r = m.field ? 13 : /^lake-/.test(m.model) ? 9 : sizeAt(m), e = [x + s * (r + 11), y - (r * 0.5 + 6)]; add((s < 0 ? 'GDI side: ' : 'Nod side: ') + (m.field ? 'Tiberium field' : m.model) + ' at ' + [x, y].map(Math.round), [...e, Math.max(ground(x, y), ground(...e)) + 7], [x, y, ground(x, y) + 1.6], over([x, y], r + 1)); }
  const groups = new Map(), roads = (d.terrain.network.tracks ?? []).flatMap((t) => t.path);
  for (const m of [...(d.models ?? []), ...(d.extra_models ?? [])]) if (m.at?.[0] < 0) { const n = m.fit ?? m.group_of ?? (typeof m.scene === 'string' ? m.scene.replace(/ \d+$/, '') : null); if (typeof n === 'string') groups.set(n, [...(groups.get(n) ?? []), m]); }
  for (const [name, all] of groups) {
    const ms = all.filter((m) => Math.hypot(m.at[0] - all[0].at[0], m.at[1] - all[0].at[1]) < 22), c = [0, 1].map((k) => ms.reduce((s, m) => s + m.at[k], 0) / ms.length), cave = ms[0].under !== undefined || inside(...c);
    if (cave) {
      const h = H.find((q) => c[0] > q.min[0] && c[0] < q.max[0] && c[1] > q.min[1] && c[1] < q.max[1]); if (!h) continue;
      const a = h.max[0] - h.min[0] >= h.max[1] - h.min[1], m = mid(h), go = (v, k) => Math.max(h.min[k] + 1, Math.min(h.max[k] - 1, v)), side = a ? (c[0] > m[0] ? -1 : 1) : (c[1] > m[1] ? -1 : 1);
      const e = a ? [go(c[0] + side * 8, 0), go(2 * m[1] - c[1], 1)] : [go(2 * m[0] - c[0], 0), go(c[1] + side * 8, 1)]; add(name, [...e, caveFloor(h, ...e) + 2.2], [...c, caveFloor(h, ...c) + 1], { r: 3, z: (x, y) => (x >= h.min[0] + 1 && x <= h.max[0] - 1 && y >= h.min[1] + 1 && y <= h.max[1] - 1 ? caveFloor(h, x, y) + 2.2 : null) });
    } else {
      const near = roads.length ? roads.reduce((b, p) => (Math.hypot(p[0] - c[0], p[1] - c[1]) < Math.hypot(b[0] - c[0], b[1] - c[1]) ? p : b)) : [c[0], c[1] - 10], v = [near[0] - c[0], near[1] - c[1]], L = Math.hypot(...v) || 1, big = Math.max(...ms.map((m) => Math.hypot(m.at[0] - c[0], m.at[1] - c[1]) + sizeAt(m))), far = Math.max(12, Math.min(32, 1.5 * big + 6)), e = [c[0] + v[0] / L * far + 3, c[1] + v[1] / L * far];
      add(name, [...e, Math.max(ground(...c), ground(...e)) + 4], [...c, ground(...c) + 1.3], { r: Math.min(big + 1, far * 0.6), z: (x, y) => Math.max(ground(...c), ground(x, y)) + 4 });
    }
  }
  return out;
}

export function pictures(id) {
  const file = path.join(ROOT, 'source/tools/renegade-builder/designs', id + '.design.json'), dir = path.join(ROOT, 'output/maps', id, 'with-base-spawns');
  if (!/^[\w-]+$/.test(id ?? '') || !fs.existsSync(file) || !fs.existsSync(dir)) return { ok: false, why: 'there is no finished map called ' + id };
  const d = JSON.parse(fs.readFileSync(file)), mix = fs.readdirSync(dir).find((f) => /\.mix$/i.test(f)), scene = sceneOf(id, path.join(dir, mix)), to = path.join(ROOT, 'output/maps', id, 'review'), list = views(d);
  fs.mkdirSync(to, { recursive: true });
  const text = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const tris = scene.all.flatMap((m) => m.t.map((t) => t.map((i) => m.v[i])));
  for (const v of list) v.eye = clearEye(tris, v);
  list.forEach((v, i) => shot(scene, path.join(to, (i + 1) + '.png'), v.eye, v.look, { roof: true, size: [720, 450], reach: 600 }));
  fs.writeFileSync(path.join(to, 'index.html'), `<!doctype html><meta charset="utf-8"><title>${text(id)}: pictures to look at</title><style>body{font:15px system-ui;margin:16px;background:#f4f2ee;color:#222}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}figure{margin:0}img{width:100%;display:block}figcaption{padding:4px 0}</style><h1>${text(id)}</h1><p>Look for: ${LOOK_FOR.map(text).join('; ')}.</p><main>${list.map((v, i) => `<figure><img src="${i + 1}.png" alt=""><figcaption>${i + 1}. ${text(v.what)}</figcaption></figure>`).join('')}</main>`);
  return { ok: true, name: id, page: `output/maps/${id}/review/index.html`, pictures: list.map((v, i) => ({ file: `output/maps/${id}/review/${i + 1}.png`, shows: v.what })), lookFor: LOOK_FOR, next: 'open every picture and look at it. The program cannot judge them' };
}
