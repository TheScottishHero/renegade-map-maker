import { KIT_ROOT } from './kit-root.mjs';
// design-gen.mjs - build a Z-up terrain W3D (hierarchy + meshes) from a design spec (designs/*.design.json).
// Usage: node design-gen.mjs <design.json> <out.w3d>      Library: generateDesign(design) -> { data, stats }
import { readFileSync, writeFileSync } from 'node:fs';
import { surfaceFor } from './surface-catalog.mjs';
import { splitLayers } from '../renegade-tools/ground-layers.mjs';
import { terrainMeshes } from './terrain-field.mjs';
import { entranceTrialMeshes } from './entrance-trial.mjs';
import { layerCardMeshes } from './layer-card.mjs';
import { levelMeshes } from './levels.mjs';
import { hierarchyChunk, meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';

const TPL_SRC = (KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d');
const SOLID = 0xb0;   // physical + projectile + camera, as stock terrain
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

class Mesh {
  constructor(name, texture, uvScale, solid = true) { this.name = name; this.texture = texture; this.s = uvScale; this.solid = solid; this.verts = []; this.tris = []; this.uvs = []; }
  uv(p, n) {
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    if (az >= ax && az >= ay) return [p[0] / this.s, p[1] / this.s];
    if (ax >= ay) return [p[1] / this.s, p[2] / this.s];
    return [p[0] / this.s, p[2] / this.s];
  }
  // quad p0..p3 (a planar loop); winding is flipped if needed so the face looks along wantN
  quad(p0, p1, p2, p3, wantN) {
    let pts = [p0, p1, p2, p3];
    let n = cross(sub(p1, p0), sub(p2, p0));
    if (Math.hypot(...n) < 1e-9) n = cross(sub(p2, p0), sub(p3, p0));
    if (dot(n, wantN) < 0) pts = [p0, p3, p2, p1];
    const base = this.verts.length;
    for (const p of pts) { this.verts.push(p); this.uvs.push(this.uv(p, wantN)); }
    this.tris.push([base, base + 1, base + 2], [base, base + 2, base + 3]);
  }
  // quad with explicit texture coordinates per corner (roads: markings follow the road, 22 Nov)
  quadUV(p0, p1, p2, p3, t0, t1, t2, t3, wantN) {
    let pts = [p0, p1, p2, p3], ts = [t0, t1, t2, t3];
    let n = cross(sub(p1, p0), sub(p2, p0)); if (Math.hypot(...n) < 1e-9) n = cross(sub(p2, p0), sub(p3, p0));
    if (dot(n, wantN) < 0) { pts = [p0, p3, p2, p1]; ts = [t0, t3, t2, t1]; }
    const base = this.verts.length; pts.forEach((p, k) => { this.verts.push(p); this.uvs.push(ts[k]); });
    this.tris.push([base, base + 1, base + 2], [base, base + 2, base + 3]);
  }
  tri(p0, p1, p2, wantN) {
    let pts = [p0, p1, p2];
    if (dot(cross(sub(p1, p0), sub(p2, p0)), wantN) < 0) pts = [p0, p2, p1];
    const base = this.verts.length;
    for (const p of pts) { this.verts.push(p); this.uvs.push(this.uv(p, wantN)); }
    this.tris.push([base, base + 1, base + 2]);
  }
}

const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function inShape(s, x, y) { return s.type === 'circle' ? Math.hypot(x - s.c[0], y - s.c[1]) <= s.r : x >= s.min[0] && x <= s.max[0] && y >= s.min[1] && y <= s.max[1]; }
const mirrorShape = (s) => (s.type === 'circle' ? { ...s, c: [-s.c[0], s.c[1]] } : { ...s, min: [-s.max[0], s.min[1]], max: [-s.min[0], s.max[1]] });

// rule cards (game-data/catalog/rule-cards.json): defaults and limits per feature, learned from the stock maps
const CARDS = JSON.parse(readFileSync((KIT_ROOT + '/tools/game-data/catalog/rule-cards.json'), 'utf8'));

// ---- tunnel (22 Nov) ------------------------------------------------------------------------------------------------
// t: { path: [[x,y], ...] axis-aligned, on the 4 m grid; width?, height?, floor_z?, cover_every?, name? }
// The tunnel's line is cut out of the ground top (the cut's edge skirts become the walls), with a floor, a ceiling and a "lid"
// (ground surface put back) over the covered part, an open entrance ramp at each end (length from the max ramp slope) and cover
// boxes every cover_every m on alternating sides. Returns { holes (rects removed from the plateau), meshes, info }.
// v2 (22 Nov): a FLOOR PROFILE z(s) along the path drives everything. Knots: an open end ramps from the ground (zt) down to the floor
// over L; a closed end (junction with another tunnel) starts at its floor; t.steps [{ at: metres along, to_z }] change level inside
// (ceiling follows, ramp at the card's max slope). t.open = [startOpen, endOpen] (default both open); t.start_z = floor at a closed start.
export function tunnelPlan(d, t, n) {
  const C = CARDS.tunnel, K = (C.kinds || {})[t.kind || 'vehicle'] || {}, w = t.width || K.width || C.width.default, h = t.height || K.height || C.height.default, hw = w / 2, zt = d.base.top_z;
  const fz = t.floor_z ?? zt - C.ground_above_min - h, tanR = Math.tan((C.ramp_slope_max_deg * Math.PI) / 180);
  const rampLen = (dz) => Math.ceil(Math.abs(dz) / tanR / 4) * 4;
  const open = t.open || [true, true], L0 = open[0] ? (t.entrance_length || rampLen(zt - (t.start_z ?? fz))) : 0;
  const P = t.path, segs = P.slice(1).map((q, i) => ({ a: P[i], b: q }));
  const dir = (s) => [Math.sign(s.b[0] - s.a[0]), Math.sign(s.b[1] - s.a[1])];
  const len = (s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const S = segs.reduce((a, s) => a + len(s), 0), segStart = []; { let acc = 0; for (const s of segs) { segStart.push(acc); acc += len(s); } }
  // profile knots (s, z)
  const knots = []; let zc = t.start_z ?? fz;
  if (open[0]) { knots.push([0, zt], [L0, zc]); } else knots.push([0, zc]);
  for (const st of [...(t.steps || [])].sort((a, b) => a.at - b.at)) { knots.push([st.at, zc], [st.at + rampLen(st.to_z - zc), st.to_z]); zc = st.to_z; }
  const L1 = open[1] ? (t.entrance_length || rampLen(zt - zc)) : 0;
  if (open[1]) knots.push([S - L1, zc], [S, zt]); else knots.push([S, zc]);
  const zAt = (s) => { for (let k = 1; k < knots.length; k++) if (s <= knots[k][0] + 1e-6) { const [s0, z0] = knots[k - 1], [s1, z1] = knots[k]; return s1 === s0 ? z1 : z0 + (z1 - z0) * (s - s0) / (s1 - s0); } return knots[knots.length - 1][1]; };
  const coveredAt = (s) => s >= L0 - 1e-6 && s <= S - L1 + 1e-6;
  const tag = t.name || `PW_TUN${n}`, tex = { ...C.textures, ...((C.styles || {})[t.style] || {}), ...(t.textures || {}) };
  const floor = new Mesh(`${tag}_FLOOR`, tex.floor, 8), ceil = new Mesh(`${tag}_CEIL`, tex.ceiling, 8), lid = new Mesh(`${tag}_LID`, d.base.top_texture, d.base.uv), boxes = new Mesh(`${tag}_COVER`, C.cover.texture, 2), wallsIn = new Mesh(`${tag}_WALL`, tex.wall, 8);
  const holes = [];
  segs.forEach((sg, i) => {
    const u = dir(sg), side = [-u[1], u[0]], l = len(sg), s0 = segStart[i];
    // the cut: widened by hw at joints and at CLOSED ends (they overlap the tunnel they join); open mouths are not widened
    const extA = i === 0 && open[0] ? 0 : hw, extB = i === segs.length - 1 && open[1] ? 0 : hw;
    const A = [sg.a[0] - u[0] * extA, sg.a[1] - u[1] * extA], B = [sg.b[0] + u[0] * extB, sg.b[1] + u[1] * extB];
    // open mouths: pull the cut's end inward onto the nearest ground-grid line, otherwise the cut swallows the whole 4 m cell the mouth
    // sits in and leaves a pit past the ramp (22 Nov, user: 'gap at the top of the tunnels')
    { const GO = d.grid_offset ?? 2, snapIn = (v, sgn) => (sgn > 0 ? Math.ceil((v - GO) / 4) * 4 + GO : Math.floor((v - GO) / 4) * 4 + GO); const ax = u[0] ? 0 : 1;
      if (!extA) A[ax] = snapIn(A[ax], u[ax]); if (!extB) B[ax] = snapIn(B[ax], -u[ax]); }
    holes.push({ type: 'rect', min: [Math.min(A[0], B[0]) - (u[0] ? 0 : hw), Math.min(A[1], B[1]) - (u[1] ? 0 : hw)], max: [Math.max(A[0], B[0]) + (u[0] ? 0 : hw), Math.max(A[1], B[1]) + (u[1] ? 0 : hw)] });
    // pieces between profile knots (and the joint widening at each end, kept flat at the end height)
    const cuts = [...new Set([0, l, ...knots.map(([s]) => s - s0).filter((x) => x > 0 && x < l)])].sort((a, b) => a - b);
    const pts = (a) => [sg.a[0] + u[0] * a, sg.a[1] + u[1] * a];
    // which sides keep their wall lining: k = -1 / +1 (side vector * k). 22 Nov (in game: walls blocked openings / left gaps):
    //  - the joint piece at a bend keeps only the OUTER side; the next segment's joint piece likewise
    //  - a closed end (overlap into the tunnel it joins) gets no lining at all
    //  - pieces along a junction opening (t.openings: [{ at:[x,y], out:[dx,dy], w }]) drop the lining on the side the branch leaves from
    const sideOf = (v) => (side[0] * v[0] + side[1] * v[1] > 0.5 ? 1 : side[0] * v[0] + side[1] * v[1] < -0.5 ? -1 : 0);
    const nextU = i + 1 < segs.length ? dir(segs[i + 1]) : null, prevU = i > 0 ? dir(segs[i - 1]) : null;
    const openSidesAt = (a, b) => { const out = new Set(); for (const op of t.openings || []) { const d = (op.at[0] - sg.a[0]) * u[0] + (op.at[1] - sg.a[1]) * u[1], off = Math.abs((op.at[0] - sg.a[0]) * side[0] + (op.at[1] - sg.a[1]) * side[1]); if (off > hw + 1) continue; if (b > d - op.w / 2 && a < d + op.w / 2) out.add(sideOf(op.out)); } return out; };
    for (const op of t.openings || []) { const d = (op.at[0] - sg.a[0]) * u[0] + (op.at[1] - sg.a[1]) * u[1], off = Math.abs((op.at[0] - sg.a[0]) * side[0] + (op.at[1] - sg.a[1]) * side[1]); if (off <= hw + 1) for (const x of [d - op.w / 2, d + op.w / 2]) if (x > 0 && x < l) cuts.push(x); }
    cuts.sort((p, q) => p - q);
    const piece = (a, b, za, zb, cov, keep = [-1, 1]) => {
      const pa = pts(a), pb = pts(b), q = (p, k, z) => [p[0] + side[0] * k * hw, p[1] + side[1] * k * hw, z];
      floor.quad(q(pa, -1, za), q(pb, -1, zb), q(pb, 1, zb), q(pa, 1, za), [0, 0, 1]);
      if (!cov) return;
      ceil.quad(q(pa, -1, za + h), q(pb, -1, zb + h), q(pb, 1, zb + h), q(pa, 1, za + h), [0, 0, -1]);
      lid.quad(q(pa, -1, zt), q(pb, -1, zt), q(pb, 1, zt), q(pa, 1, zt), [0, 0, 1]);
      for (const k of keep) { const e = (hw - 0.05) / hw; wallsIn.quad(q(pa, k * e, za), q(pb, k * e, zb), q(pb, k * e, zb + h), q(pa, k * e, za + h), [-side[0] * k, -side[1] * k, 0]); }
    };
    if (extA) piece(-hw, 0, zAt(s0), zAt(s0), true, i === 0 ? [] : [-1, 1].filter((k) => k !== sideOf([-prevU[0], -prevU[1]])));
    for (let k = 0; k + 1 < cuts.length; k++) { const a = cuts[k], b = cuts[k + 1]; if (b - a < 0.01) continue; const shut = openSidesAt(a, b); piece(a, b, zAt(s0 + a), zAt(s0 + b), coveredAt(s0 + (a + b) / 2), [-1, 1].filter((s) => !shut.has(s))); }
    if (extB) piece(l, l + hw, zAt(s0 + l), zAt(s0 + l), true, i === segs.length - 1 ? [] : [-1, 1].filter((k) => k !== sideOf(nextU)));
  });
  // portal walls (22 Nov): where the tunnel goes from open to covered, close the slot between the ceiling and the ground lid across
  // the full width, so nobody sees or slips into the hollow under the ground
  const posAt = (s) => { for (let i = segs.length - 1; i >= 0; i--) if (s >= segStart[i] - 1e-6) { const u = dir(segs[i]), a = Math.min(s - segStart[i], len(segs[i])); return { p: [segs[i].a[0] + u[0] * a, segs[i].a[1] + u[1] * a], u }; } return null; };
  for (const [s, sgn] of [[L0, -1], [S - L1, 1]]) {
    if (!(open[sgn < 0 ? 0 : 1]) || s <= 0 || s >= S) continue;
    const at = posAt(s); if (!at) continue; const sd = [-at.u[1], at.u[0]], zc = zAt(s) + h; if (zc >= zt - 0.05) continue;
    const c = (k, z) => [at.p[0] + sd[0] * k * hw, at.p[1] + sd[1] * k * hw, z];
    wallsIn.quad(c(-1, zc), c(1, zc), c(1, zt), c(-1, zt), [at.u[0] * sgn, at.u[1] * sgn, 0]);
  }
  // cover boxes on alternating sides along flat covered stretches (none in narrow infantry tunnels)
  const cs = C.cover.size, every = t.cover_every ?? (t.kind === 'infantry' ? 0 : C.cover.every_m); let side = 1, placed = 0;
  const flatAt = (s) => Math.abs(zAt(s - 2) - zAt(s + 2)) < 0.05;
  if (every > 0) segs.forEach((sg, i) => {
    const u = dir(sg), s0 = segStart[i];
    for (let a = every / 2; a <= len(sg) - every / 2; a += every) {
      const s = s0 + a; if (!coveredAt(s - every / 2) || !coveredAt(s + every / 2) || !flatAt(s)) continue;
      const here = [sg.a[0] + u[0] * a, sg.a[1] + u[1] * a]; if ((t.openings || []).some((op) => Math.hypot(op.at[0] - here[0], op.at[1] - here[1]) < op.w)) continue;   // keep junctions clear
      const c = [sg.a[0] + u[0] * a + -u[1] * side * (hw - 0.4 - cs[0] / 2), sg.a[1] + u[1] * a + u[0] * side * (hw - 0.4 - cs[0] / 2)], z = zAt(s);
      box(boxes, [c[0] - cs[0] / 2, c[1] - cs[1] / 2, z], [c[0] + cs[0] / 2, c[1] + cs[1] / 2, z + cs[2]]); side = -side; placed++;
    }
  });
  // infantry tunnels: crate blockers across each OPEN mouth on the ground outside, leaving a gap only infantry fit through (user rule)
  let blockers = 0;
  if (t.kind === 'infantry') for (const [sg, end] of [[segs[0], 'a'], [segs[segs.length - 1], 'b']]) {
    if (!open[end === 'a' ? 0 : 1]) continue;
    const u = dir(sg), sgn = end === 'a' ? 1 : -1, M = end === 'a' ? sg.a : sg.b, gapW = (CARDS.blocker || {}).gap_for_infantry_m || 1.5, cw = hw - gapW / 2, sd = [-u[1], u[0]];
    for (const k of [-1, 1]) { const c = [M[0] - u[0] * sgn * 1.5 + sd[0] * k * (gapW / 2 + cw / 2), M[1] - u[1] * sgn * 1.5 + sd[1] * k * (gapW / 2 + cw / 2)]; const ex = [Math.abs(sd[0]) * cw / 2 + Math.abs(u[0]) * 0.8, Math.abs(sd[1]) * cw / 2 + Math.abs(u[1]) * 0.8];
      box(boxes, [c[0] - ex[0], c[1] - ex[1], zt], [c[0] + ex[0], c[1] + ex[1], zt + 1.6]); blockers++; }
  }
  // profile facts for the checker
  let maxSlope = 0, minAbove = Infinity; for (let k = 1; k < knots.length; k++) { const ds = knots[k][0] - knots[k - 1][0]; if (ds > 0) maxSlope = Math.max(maxSlope, Math.atan(Math.abs(knots[k][1] - knots[k - 1][1]) / ds) * 180 / Math.PI); }
  for (let s = L0; s <= S - L1; s += 2) minAbove = Math.min(minAbove, zt - (zAt(s) + h));
  return { holes, meshes: [floor, ceil, lid, wallsIn, ...(placed || blockers ? [boxes] : [])], zAt, length: S,
    info: { name: tag, kind: t.kind || 'vehicle', blockers, width: w, height: h, floor_z: fz, levels: [...new Set(knots.map((k) => k[1]).filter((z) => z < zt))].map((z) => +z.toFixed(1)),
      ground_above: +(minAbove === Infinity ? zt - (fz + h) : minAbove).toFixed(1), ramp_length: Math.max(L0, L1), ramp_slope_deg: +maxSlope.toFixed(1), length: S, covered: +(S - L0 - L1).toFixed(0), cover_boxes: placed, open, knots: knots.map(([s, z]) => [+s.toFixed(1), +z.toFixed(1)]) } };
}

// ---- tunnel network (22 Nov): "from x to y, with these exits, on these levels" -> branches built with tunnelPlan ------------------
// t: { network: true, from:[x,y], to:[x,y], via?:[[x,y]], exits?: [{ at:[x,y], floor_z? }], kind?, style?, floor_z?, avoid?: [[x,y,r]] }
// Main line: straight when from/to share an axis, otherwise an L; the elbow is chosen to stay clear of the bases (design pads, r 30 m)
// and of t.avoid circles. Each exit: a spur from the nearest point of the main line, leaving it at right angles, turning toward the
// exit if needed, closed where it joins (overlapping the main cut) and open (ramp up) at the exit; a spur with its own floor_z steps
// to that level right after the junction (a lower level).
const snap4 = (v) => Math.round(v / 4) * 4;
export function routeL(a, b, avoid) {
  if (a[0] === b[0] || a[1] === b[1]) return [a, b];
  const score = (e) => { let pen = 0; for (const [p, q] of [[a, e], [e, b]]) for (let k = 0; k <= 40; k++) { const x = p[0] + (q[0] - p[0]) * k / 40, y = p[1] + (q[1] - p[1]) * k / 40; for (const [cx, cy, r] of avoid) if (Math.hypot(x - cx, y - cy) < r) pen++; } return pen; };
  const e1 = [b[0], a[1]], e2 = [a[0], b[1]]; return score(e1) <= score(e2) ? [a, e1, b] : [a, e2, b];
}
export function tunnelNetwork(d, t, n) {
  const avoid = [...Object.values(d.pads || {}).map((p) => [p[0], p[1], 30]), ...(t.avoid || [])];
  const pts = [t.from, ...(t.via || []), t.to].map((p) => p.map(snap4));
  let main = [pts[0]]; for (let k = 1; k < pts.length; k++) main.push(...routeL(main[main.length - 1], pts[k], avoid).slice(1));
  main = main.filter((p, k) => k === 0 || p[0] !== main[k - 1][0] || p[1] !== main[k - 1][1]);
  const tag = t.name || `PW_NET${n}`, base = { kind: t.kind, style: t.style, width: t.width, height: t.height, floor_z: t.floor_z, cover_every: t.cover_every };
  const branches = [{ ...base, name: tag, path: main, open: [true, true] }];
  (t.exits || []).forEach((ex, k) => {
    const E = (ex.at || ex).map(snap4); let best = null;
    for (let i = 0; i + 1 < main.length; i++) { const a = main[i], b = main[i + 1], horiz = a[1] === b[1];
      const J = horiz ? [Math.min(Math.max(E[0], Math.min(a[0], b[0])), Math.max(a[0], b[0])), a[1]] : [a[0], Math.min(Math.max(E[1], Math.min(a[1], b[1])), Math.max(a[1], b[1]))];
      const dist = Math.hypot(E[0] - J[0], E[1] - J[1]); if (!best || dist < best.dist) best = { J: J.map(snap4), horiz, dist }; }
    const J = best.J, elbow = best.horiz ? [J[0], E[1]] : [E[0], J[1]];          // leave the main line at right angles, then turn to the exit
    const path = [J, elbow, E].filter((p, q, arr) => q === 0 || p[0] !== arr[q - 1][0] || p[1] !== arr[q - 1][1]);
    const mainZ = t.floor_z ?? null, own = ex.floor_z;
    branches.push({ ...base, name: `${tag}_EXIT${k + 1}`, path, open: [false, true], start_z: mainZ ?? undefined, floor_z: own ?? t.floor_z, steps: own !== undefined && own !== mainZ ? [{ at: (t.width || 12) / 2 + 4, to_z: own }] : undefined, cover_every: ex.cover_every ?? 0 });
  });
  // tell the main line where each spur leaves (wall gap + no cover box there)
  branches[0].openings = branches.slice(1).map((b) => { const p = b.path; const dx = Math.sign(p[1][0] - p[0][0]), dy = Math.sign(p[1][1] - p[0][1]); return { at: p[0], out: [dx, dy], w: (b.width || (CARDS.tunnel.kinds?.[b.kind || 'vehicle']?.width) || CARDS.tunnel.width.default) + 2 }; });
  // a spur that steps to its own level starts at the main floor: give it the main floor as start_z
  const mainPlan = tunnelPlan(d, branches[0], n); const mainFz = mainPlan.info.floor_z;
  const plans = [mainPlan, ...branches.slice(1).map((b, k) => tunnelPlan(d, { ...b, start_z: b.steps ? mainFz : b.start_z, floor_z: b.steps ? b.steps[0].to_z : mainFz }, `${n}_${k + 1}`))];
  return { holes: plans.flatMap((p) => p.holes), meshes: plans.flatMap((p) => p.meshes), plans, branches, info: { name: tag, main: main, exits: (t.exits || []).length, branches: plans.map((p) => p.info) } };
}

// ---- box helper: a solid (or not) box as 5 or 6 quads ----------------------------------------------------------------------
function box(m, lo, hi, bottom = false) {
  m.quad([lo[0], lo[1], hi[2]], [hi[0], lo[1], hi[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]], [0, 0, 1]);
  m.quad([lo[0], lo[1], lo[2]], [hi[0], lo[1], lo[2]], [hi[0], lo[1], hi[2]], [lo[0], lo[1], hi[2]], [0, -1, 0]);
  m.quad([lo[0], hi[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]], [0, 1, 0]);
  m.quad([lo[0], lo[1], lo[2]], [lo[0], hi[1], lo[2]], [lo[0], hi[1], hi[2]], [lo[0], lo[1], hi[2]], [-1, 0, 0]);
  m.quad([hi[0], lo[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]], [hi[0], lo[1], hi[2]], [1, 0, 0]);
  if (bottom) m.quad([lo[0], lo[1], lo[2]], [hi[0], lo[1], lo[2]], [hi[0], hi[1], lo[2]], [lo[0], hi[1], lo[2]], [0, 0, -1]);
}
const SIDES = { '+x': [1, 0], '-x': [-1, 0], '+y': [0, 1], '-y': [0, -1] };

// ---- ladder (22 Nov) -------------------------------------------------------------------------------------------------------
// Visible part only (rails + rungs, texture ladder.dds, no collision); the climb objects (Transition presets 959 bottom / 960 top,
// class 0x40124) are written into the level by ldd-ladders.mjs from ladderObjects(). Mission rule: the top object sits straight above the
// bottom one, same facing, 1.4-6.4 m higher. base [x,y,z] = foot of the ladder against the wall; out = unit vector away from the wall.
export function ladderMesh(m, base, out, height) {
  const C = CARDS.ladder_geometry || { width: 0.7, rail: 0.08, rung_every: 0.35, off_wall: 0.15 };
  const side = [-out[1], out[0]], hw = C.width / 2, o = C.off_wall, r = C.rail;
  for (const s of [-1, 1]) { const cx = base[0] + side[0] * s * hw + out[0] * o, cy = base[1] + side[1] * s * hw + out[1] * o; box(m, [cx - r, cy - r, base[2]], [cx + r, cy + r, base[2] + height + 0.9]); }
  for (let z = 0.3; z < height + 0.5; z += C.rung_every) { const a = [base[0] - side[0] * hw + out[0] * o, base[1] - side[1] * hw + out[1] * o], b = [base[0] + side[0] * hw + out[0] * o, base[1] + side[1] * hw + out[1] * o];
    box(m, [Math.min(a[0], b[0]) - 0.03, Math.min(a[1], b[1]) - 0.03, base[2] + z - 0.03], [Math.max(a[0], b[0]) + 0.03, Math.max(a[1], b[1]) + 0.03, base[2] + z + 0.03]); }
}
// climb objects for one ladder: bottom at the foot, top straight above at the climb height, both facing the wall (x axis = -out)
export function ladderObjects(base, out, height) {
  const fx = [-out[0], -out[1]], T = (p) => [fx[0], -fx[1], 0, p[0], fx[1], fx[0], 0, p[1], 0, 0, 1, p[2]];
  const at = [base[0] + out[0] * 0.8, base[1] + out[1] * 0.8];
  return [{ preset: 959, transform: T([at[0], at[1], base[2]]) }, { preset: 960, transform: T([at[0], at[1], base[2] + height]) }];
}

// ---- hill (22 Nov) ---------------------------------------------------------------------------------------------------------
// h: { c:[x,y], radius, height, top_radius?, texture?, sides?, ramps?: [{ dir:'+x'|'-x'|'+y'|'-y', width?, texture? }] }
// A round hill on the base ground: flat top (walkable) and an even slope down to the radius; ramps (roads) run straight from the top edge
// down at the ramp card's max slope, with side walls down to the ground so nothing falls under them.
export function hillPlan(d, h, n) {
  const RP = CARDS.ramp, zt = d.base.top_z, tag = h.name || `PW_HILL${n}`, N = h.sides || 32;
  const R = h.radius, rt = h.top_radius ?? Math.max(6, R * 0.25), Z = zt + h.height;
  const tex = h.texture || 'l02_snow.tga', top = new Mesh(`${tag}_TOP`, tex, 16), side = new Mesh(`${tag}_SLOPE`, tex, 16);
  for (let i = 0; i < N; i++) {
    const a0 = (2 * Math.PI * i) / N, a1 = (2 * Math.PI * (i + 1)) / N, c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)];
    top.tri([h.c[0], h.c[1], Z], [h.c[0] + rt * c0[0], h.c[1] + rt * c0[1], Z], [h.c[0] + rt * c1[0], h.c[1] + rt * c1[1], Z], [0, 0, 1]);
    const am = (a0 + a1) / 2, nrm = [Math.cos(am) * h.height, Math.sin(am) * h.height, R - rt];
    side.quad([h.c[0] + rt * c0[0], h.c[1] + rt * c0[1], Z], [h.c[0] + rt * c1[0], h.c[1] + rt * c1[1], Z], [h.c[0] + R * c1[0], h.c[1] + R * c1[1], zt], [h.c[0] + R * c0[0], h.c[1] + R * c0[1], zt], nrm);
  }
  const meshes = [top, side], info = { name: tag, centre: h.c, radius: R, top_radius: rt, height: h.height, top_z: Z, slope_deg: +(Math.atan(h.height / (R - rt)) * 180 / Math.PI).toFixed(1), ramps: [] }, boxes = [{ min: [h.c[0] - R, h.c[1] - R], max: [h.c[0] + R, h.c[1] + R], key: tag }];
  (h.ramps || []).forEach((r, k) => {
    const o = SIDES[r.dir], w = r.width || RP.width_min, L = h.height / Math.tan((RP.slope_max_deg * Math.PI) / 180), sideV = [-o[1], o[0]];
    const T = [h.c[0] + o[0] * (rt - 1), h.c[1] + o[1] * (rt - 1)], F = [T[0] + o[0] * L, T[1] + o[1] * L], hw = w / 2;
    const road = new Mesh(`${tag}_ROAD${k + 1}`, r.texture || 'cc_road2.tga', 8), wall = new Mesh(`${tag}_ROADWALL${k + 1}`, d.base.skirt_texture, d.base.uv);
    const P = (p, s, z) => [p[0] + sideV[0] * s * hw, p[1] + sideV[1] * s * hw, z];
    // road texture: across the road = u (0..1 over the width), along = v (one tile per road width) - lane markings run along v
    const along = Math.hypot(L, h.height) / w;
    road.quadUV(P(T, -1, Z), P(T, 1, Z), P(F, 1, zt), P(F, -1, zt), [0, 0], [1, 0], [1, along], [0, along], [0, 0, 1]);
    for (const s of [-1, 1]) wall.tri(P(T, s, Z), P(T, s, zt), P(F, s, zt), [sideV[0] * s, sideV[1] * s, 0]);
    meshes.push(road, wall);
    info.ramps.push({ dir: r.dir, length: +L.toFixed(1), slope_deg: RP.slope_max_deg, width: w, foot: F.map((v) => +v.toFixed(1)), texture: r.texture || 'cc_road2.tga' });
    boxes.push({ min: [Math.min(T[0], F[0]) - (o[0] ? 0 : hw), Math.min(T[1], F[1]) - (o[1] ? 0 : hw)], max: [Math.max(T[0], F[0]) + (o[0] ? 0 : hw), Math.max(T[1], F[1]) + (o[1] ? 0 : hw)], key: `${tag} road ${r.dir}` });
  });
  return { meshes, info, boxes };
}

// ---- structure (22 Nov): City-style block building with a flat walkable roof, side ramps and ladders ----------------------
// s: { c:[x,y], size:[w,d,h], textures?:{ wall, roof, ramp }, ramps?:[{ side:'+x'|'-x'|'+y'|'-y', width? }], ladders?:[{ side }] }
export function structurePlan(d, s, n) {
  const R = CARDS.structure || {}, zt = d.base.top_z, [w, dd, h] = s.size, tag = s.name || `PW_STR${n}`;
  const tx = { wall: 'ref_concrt.tga', roof: 'stp_tarmak.tga', ramp: 'hpad_floor1.tga', ...(R.textures || {}), ...(s.textures || {}) };
  const lo = [s.c[0] - w / 2, s.c[1] - dd / 2, zt], hi = [s.c[0] + w / 2, s.c[1] + dd / 2, zt + h];
  const walls = new Mesh(`${tag}_WALL`, tx.wall, 4), roof = new Mesh(`${tag}_ROOF`, tx.roof, 4), rampM = new Mesh(`${tag}_RAMP`, tx.ramp, 4), lad = new Mesh(`${tag}_LADDER`, 'ladder.dds', 1, false);
  walls.quad([lo[0], lo[1], lo[2]], [hi[0], lo[1], lo[2]], [hi[0], lo[1], hi[2]], [lo[0], lo[1], hi[2]], [0, -1, 0]);
  walls.quad([lo[0], hi[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]], [0, 1, 0]);
  walls.quad([lo[0], lo[1], lo[2]], [lo[0], hi[1], lo[2]], [lo[0], hi[1], hi[2]], [lo[0], lo[1], hi[2]], [-1, 0, 0]);
  walls.quad([hi[0], lo[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]], [hi[0], lo[1], hi[2]], [1, 0, 0]);
  roof.quad([lo[0], lo[1], hi[2]], [hi[0], lo[1], hi[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]], [0, 0, 1]);
  const slope = (R.ramp_slope_deg || 20) * Math.PI / 180, L = h / Math.tan(slope), info = { name: tag, size: s.size, roof_z: hi[2], ramps: [], ladders: [] }, objects = [];
  for (const r of s.ramps || []) {   // ramp runs along the wall on that side, rising toward the roof edge
    const o = SIDES[r.side], rw = r.width || R.ramp_width || 6, along = o[0] ? [0, 1] : [1, 0], half = o[0] ? dd / 2 : w / 2;
    const face = [s.c[0] + o[0] * (w / 2), s.c[1] + o[1] * (dd / 2)];      // wall centre on that side
    const top = [face[0] + along[0] * (half - 0.5), face[1] + along[1] * (half - 0.5)], foot = [top[0] - along[0] * L, top[1] - along[1] * L];
    const inA = [o[0] * 0, o[1] * 0], outB = [o[0] * rw, o[1] * rw];
    rampM.quad([foot[0] + inA[0], foot[1] + inA[1], zt], [foot[0] + outB[0], foot[1] + outB[1], zt], [top[0] + outB[0], top[1] + outB[1], hi[2]], [top[0] + inA[0], top[1] + inA[1], hi[2]], [0, 0, 1]);
    // landing on the roof edge so the ramp meets the roof flush
    info.ramps.push({ side: r.side, length: +L.toFixed(1), slope_deg: R.ramp_slope_deg || 20, foot: foot.map((v) => +v.toFixed(1)), width: rw });
  }
  for (const l of s.ladders || []) {
    const o = SIDES[l.side], base = [s.c[0] + o[0] * (w / 2), s.c[1] + o[1] * (dd / 2), zt];
    ladderMesh(lad, base, o, h); objects.push(...ladderObjects(base, o, h)); info.ladders.push({ side: l.side, height: h });
  }
  return { meshes: [walls, roof, ...(s.ramps?.length ? [rampM] : []), ...(s.ladders?.length ? [lad] : [])], objects, info, footprint: { min: [lo[0], lo[1]], max: [hi[0], hi[1]] } };
}

// plateau from a grid mask: merged-row top quads and merged-run vertical skirts down to the floor; holes (rects) are cut out
function plateau(d, shapes, prefix, holes = []) {
  const g = d.grid_cell, ex = d.extent, zt = d.base.top_z, zf = d.floor.z;
  // grid lines are anchored at 2 (mod 4) whatever the map size, so tunnel cuts (path points on the 4 m grid, half widths 2 or 6) end
  // exactly on grid lines (22 Nov: on a 680 m wide map the grid was shifted 2 m and every 12 m tunnel cut a 16 m strip, leaving open gaps)
  const GO = d.grid_offset ?? 2, x0 = Math.floor((-ex.x - GO) / g) * g + GO, y0 = Math.floor((-ex.y - GO) / g) * g + GO;
  const nx = Math.ceil((ex.x - x0) / g), ny = Math.ceil((ex.y - y0) / g);
  const X = (i) => x0 + i * g, Y = (j) => y0 + j * g;
  const inn = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && shapes.some((s) => inShape(s, X(i) + g / 2, Y(j) + g / 2)) && !holes.some((s) => inShape(s, X(i) + g / 2, Y(j) + g / 2));
  const top = new Mesh(`${prefix}_TOP`, d.base.top_texture, d.base.uv), skirt = new Mesh(`${prefix}_SKIRT`, d.base.skirt_texture, d.base.uv);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx;) {
      if (!inn(i, j)) { i++; continue; }
      let k = i; while (inn(k + 1, j)) k++;
      top.quad([X(i), Y(j), zt], [X(k + 1), Y(j), zt], [X(k + 1), Y(j + 1), zt], [X(i), Y(j + 1), zt], [0, 0, 1]);
      i = k + 1;
    }
  }
  for (let i = 0; i <= nx; i++) {
    for (const dir of [1, -1]) {
      const edge = (jj) => (dir === 1 ? inn(i - 1, jj) && !inn(i, jj) : inn(i, jj) && !inn(i - 1, jj));
      for (let j = 0; j < ny;) {
        if (!edge(j)) { j++; continue; }
        let k = j; while (k + 1 < ny && edge(k + 1)) k++;
        skirt.quad([X(i), Y(j), zf], [X(i), Y(k + 1), zf], [X(i), Y(k + 1), zt], [X(i), Y(j), zt], [dir, 0, 0]);
        j = k + 1;
      }
    }
  }
  for (let j = 0; j <= ny; j++) {
    for (const dir of [1, -1]) {
      const edge = (ii) => (dir === 1 ? inn(ii, j - 1) && !inn(ii, j) : inn(ii, j) && !inn(ii, j - 1));
      for (let i = 0; i < nx;) {
        if (!edge(i)) { i++; continue; }
        let k = i; while (k + 1 < nx && edge(k + 1)) k++;
        skirt.quad([X(i), Y(j), zf], [X(k + 1), Y(j), zf], [X(k + 1), Y(j), zt], [X(i), Y(j), zt], [0, dir, 0]);
        i = k + 1;
      }
    }
  }
  return [top, skirt];
}

