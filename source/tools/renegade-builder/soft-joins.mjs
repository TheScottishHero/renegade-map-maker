// soft-joins.mjs (29 Dec 2026, the owner: "lines everywhere, this can't happen"): the ground outside runs in over the floor of a tunnel and thins out, and so does its daylight.
// Before, tiles or cave floor ended in one straight hard line at the mouth, and so did the rock over a mouth and the walls beside it. Two floors of different kinds melt into each other as well.
// It works on the finished pieces: where a floor (or the rock over a mouth) shares a point with the ground, it takes exactly the ground's mix of pictures and its light there;
// from there both go back to its own over REACH metres, measured along the floor, so nothing shows in a room behind a wall. A piece can carry four pictures.
import { colours, THIN, JUMP } from './line-check.mjs';
export const REACH = { mouth: 7, floors: 3, rock: 4 }, MOST = 4;
const spot = (v) => v.map((n) => Math.round(n * 20)).join(), ss = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const kind = (m) => (m.passes?.some((p) => p.add || p.scroll) ? null : /^PW_CF\d/.test(m.name) ? 'floor' : /^PW_CC\d/.test(m.name) ? 'roof' : /^PW_C[MSW]\d/.test(m.name) ? 'rock' : /^PW_FG/.test(m.name) ? 'ground' : null);
// how much of each picture is seen at a corner of a piece
export function mixAt(m, i) { let left = 1; const s = {}; for (let k = m.passes.length - 1; k >= 0; k--) { const p = m.passes[k], a = k && p.alpha ? p.alpha[i] : 1; s[p.texture] = (s[p.texture] ?? 0) + left * a; left *= 1 - a; } return s; }
const lightAt = (m, i) => { const l = Array.isArray(m.light) ? m.light[i] : m.light ?? 1; return Array.isArray(l) ? l : [l, l, l]; };
const blend = (list) => { const all = list.reduce((s, q) => s + q.w, 0), mix = {}, light = [0, 0, 0]; for (const q of list) { for (const t in q.mix) mix[t] = (mix[t] ?? 0) + q.mix[t] * q.w / all; q.light.forEach((v, k) => { light[k] += v * q.w / all; }); } return { mix, light }; };
const apart = (a, b) => Math.max(...[...new Set([...Object.keys(a.mix), ...Object.keys(b.mix)])].map((t) => Math.abs((a.mix[t] ?? 0) - (b.mix[t] ?? 0))), ...a.light.map((v, k) => Math.abs(v - b.light[k])));
export function softJoins(meshes) {
  const ground = new Map(); for (const m of meshes) if (kind(m) === 'ground') m.verts.forEach((v, i) => { const k = spot(v); if (!ground.has(k)) ground.set(k, []); ground.get(k).push({ w: 1, mix: mixAt(m, i), light: lightAt(m, i) }); });
  // first everything runs into the ground, then what is left between two pieces melts. Both at once pulled two points half a metre apart to different sides: a hard strip beside every mouth
  for (const [which, toGround] of [['floor', 1], ['roof', 1], ['rock', 1], ['floor', 0], ['roof', 0], ['rock', 0]]) {
    const own = meshes.filter((m) => kind(m) === which), at = new Map();
    for (const m of own) { const ids = m.verts.map(spot); m.verts.forEach((v, i) => { if (!at.has(ids[i])) at.set(ids[i], { v, looks: [], kinds: new Set(), next: new Map(), d: Infinity }); at.get(ids[i]).kinds.add(m.name[4] === 'W'); at.get(ids[i]).looks.push({ w: 1, mix: mixAt(m, i), light: lightAt(m, i) }); });
      for (const t of m.tris) for (let k = 0; k < 3; k++) { const a = ids[t[k]], b = ids[t[(k + 1) % 3]]; if (a === b) continue; const l = Math.hypot(...m.verts[t[k]].map((n, q) => n - m.verts[t[(k + 1) % 3]][q])); at.get(a).next.set(b, l); at.get(b).next.set(a, l); } }
    // where it starts: points shared with the ground, then points where two floors differ
    let open = []; for (const [k, p] of at) { const g = toGround ? ground.get(k) : null; if (g) { const to = blend(g); if (p.looks.some((q) => apart(q, to) > 0.04)) Object.assign(p, { d: 0, reach: which !== 'rock' ? REACH.mouth : REACH.rock, to }); } else if (!toGround && !ground.has(k) && (which !== 'rock' || p.kinds.size > 1) && p.looks.some((q) => apart(q, p.looks[0]) > 0.04)) Object.assign(p, { d: 0, reach: REACH.floors, to: blend(p.looks) }); if (p.d === 0) open.push(p); }
    // outwards along the floor, nearest first; each point takes what its nearer neighbours take
    const done = new Set(), fixed = new Set(open);
    while (open.length) { open.sort((a, b) => b.d / b.reach - a.d / a.reach); const p = open.pop(); if (done.has(p)) continue; done.add(p); const near = [...p.next].map(([k, l]) => ({ q: at.get(k), l })); if (!fixed.has(p)) p.to = blend(near.filter(({ q }) => done.has(q)).map(({ q, l }) => ({ w: 1 / Math.max(0.05, l), ...q.to })));
      for (const { q, l } of near) { if (done.has(q) || fixed.has(q)) continue; const d = (p.d + l) / p.reach; if (d < 1 && d < q.d / (q.reach ?? 1)) { Object.assign(q, { d: p.d + l, reach: p.reach }); open.push(q); } } }
    for (const m of own) {
      const P = m.verts.map((v) => at.get(spot(v))), k = P.map((p) => (done.has(p) ? 1 - ss(p.d / p.reach) : 0)); if (!k.some((q) => q > 0)) continue;
      const want = m.verts.map((_, i) => { const mix = mixAt(m, i); if (!k[i]) return mix; const to = P[i].to.mix, out = {}; for (const t of new Set([...Object.keys(mix), ...Object.keys(to)])) out[t] = (mix[t] ?? 0) * (1 - k[i]) + (to[t] ?? 0) * k[i]; return out; });
      const sum = {}; for (const w of want) for (const t in w) sum[t] = Math.max(sum[t] ?? 0, w[t]); const had = [...new Set(m.passes.map((p) => p.texture))], names = [...had, ...Object.keys(sum).filter((t) => !had.includes(t) && sum[t] > 0.03).sort((a, b) => sum[b] - sum[a])];
      while (names.length > MOST) names.splice(names.indexOf([...names].sort((a, b) => (sum[a] ?? 0) - (sum[b] ?? 0))[0]), 1);
      const uvs = (t) => m.passes.find((p) => p.texture === t)?.uvs ?? (which !== 'rock' ? m.verts.map((v) => [v[0] / 10, v[1] / 10]) : m.passes[0].uvs), passes = names.map((t, n) => ({ ...m.passes.find((p) => p.texture === t), texture: t, uvs: uvs(t), ...(n ? { alpha: [] } : { alpha: undefined }) }));
      want.forEach((w, i) => { const all = names.reduce((s, t) => s + (w[t] ?? 0), 0) || 1; let left = 1; for (let n = names.length - 1; n > 0; n--) { const part = (w[names[n]] ?? 0) / all; passes[n].alpha[i] = left > 1e-6 ? +Math.max(0, Math.min(1, part / left)).toFixed(4) : 0; left -= part; } });
      delete passes[0].alpha; m.passes = passes; m.uvs = passes[0].uvs; m.light = m.verts.map((_, i) => { const l = lightAt(m, i); return k[i] ? l.map((v, q) => +(v + (P[i].to.light[q] - v) * k[i]).toFixed(4)) : l; });
    }
  }
  return settle(meshes);
}
// a piece that cannot hold a picture takes the others instead, and that can wake the sliver beside it: again until all is still
export function settle(meshes, most = 8) { for (let k = 0; k < most; k++) if (!evenSlivers(meshes).stirred) break; return meshes; }
// a sliver of ground thinner than THIN metres must not change its colour from one long side to the other: that is a line. Its tip and the two ends of its long side
// come halfway to each other, again and again, until the change is spread over triangles that are wide enough. A spot moves the same way in every piece that touches it
export function evenSlivers(meshes, colour = colours(() => null), rounds = 30) {
  const all = meshes.filter((m) => m.passes?.length && /^PW_(F|C[FCMSW]\d)/.test(m.name) && !m.passes.some((p) => p.add || p.scroll)), at = new Map(), thin = [];
  for (const m of all) { const id = m.verts.map(spot); m.verts.forEach((_, i) => { if (!at.has(id[i])) at.set(id[i], { own: [] }); at.get(id[i]).own.push([m, i]); });
    for (const t of m.tris) { const P = t.map((i) => m.verts[i]), L = P.map((p, k) => Math.hypot(...p.map((v, q) => v - P[(k + 1) % 3][q]))), k = L.indexOf(Math.max(...L)); if (L[k] < 0.8) continue; const [a, b, c] = [P[k], P[(k + 1) % 3], P[(k + 2) % 3]], u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]), s = Math.max(0, Math.min(1, u.reduce((n, v, q) => n + v * w[q], 0) / L[k] ** 2)), wide = Math.hypot(...w.map((v, q) => v - u[q] * s)); if (wide > THIN + 0.02) continue; thin.push({ s, m, t: [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], k: [id[t[k]], id[t[(k + 1) % 3]], id[t[(k + 2) % 3]]].map((x) => at.get(x)) }); } }
  const look = (p) => (p.look ??= blend(p.own.map(([m, i]) => ({ w: 1, mix: mixAt(m, i), light: lightAt(m, i) })))), seen = (q) => { const c = [0, 0, 0]; for (const t in q.mix) colour(t).forEach((v, k) => { c[k] += v * q.mix[t]; }); return c.map((v, k) => v * q.light[k]); };
  const moved = new Set(), one = (m, i) => ({ mix: mixAt(m, i), light: lightAt(m, i) });
  // a spot where the pieces disagree: their middle may be fine while the piece itself is not. Then all of them take the middle
  for (const { s, m, t: [a, b, c], k } of thin) { const x = seen(blend([{ w: 1 - s + 1e-6, ...one(m, a) }, { w: s + 1e-6, ...one(m, b) }])), y = seen(one(m, c)); if (Math.max(...x.map((v, q) => Math.abs(v - y[q]))) >= JUMP * 0.7) for (const p of k) { look(p); moved.add(p); } }
  for (let r = 0; r < rounds; r++) { let left = 0; for (const { s, k: [a, b, c] } of thin) { const foot = blend([{ w: 1 - s + 1e-6, ...look(a) }, { w: s + 1e-6, ...look(b) }]), x = seen(foot), y = seen(look(c)); if (Math.max(...x.map((v, k) => Math.abs(v - y[k]))) < JUMP * 0.7) continue; left++; const mid = blend([{ w: 1, ...foot }, { w: 1, ...look(c) }]); c.look = blend([{ w: 1, ...look(c) }, { w: 1, ...mid }]); for (const [p, w] of [[a, 1 - s], [b, s]]) if (w > 0.05) p.look = blend([{ w: 1 - w / 2, ...look(p) }, { w: w / 2, ...mid }]); for (const p of [a, b, c]) moved.add(p); } if (!left) break; }
  // a piece that lacks a picture its spot now shows gets it, as long as it carries fewer than MOST
  for (const p of moved) for (const [m] of p.own) for (const t in p.look.mix) if (p.look.mix[t] > 0.04 && m.passes.length < MOST && !m.passes.some((q) => q.texture === t)) m.passes.push({ texture: t, uvs: m.passes[0].uvs, alpha: m.verts.map(() => 0) });
  // still a picture that not every piece at the spot has: it fades out in all of them, or their edges would differ
  for (const p of moved) { const all4 = Object.entries(p.look.mix).filter(([t]) => p.own.every(([m]) => m.passes.some((q) => q.texture === t))), sum = all4.reduce((n, [, w]) => n + w, 0); if (sum > 0.02) p.look.mix = Object.fromEntries(all4.map(([t, w]) => [t, w / sum])); }
  // a steep piece carries its rock up to three times, once for each direction: together they are one picture, and each keeps its share of it
  for (const p of moved) for (const [m, i] of p.own) { const names = m.passes.map((q) => q.texture), total = [...new Set(names)].reduce((n, t) => n + (p.look.mix[t] ?? 0), 0); if (total > 0.02) {
      const now = []; let free = 1; for (let n = names.length - 1; n >= 0; n--) { const a = n && m.passes[n].alpha ? m.passes[n].alpha[i] : 1; now[n] = free * a; free *= 1 - a; }
      const part = (n) => { const all = names.reduce((q, t, k) => q + (t === names[n] ? now[k] : 0), 0); return (p.look.mix[names[n]] ?? 0) / total * (all > 0.001 ? now[n] / all : +(names.indexOf(names[n]) === n)); };
      let left = 1; for (let n = names.length - 1; n > 0; n--) { const w = part(n); if (m.passes[n].alpha) m.passes[n].alpha[i] = left > 1e-6 ? +Math.max(0, Math.min(1, w / left)).toFixed(4) : 0; left -= w; } }
    if (!Array.isArray(m.light)) m.light = m.verts.map(() => lightAt(m, 0)); m.light[i] = p.look.light.map((v) => +v.toFixed(4)); }
  return Object.defineProperty(meshes, 'stirred', { value: moved.size, configurable: true, writable: true });
}
