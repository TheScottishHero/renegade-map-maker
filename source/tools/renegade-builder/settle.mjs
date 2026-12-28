// settle.mjs (25 Dec 2026, the owner: "find ways to ensure accuracy"): stands every loose thing on the ground that will really be built.
// Everything before this step works from the height formula; the game draws triangles, and on a curve the two differ by up to half a
// metre. Here the real triangles are made first, each object is lowered until no edge of it hangs, and whatever still does not sit
// right is taken out together with its twin on the other side. It uses the very same measures as the checks on the finished map.
import { networkMeshes } from './network-map.mjs';
import { peaks } from './peak-check.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { assetBuffer, classify, worldCorners, modelBox, NATURAL } from './object-ground-check.mjs';
import { underside, rimGap, place } from './rim-gap.mjs';

export function groundOf(meshes) {   // top of the drawn ground at x, y
  const G = 4, cells = new Map();
  for (const m of meshes) if (/^PW_/.test(m.name) && !/^PW_(CD|CL|CP|TIB)/.test(m.name)) for (const t of m.tris) {
    const v = t.map((i) => m.verts[i]), lo = [0, 1].map((k) => Math.floor(Math.min(...v.map((p) => p[k])) / G)), hi = [0, 1].map((k) => Math.floor(Math.max(...v.map((p) => p[k])) / G));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) { const id = i * 4096 + j; if (!cells.has(id)) cells.set(id, []); cells.get(id).push(v); }
  }
  return (x, y) => {
    let top = null;
    for (const [a, b, c] of cells.get(Math.floor(x / G) * 4096 + Math.floor(y / G)) ?? []) {
      const q = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(q) < 1e-9) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / q, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / q;
      if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue; const z = u * a[2] + w * b[2] + (1 - u - w) * c[2]; if (top === null || z > top) top = z;
    }
    return top;
  };
}
const shapes = new Map();
const shapeOf = (model) => { const id = model.toLowerCase(); if (!shapes.has(id)) { const b = assetBuffer(model, { entries: [] }); if (!b) shapes.set(id, null); else { const M = drawnMeshes(b), t = M.filter((m) => !/^pine/.test(id) || /TRUNK/i.test(m.name)), v = (t.length ? t : M).flatMap((m) => m.verts); shapes.set(id, { box: modelBox(M), foot: v.length ? underside(v, { ringOnly: !/rock/.test(id) }) : [] }); } } return shapes.get(id); };

export function settle(design) {
  const d = structuredClone(design), meshes = networkMeshes(d), ground = groundOf(meshes), street = groundOf(meshes.filter((m) => !/^PW_S[BH]/.test(m.name))), floor = groundOf(meshes.filter((m) => !/^PW_CG/.test(m.name))), gone = [], out = { moved: 0, lowered: 0, removed: 0, kinds: {} };
  // a place's own crates and sandbags keep their spot, unless the rough rock of a cave mouth has grown over it: then they step clear of it
  const rockOver = (m, x, y) => { const s = shapeOf(m.model); if (!s?.box) return false; const a = (m.deg ?? 0) * Math.PI / 180, rot = [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]; return worldCorners(s.box, [x, y, 0], rot).concat([[x, y, 0]]).some((p) => { const all = ground(p[0], p[1]), own = floor(p[0], p[1]); return all !== null && own !== null && all - own > 0.2; }); };
  const besideRock = (m) => {
    if ((m.z ?? 0) > 1 || !rockOver(m, ...m.at)) return;
    for (const r of [0.8, 1.6, 2.4, 3.2]) for (let k = 0; k < 8; k++) { const x = m.at[0] + r * Math.cos(k * Math.PI / 4), y = m.at[1] + r * Math.sin(k * Math.PI / 4), a = floor(...m.at), b = floor(x, y); if (b === null || Math.abs(a - b) > 0.05 || rockOver(m, x, y)) continue; m.at = [+x.toFixed(2), +y.toFixed(2)]; out.moved++; return; }
    gone.push(m);
  };
  for (const m of d.models ?? []) {
    if (!m.at || m.under !== undefined) continue;
    if (m.landmark && !NATURAL.test(m.model)) { besideRock(m); continue; }
    const s = shapeOf(m.model); if (!s?.box) continue;
    const a = (m.deg ?? 0) * Math.PI / 180, rot = [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1], at = (z) => [m.at[0], m.at[1], z], natural = NATURAL.test(m.model), pine = /^pine/i.test(m.model);
    const under = s.foot.map((v) => place(v, at(0), rot)), tops = under.map((p) => ground(p[0], p[1])).filter((z) => z !== null);
    if (!tops.length || tops.length < under.length) { gone.push(m); continue; }
    // a town house is not ground: nothing loose goes on its roof, and nothing stands half inside it
    if (under.concat([m.at]).some((p) => ground(p[0], p[1]) - (street(p[0], p[1]) ?? 0) > 0.25)) { gone.push(m); continue; }
    // no part of the foot in the air: the origin goes to where the highest gap closes, a few centimetres in for growing things
    const z = -rimGap(under, (x, y) => ground(x, y)) - (natural ? 0.06 : 0) + (natural ? 0 : 0.01);
    const v = pine ? { status: 'ok' } : classify(worldCorners(s.box, at(z), rot), (x, y) => ground(x, y) ?? NaN, { tol: 0.27, uneven: 0.95 });
    const dig = Math.max(...tops) - Math.min(...tops);
    if (v.status !== 'ok' || (!natural && v.gmax - v.gmin > 0.32) || (pine && dig > 0.9) || (/bush|dead/i.test(m.model) && dig > 0.8)) { gone.push(m); continue; }
    if (m.z === undefined || m.z === null || Math.abs(z - m.z) > 0.01) out.lowered++;
    m.z = +z.toFixed(3); m.sink = 0; m.settled = true;
  }
  const twin = (a, b) => a.model === b.model && a.at[0] * b.at[0] < 0 && Math.hypot(Math.abs(a.at[0]) - Math.abs(b.at[0]), a.at[1] - b.at[1]) < 2.6, off = new Set(gone);
  for (const g of gone) { const t = d.models.filter((m) => !off.has(m) && m.under === undefined && twin(g, m)).sort((a, b) => Math.hypot(Math.abs(a.at[0]) - Math.abs(g.at[0]), a.at[1] - g.at[1]) - Math.hypot(Math.abs(b.at[0]) - Math.abs(g.at[0]), b.at[1] - g.at[1]))[0]; if (t && !gone.some((q) => q !== g && twin(q, g))) off.add(t); }
  for (const m of off) out.kinds[m.model] = (out.kinds[m.model] ?? 0) + 1;
  d.models = d.models.filter((m) => !off.has(m)); out.removed = off.size;
  return { design: d, report: out, tips: peaks(d, 20, meshes) };
}