function ramp(d, sign, prefix) {
  const r = d.base.ramp, m = new Mesh(`${prefix}_RAMP`, r.texture, d.base.uv);
  const x0 = sign * Math.abs(r.x), hw = r.width / 2, zt = d.base.top_z, zf = d.floor.z;
  const a = [x0 - hw, r.y_from, zt], b = [x0 + hw, r.y_from, zt], c = [x0 + hw, r.y_to, zf], e = [x0 - hw, r.y_to, zf];
  const n = cross(sub(b, a), sub(e, a));
  m.quad(a, b, c, e, n[2] >= 0 ? n : [-n[0], -n[1], -n[2]]);
  return m;
}

function bridge(d) {
  const b = d.bridge, zt = d.base.top_z, hw = b.width / 2, N = b.segments, xe = b.x_end, th = b.thickness;
  const zAt = (x) => zt + (b.crest_z - zt) * smooth((xe - Math.abs(x)) / (xe - b.crest_half_length));
  const top = new Mesh('PW_BRIDGE_TOP', b.texture, b.uv), und = new Mesh('PW_BRIDGE_UND', b.texture, b.uv), side = new Mesh('PW_BRIDGE_SIDE', b.texture, b.uv);
  const xs = Array.from({ length: N + 1 }, (_, i) => -xe + (2 * xe * i) / N);
  for (let i = 0; i < N; i++) {
    const x0 = xs[i], x1 = xs[i + 1], z0 = zAt(x0), z1 = zAt(x1);
    top.quad([x0, -hw, z0], [x1, -hw, z1], [x1, hw, z1], [x0, hw, z0], [0, 0, 1]);
    und.quad([x0, -hw, z0 - th], [x1, -hw, z1 - th], [x1, hw, z1 - th], [x0, hw, z0 - th], [0, 0, -1]);
    for (const sy of [-1, 1]) side.quad([x0, sy * hw, z0 - th], [x1, sy * hw, z1 - th], [x1, sy * hw, z1], [x0, sy * hw, z0], [0, sy, 0]);
  }
  return [top, und, side];
}

function cave(d) {
  const c = d.cave, m = new Mesh('PW_CAVE', c.texture, c.uv), s = new Mesh('PW_CAVE_SIDE', d.base.skirt_texture, d.base.uv);
  for (let i = 0; i < c.sides; i++) {
    const a0 = (2 * Math.PI * i) / c.sides, a1 = (2 * Math.PI * (i + 1)) / c.sides;
    const p0 = [c.c[0] + c.r * Math.cos(a0), c.c[1] + c.r * Math.sin(a0)], p1 = [c.c[0] + c.r * Math.cos(a1), c.c[1] + c.r * Math.sin(a1)];
    m.tri([c.c[0], c.c[1], c.top_z], [p0[0], p0[1], c.top_z], [p1[0], p1[1], c.top_z], [0, 0, 1]);
    const am = (a0 + a1) / 2;
    s.quad([p0[0], p0[1], d.floor.z], [p1[0], p1[1], d.floor.z], [p1[0], p1[1], c.top_z], [p0[0], p0[1], c.top_z], [Math.cos(am), Math.sin(am), 0]);
  }
  return [m, s];
}

// Tiberium field ground patch (22 Nov): stock Under's field is plain ground textured l03_tibgrnd; a thin non-solid disc 10 cm above the ground (3 cm lost to the grass in game).
function tibPatch(d) {
  const t = d.tiberium, r = d.tiberium_radius || 22, n = 24, z = (d.base?.top_z ?? t[2]) + 0.1, m = new Mesh('PW_TIBFIELD', 'l03_tibgrnd.tga', 8, true);   // solid: players stand on it (surface type 16 = Tiberium damage)
  for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n; m.tri([t[0], t[1], z], [t[0] + r * Math.cos(a0), t[1] + r * Math.sin(a0), z], [t[0] + r * Math.cos(a1), t[1] + r * Math.sin(a1), z], [0, 0, 1]); }
  return m;
}

// triangle surface type per texture, from the stock maps (surface-catalog.mjs); grass not in a stock single-texture mesh -> 17 (desert grass)
const surfaceOf = (tex) => surfaceFor(tex) || (/grass|grs/i.test(tex) ? 17 : 0);

// Water surfaces for terrain.lakes: a flat 24-sided sheet below floor level, drawn from above and below. PW_WATER* gets no collision.
export function lakeWater(d) {
  return (d.terrain?.lakes ?? []).map((L, k) => {
    const water = new Mesh('PW_WATER' + (k + 1), L.texture ?? 'water_texture.tga', L.uv ?? 16, false);
    const z = (d.terrain.floor_z ?? 0) - (L.surface ?? 0.5), at = (i) => [L.c[0] + L.r * Math.cos(i * Math.PI / 12), L.c[1] + L.r * Math.sin(i * Math.PI / 12), z];
    for (let i = 0; i < 24; i += 2) for (const n of [[0, 0, 1], [0, 0, -1]]) water.quad([L.c[0], L.c[1], z], at(i), at(i + 1), at(i + 2), n);
    return water;
  });
}

export function generateDesign(d0) {
  // the map's underside floor must lie below every tunnel floor (22 Nov: a lower tunnel level at -8 met the -5 floor)
  const d = { ...d0, floor: { ...d0.floor } };
  const lows = (d.tunnels || []).flatMap((t, i) => { try { const p = t.network || t.from ? tunnelNetwork(d0, t, i + 1) : tunnelPlan(d0, t, i + 1); return (p.plans || [p]).flatMap((q) => q.info.levels); } catch { return []; } });
  if (lows.length && Math.min(...lows) - 3 < d.floor.z) d.floor.z = Math.floor(Math.min(...lows) - 3);
  const meshes = [];
  // freeform map (22 Nov): one melted, blended heightfield replaces floor, walls, plateaus and the Tiberium disc
  if (d.terrain) { meshes.push(...(d.terrain.layer_card ? layerCardMeshes(d) : d.terrain.entrance_trial ? entranceTrialMeshes(d) : terrainMeshes(d)), ...levelMeshes(d)); for (const x of (d.structures || []).map((s, i) => structurePlan(d, s, i + 1))) meshes.push(...x.meshes); meshes.push(...lakeWater(d)); return finish(d, meshes, [], [], []); }
  if (d.tiberium) meshes.push(tibPatch(d));
  const ex = d.extent, zf = d.floor.z;
  const floor = new Mesh('PW_FLOOR', d.floor.texture, d.floor.uv);
  floor.quad([-ex.x, -ex.y, zf], [ex.x, -ex.y, zf], [ex.x, ex.y, zf], [-ex.x, ex.y, zf], [0, 0, 1]); meshes.push(floor);
  if (d.water) {
  const water = new Mesh('PW_WATER', d.water.texture, d.water.uv, false);
  water.quad([-d.water.half_x, -ex.y, d.water.z], [d.water.half_x, -ex.y, d.water.z], [d.water.half_x, ex.y, d.water.z], [-d.water.half_x, ex.y, d.water.z], [0, 0, 1]);
  // two-sided: a player walking on the floor under the surface looks up at the water, so give it a downward-facing copy too
  water.quad([-d.water.half_x, -ex.y, d.water.z], [d.water.half_x, -ex.y, d.water.z], [d.water.half_x, ex.y, d.water.z], [-d.water.half_x, ex.y, d.water.z], [0, 0, -1]);
  meshes.push(water);
  }
  const walls = new Mesh('PW_WALLS', d.base.skirt_texture, d.base.uv), wz = d.wall_top_z;
  walls.quad([-ex.x, -ex.y, zf], [ex.x, -ex.y, zf], [ex.x, -ex.y, wz], [-ex.x, -ex.y, wz], [0, 1, 0]);
  walls.quad([-ex.x, ex.y, zf], [ex.x, ex.y, zf], [ex.x, ex.y, wz], [-ex.x, ex.y, wz], [0, -1, 0]);
  walls.quad([-ex.x, -ex.y, zf], [-ex.x, ex.y, zf], [-ex.x, ex.y, wz], [-ex.x, -ex.y, wz], [1, 0, 0]);
  walls.quad([ex.x, -ex.y, zf], [ex.x, ex.y, zf], [ex.x, ex.y, wz], [ex.x, -ex.y, wz], [-1, 0, 0]);
  meshes.push(walls);
  const tun = (d.tunnels || []).map((t, i) => (t.network || t.from ? tunnelNetwork(d, t, i + 1) : tunnelPlan(d, t, i + 1))); const holes = tun.flatMap((t) => t.holes);
  for (const t of tun) meshes.push(...t.meshes);
  const str = (d.structures || []).map((x, i) => structurePlan(d, x, i + 1)); for (const x of str) meshes.push(...x.meshes);
  const hil = (d.hills || []).map((x, i) => hillPlan(d, x, i + 1)); for (const x of hil) meshes.push(...x.meshes);
  meshes.push(...plateau(d, d.base.shapes, 'PW_GDI', holes)); if (d.base.ramp) meshes.push(ramp(d, -1, 'PW_GDI'));
  if (d.base.mirror) { meshes.push(...plateau(d, d.base.shapes.map(mirrorShape), 'PW_NOD', holes)); if (d.base.ramp) meshes.push(ramp(d, 1, 'PW_NOD')); }
  if (d.bridge) meshes.push(...bridge(d)); if (d.cave) meshes.push(...cave(d));
  return finish(d, meshes, tun, str, hil);
}
function finish(d, meshes, tun, str, hil) {
  const tpl = loadTemplates(TPL_SRC), hier = (d.name || 'PW').toUpperCase().slice(0, 13) + '_H';
  const parts = [hierarchyChunk(hier, null)];
  let tris = 0, verts = 0;
  for (const m of meshes.flatMap(splitLayers)) {
    parts.push(meshChunk({ sort: m.sort, over: m.over, name: m.name, container: hier, verts: m.verts, tris: m.tris, uvs: m.uvs, texture: m.texture, surface: m.texture ? surfaceOf(m.texture) : 0, surfaces: m.surfaces, passes: m.passes, cut: m.cut, light: m.light }, { ...tpl, flatMaterials: true, meshAttributes: m.cut ? 0x2000 : m.solid === false ? 0 : (d.mesh_attr ? Number(d.mesh_attr) : SOLID) }));   /* 25 Nov experiment R2: stock terrain meshes carry 0x0e0000b0, ours 0xb0; design field mesh_attr (e.g. "0x0e0000b0") overrides */
    tris += m.tris.length; verts += m.verts.length;
  }
  return { data: Buffer.concat(parts), stats: { meshes: meshes.length, tris, verts, names: meshes.map((m) => `${m.name}(${m.tris.length})`), tunnels: tun.flatMap((t) => (t.plans ? t.plans.map((p) => p.info) : [t.info])), structures: str.map((x) => x.info), hills: hil.map((x) => x.info), ladders: str.flatMap((x) => x.objects) } };
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('design-gen.mjs')) {
  const [spec, out] = process.argv.slice(2);
  const { data, stats } = generateDesign(JSON.parse(readFileSync(spec, 'utf8')));
  writeFileSync(out, data);
  console.log(`${out}: ${stats.meshes} meshes, ${stats.tris} triangles, ${stats.verts} vertices, ${data.length} bytes\n${stats.names.join(' ')}`);
}
