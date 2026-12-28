import { KIT_ROOT } from './kit-root.mjs';
// tunnel-free.mjs - tunnels for freeform (heightfield) maps, built so they CANNOT leave gaps (22 Nov).
// A heightfield cannot overhang, so a tunnel is: an open ramp trench at each end + a closed tube underground (the ground above stays whole).
//   - each mouth sits on a FLAT pad (added to the terrain's flat list at floor_z), so every cap below meets the ground at the exact same height
//   - the heightfield is cut ONLY along the ramps (and 6 m past each portal), down to the ramp profile - 0.3 m, within w/2 + 6 m of the path
//   - the tube: floor, two walls, roof (from the portal on); a portal wall above each tube opening up to the ground; LIDS at ground level
//     over the cut cells beside the ramps and over the pit past each portal. Walls use mitred offsets at path corners (no gaps at bends).
//   - infantry tunnels (blockers: true): pillars at the ramp bottoms leave ~1 m gaps: infantry pass, vehicles cannot.
// d.terrain.tunnels: [{ name, path:[[x,y]...], w, h, depth, ramp, style: 'metal'|'concrete', blockers, mirror }]  (mirror defaults to the map's)
// Style 'metal' = Under's bunker interior (floor stp_tarmak, walls con_01, roof gdi_base); 'concrete' = road floor cc_road3, walls/roof con_01.
// 25 Nov (the owner: the red/black hazard walls and gold pipes were too much): generic grey metal, picked from measured contrast numbers and the chat bridge
// (research\texture-calm): walls cht_steel_1 (contrast 7), roof cht_cplateflr, floor lv8_flr3 (metal) / cc_road3 (concrete). Old look: wall con_01, roof gdi_base, floor stp_tarmak.
import { readFileSync } from "node:fs";
export const RAMP_DECK_THICKNESS = 0.08;

export function caveGallery(tunnel) {
  if (!tunnel.cave_gallery) return null;
  const center = tunnel.cave_gallery.station ?? tunnel.L / 2;
  const first = center - 17, last = center + 17;
  const segment = tunnel.seg.find(({ s0, l }) => first > s0 && last < s0 + l);
  if (!Number.isFinite(center) || !segment || first < tunnel.R + 2 ||
      last > tunnel.L - tunnel.R - 2 || tunnel.W < 10 || tunnel.H < 6) {
    throw new Error(`Tunnel ${tunnel.name}: a cave gallery needs a straight 34 m span at least 10 m wide and 6 m high, clear of both entrance ramps`);
  }
  const [x, y] = tunnel.at(center).p;
  const floor = tunnel.D + 0.02;
  return { center, first, last, floor, upper: floor + 2.8, soundOrigin: [x, y, floor + 1.1] };
}
const STYLES = { metal: { floor: 'lv8_flr3.tga', wall: 'cht_steel_1.tga', roof: 'cht_cplateflr.tga' }, concrete: { floor: 'cc_road3.tga', wall: 'cht_steel_1.tga', roof: 'cht_cplateflr.tga' } };
// 25 Nov: extra styles (stone, cave rock, sewer ...) come from tools/game-data/catalog/tunnel-styles.json, written by the tunnel study (ollama-package/work/study-tunnels-via-ai.ps1); entries with floor/wall/roof texture names are added, built-in styles stay
try { const cj = JSON.parse(readFileSync((KIT_ROOT + "/tools/game-data/catalog/tunnel-styles.json"), "utf8").replace(/^Ã¯Â»Â¿/, "")); for (const [k, v] of Object.entries(cj.styles || {})) if (v && v.floor && v.wall && v.roof) STYLES[k.toLowerCase()] = { floor: v.floor, wall: v.wall, roof: v.roof }; } catch {}
export function tunnelList(d) {
  const t = d.terrain; if (!t || !t.tunnels) return [];
  const out = []; for (const tu of t.tunnels) { out.push(tu); if (tu.mirror ?? t.mirror) out.push({ ...tu, name: (tu.name || 'T') + '_M', path: tu.path.map(([x, y]) => [-x, y]) }); }
  return out.map((tu, i) => geom(d, tu, i));
}
function geom(d, tu, i) {
  const P = tu.path, seg = []; let L = 0;
  for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, s0: L, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }); L += l; }
  // Extra excavation below the corridor floor. Keep the authored floor itself fixed.
  // 1 Dec 2026: vehicle tunnels default to 0.6 m (0.3 m left 14 floor-volume pairs, worst 0.044 m, on every vehicle-tunnel map); an explicit value in the design still wins.
  const cutFloorMargin = tu.cut_floor_margin ?? (tu.size_class === 'vehicle' ? 0.6 : 0.3);
  if (!Number.isFinite(cutFloorMargin) || cutFloorMargin < 0.3 || cutFloorMargin > 1) {
    throw new Error("cut_floor_margin must be between 0.3 and 1 m");
  }
  const fz = d.terrain.floor_z ?? 0, D = tu.depth ?? -8.5, H = tu.h ?? 4, W = tu.w ?? 5, R = tu.ramp_deg ? Math.abs(D - fz) / Math.tan((tu.ramp_deg * Math.PI) / 180) : (tu.ramp ?? Math.abs(D - fz) / Math.tan((15 * Math.PI) / 180));   // 25 Nov: ramp_deg (steeper ramp = shorter open trench; the owner)
  // End the lid on the mitred cross-section if its nominal end would fold
  // the wide strip back across a nearby corner.
  const lidEnds = [R + 12, L - R - 12].map(end => {
    if (tu.safe_mitres === false) return end;
    let station = end;
    for (let i = 1; i < seg.length; i++) {
      const { u, s0 } = seg[i];
      const prev = seg[i - 1].u;
      const cosine = Math.max(-1, Math.min(1, u[0] * prev[0] + u[1] * prev[1]));
      const offset = (W / 2 + (tu.lid_margin ?? 11)) * Math.tan(Math.acos(cosine) / 2);
      if (s0 > R && s0 < L - R && Math.abs(s0 - end) <= offset + 1e-3 &&
          (station === end || Math.abs(s0 - end) < Math.abs(station - end))) station = s0;
    }
    return station;
  });
  const prof = (s) => (s < R ? fz + (D - fz) * (s / R) : s > L - R ? fz + (D - fz) * ((L - s) / R) : D);
  const at = (s) => { const g = seg.find((q) => s <= q.s0 + q.l + 1e-6) || seg[seg.length - 1], t = Math.max(0, Math.min(g.l, s - g.s0)); return { p: [g.a[0] + g.u[0] * t, g.a[1] + g.u[1] * t], u: g.u }; };
  // projection of a point onto the path: distance, arc length, and whether it falls inside a segment (not on an end cap)
  const proj = (x, y) => { let best = { dist: 1e9 }; for (const g of seg) { let t = (x - g.a[0]) * g.u[0] + (y - g.a[1]) * g.u[1]; const inside = t >= 0 && t <= g.l; t = Math.max(0, Math.min(g.l, t)); const dx = x - g.a[0] - g.u[0] * t, dy = y - g.a[1] - g.u[1] * t, dist = Math.hypot(dx, dy); if (dist < best.dist) best = { dist, s: g.s0 + t, inside: inside || (t > 0 && t < g.l) || (g.s0 > 0 && t === 0) || (g.s0 + g.l < L - 1e-6 && t === g.l) }; } return best; };
  // pads around each mouth: bounding box of the ramp + 12 m, widened by w/2 + 14
  const pad = (s0, s1) => { const pts = []; for (let s = s0; s <= s1; s += 2) pts.push(at(s).p); const m = W / 2 + 14; return { min: [Math.min(...pts.map((p) => p[0])) - m, Math.min(...pts.map((p) => p[1])) - m], max: [Math.max(...pts.map((p) => p[0])) + m, Math.max(...pts.map((p) => p[1])) + m], z: fz, key: 'tunnel ' + (tu.name || i) }; };
  return { ...tu, i, seg, L, fz, D, H, W, R, lidEnds, cutFloorMargin, prof, at, proj, style: STYLES[tu.style || 'metal'] || STYLES.metal, pads: [pad(0, Math.min(L, lidEnds[0])), pad(Math.max(0, lidEnds[1]), L)] };
}
// heightfield cut: only along the ramps and 6 m past each portal
export function carve(G, x, y, z) {
  for (const g of G) { const q = g.proj(x, y); if (!q.inside || q.dist > g.W / 2 + 6) continue; if (q.s > g.R + 6 && q.s < g.L - g.R - 6) continue; z = Math.min(z, g.prof(q.s) - g.cutFloorMargin); }
  // 2 Dec: approach strip. Outside each mouth, the ground is pulled down to the mouth level (fz) for 20 m, feathering to nothing over the next 5 m,
  // inside the tunnel's width + 6 m. Without this a 0.2 m terrain lip sat 19.5 m out and blocked the infantry tunnels (find-walk-blocks.mjs).
  const APPROACH = 20, FEATHER = 5;
  for (const g of G) {
    const s0 = g.seg[0], sN = g.seg[g.seg.length - 1];
    const LWa = g.W / 2 + (g.lid_margin ?? 11) + 4, FL = 8;
    for (const [point, u, direction] of [[s0.a, s0.u, -1], [sN.b, sN.u, 1]]) {
      const dx = x - point[0], dy = y - point[1];
      const lat = Math.abs(dx * u[1] - dy * u[0]);
      const beyond = direction * (dx * u[0] + dy * u[1]);
      if (lat > LWa + FL || beyond <= 0 || beyond > APPROACH + FEATHER) continue;
      // full pull inside the tunnel width + 2 m, fading to nothing at width + 6 m, so the strip has no hard side edge (no step or pit beside it)
      const wl = lat <= LWa ? 1 : Math.min(1, Math.max(0, (LWa + FL - lat) / FL));
      const w = Math.min(1, Math.max(0, (APPROACH + FEATHER - beyond) / FEATHER)) * wl;
      const tgt = g.fz + 0.03 - 0.12 * Math.min(1, Math.max(0, (10 - beyond) / 4));   /* under the 6 m apron: 12 cm below it (2 Dec s25: 8 cm left 3 cm after grid interpolation at the INF far mouth = flicker) */
      z = tgt + (z - tgt) * (1 - w);   // 2 Dec s9: to lid height, up OR down (the owner: "this needs to be flat going into it")
    }
  }
  // 2 Dec (the owner: "I need these to be flush and no gaps"; snow_owner photos): flush band around the ground-level lids. The lids beside each ramp run out to
  // hw + 11 m and the pit lids past each portal sit at top = fz + 0.03, but beyond the 6 m cut the ground kept its natural bumps, so where a lid ends the
  // ground was up to 0.87 m above or below it (find-texture-seams: PW_T03_06 / PW_TUN0_LID). Here the ground is SET (raised or lowered) to fz under the lids
  // and to exactly the lid height for one 4 m grid cell past their edges, then feathers back to the natural ground over 8 m. The grid triangles that cross a
  // lid edge then join fz (under the lid) to the lid height (outside): at most a 3 cm step, instead of a gap or a wall of ground.
  const CELL = 4, FB = 8, c01 = (v) => Math.min(1, Math.max(0, v));
  for (const g of G) {
    const hw = g.W / 2, LW = hw + (g.lid_margin ?? 11) /* 2 Dec s37: lid_margin puts the lid edge ON a terrain grid row (the owner photo: straight line along the lid) */, cutEdge = hw + 6, top = g.fz + 0.03;
    let s, lat; const q = g.proj(x, y);
    if (q.inside) { s = q.s; lat = q.dist; }
    else {
      const s0 = g.seg[0], sN = g.seg[g.seg.length - 1];
      const bS = -((x - s0.a[0]) * s0.u[0] + (y - s0.a[1]) * s0.u[1]), bE = (x - sN.b[0]) * sN.u[0] + (y - sN.b[1]) * sN.u[1];
      if (bS > 0) { s = -bS; lat = Math.abs((x - s0.a[0]) * s0.u[1] - (y - s0.a[1]) * s0.u[0]); }
      else if (bE > 0) { s = g.L + bE; lat = Math.abs((x - sN.b[0]) * sN.u[1] - (y - sN.b[1]) * sN.u[0]); }
      else continue;
    }
    const e = Math.min(s, g.L - s);   // metres from the nearer mouth along the path (negative in front of it)
    const lidLength = s <= g.L / 2 ? g.lidEnds[0] : g.L - g.lidEnds[1];
    // 2 Dec (the owner photo: "it sticks out ... not just a square"): the fade was ws * wl, a rectangle with square corners and straight ramps. Now it fades on the
    // DISTANCE from the full-pull rectangle (rounded corners) with a smoothstep, over FB + 4 m, so the flat area melts into the snow instead of reading as a slab.
    const FBr = FB + 4, overS = Math.max(0, e - lidLength, -CELL - e), overL = Math.max(0, lat - (LW + CELL)), dOut = Math.hypot(overS, overL);
    const tq = c01(1 - dOut / FBr), ws = tq * tq * (3 - 2 * tq), wl = 1;
    if (ws <= 0) continue;
    if (lat <= cutEdge && e >= 0 && e <= g.R + 6) continue;   // the ramp cut itself: carve() above owns it
    if (lat <= LW + CELL && e < 0) continue;                      // in front of the mouth: the approach strip above owns it
    const underLid = lat < LW && e >= 0 && e <= lidLength;
    // under the lid the ground sits 0.4 m BELOW it (was fz, 3 cm under: the two surfaces fought and tore in game, the owner's 2 Dec photos); the lid skirts hide the drop at the edges
    const target = underLid ? top - (g.under_lid_drop ?? 0.08) /* 2 Dec s37: with the lid edge on a grid row the ground must fall away fast under it, or the first strip lies within 3 cm of the lid (flicker) */ : top, w = ws * wl;
    z = z + (target - z) * w;
  }
  return z;
}

// Three-sided enclosure around the open trench. The only gap is the drive-in
// end, and the return sits on top of the covered ramp.
function addPortalBarrier(mesh, runs, g, off, side, quad, halfWidth, ground) {
  const height = g.barrier_height ?? 1.8, thickness = 0.85, top = ground + height, footZ = ground - 0.6;
  // 2 Dec knobs for the edge loop (edge-loop.mjs): barrier_inset = inner face moved OUT from the ramp wall plane (m), barrier_sink = inner face bottom below ground (m)
  const inset = g.barrier_inset ?? 0, sinkIn = g.barrier_sink ?? 0;   // 2 Dec: walls go 0.6 m into the ground so no crack shows at their foot
  const roofUV = ([x, y]) => [x / 3, y / 3];
  const wallUV = ([, , z], i) => [i === 1 || i === 2 ? thickness / 3 : 0, (z - ground) / 3];
  for (const stations of runs) {
    const fromEntrance = stations[0] < 1e-3;
    const entry = fromEntrance ? stations[0] : stations.at(-1);
    const coveredEdge = fromEntrance ? stations.at(-1) : stations[0];
    const direction = fromEntrance ? 1 : -1;
    for (const sign of [-1, 1]) {
      const inner = sign * (halfWidth + inset), outer = sign * (halfWidth + inset + thickness);
      for (let i = 1; i < stations.length; i++) {
        const start = stations[i - 1], end = stations[i];
        const normal = side((start + end) / 2);
        const uv = ([, , z], j) => [(j === 1 || j === 2 ? end : start) / 3, (z - ground) / 3];
        quad(mesh, [off(start, inner, ground - sinkIn), off(end, inner, ground - sinkIn), off(end, inner, top), off(start, inner, top)]   /* 2 Dec s10: inner face stops AT ground: below it lies in the ramp wall plane (overlap = flicker, the owner photos) */, [-normal[0] * sign, -normal[1] * sign, 0], uv);
        quad(mesh, [off(start, outer, footZ), off(end, outer, footZ), off(end, outer, top), off(start, outer, top)], [normal[0] * sign, normal[1] * sign, 0], uv);
        quad(mesh, [off(start, inner, top), off(end, inner, top), off(end, outer, top), off(start, outer, top)], [0, 0, 1], roofUV);
      }
      const forward = g.at(entry).u;
      quad(mesh, [off(entry, inner, ground - sinkIn), off(entry, outer, footZ), off(entry, outer, top), off(entry, inner, top)], [-forward[0] * direction, -forward[1] * direction, 0], wallUV);
    }
    const end = coveredEdge + direction * thickness;
    const forward = g.at((coveredEdge + end) / 2).u;
    const normal = side((coveredEdge + end) / 2);
    const inner = halfWidth + inset, outer = inner + thickness;
    const acrossUV = (left, right) => ([, , z], i) => [(i === 1 || i === 2 ? right : left) / 3, (z - ground) / 3];
    // Share the inner rail edge at the return, including its inset and bottom elevation.
    quad(mesh, [off(coveredEdge, -inner, ground - sinkIn), off(coveredEdge, inner, ground - sinkIn), off(coveredEdge, inner, top), off(coveredEdge, -inner, top)], [-forward[0] * direction, -forward[1] * direction, 0], acrossUV(-inner, inner));
    for (const [left, right] of [[-outer, -inner], [-inner, inner], [inner, outer]]) {
      quad(mesh, [off(end, left, footZ), off(end, right, footZ), off(end, right, top), off(end, left, top)], [forward[0] * direction, forward[1] * direction, 0], acrossUV(left, right));
      quad(mesh, [off(coveredEdge, left, top), off(end, left, top), off(end, right, top), off(coveredEdge, right, top)], [0, 0, 1], roofUV);
    }
    for (const sign of [-1, 1]) {
      quad(mesh, [off(coveredEdge, sign * outer, footZ), off(end, sign * outer, footZ), off(end, sign * outer, top), off(coveredEdge, sign * outer, top)], [normal[0] * sign, normal[1] * sign, 0], wallUV);
    }
  }
}
export function tunnelRecesses(g) {
  const ledges = [];
  if (g.ledges ?? g.W >= 8) {
    const length = g.ledge_len ?? 14, ramp = g.ledge_ramp ?? 9, dp = g.ledge_dep ?? 3, lh = g.ledge_h ?? 2.6;
    for (const e of [0, 1]) {
      const sA = e ? g.L - g.R - 6 - length : g.R + 6, sB = sA + length;
      const r0 = e ? sA - ramp : sB, r1 = e ? sA : sB + ramp;
      const lo = Math.min(sA, r0), hi = Math.max(sB, r1);
      if (g.seg.some(q => lo >= q.s0 + 2 && hi <= q.s0 + q.l - 2)) ledges.push({ sA, sB, r0, r1, lo, hi, sgn: e ? -1 : 1, dp, lh, up: e ? -1 : 1 });
    }
  }
  const inLedge = (s, pad) => ledges.some(q => s > q.lo - pad && s < q.hi + pad);
  const alcoves = [], veh = g.W >= 8;
  if (g.alcoves !== false && (!veh || g.alcoves_vehicle)) {
    const half = (g.alcove_w ?? (veh ? 5 : 3)) / 2, dep = g.alcove_depth ?? (veh ? 3 : 2);
    const h = Math.min(g.alcove_h ?? (g.H - 0.4), g.H - 0.4), every = g.alcove_every ?? (veh ? 28 : 20), coverEvery = g.cover_every ?? 16;
    let sgn = 1;
    for (let s = g.R + 14; s < g.L - g.R - 10; s += every) {
      const seg = g.seg.find(q => s >= q.s0 && s <= q.s0 + q.l);
      if (!seg || s - half < seg.s0 + 5 || s + half > seg.s0 + seg.l - 5) continue;
      const rel = (s - (g.R + 8)) % coverEvery;
      if ((g.cover !== false && Math.min(rel, coverEvery - rel) < 3) || inLedge(s, half + 3)) continue;
      sgn = -sgn;
      alcoves.push({ s, sA: s - half, sB: s + half, sgn, dep, h });
    }
  }
  return { alcoves, ledges, inLedge };
}

// meshes: { name, verts, tris, uvs, passes:[{texture, uvs}], light, surfaces, solid }
// blend (25 Nov, the owner: the pit lids look poor): { layers: [{ tex, fn(x, y) -> alpha 0..1 }] } = the terrain's own patch textures, so the lids (flat ground-level slabs over the pits)
// get the same blended look and the same texture alignment (uv = x/10, y/10) as the ground around them instead of one plain texture with hard straight edges
export function tunnelMeshes(d, G, groundTex, blend) {
  const out = [];
  for (const g of G) {
    const mk = (part, tex) => ({ name: `PW_TUN${g.i}_${part}`, verts: [], tris: [], uvs: [], light: [], tex });
    const parts = { floor: mk('FLR', g.style.floor), wall: mk('WAL', g.style.wall), roof: mk('ROF', g.style.roof), lid: mk('LID', groundTex), pil: mk('PIL', g.style.wall), rail: mk('RAIL', g.style.wall), cov: mk('COV', g.style.wall), frame: mk('FRM', g.frame_tex || 'pwr_mtl_beam01.tga'), lamp: mk('LMP', g.lamp_tex || 'dsp_light.tga') };   /* 26 Nov: design fields frame_tex, lamp_tex and wall_uv let the experiment runner try variants without code edits */
    const gallery = caveGallery(g);
    if (gallery) {
      parts.bridge = mk('BDG', 'cht_cplateflr.tga');
      parts.crystal = mk('CRY', 'l03_tibcrys.tga');
    }
    parts.soffit = mk('SOF', g.style.roof);
    if (g.portal_barrier) parts.rail.tex = g.portal_barrier_tex ?? 'l05_stone06.tga';
    const WU = g.wall_uv ?? 4;
    const lit = { floor: 0.5, wall: 0.5, roof: 0.42, soffit: 0.42, lid: g.lid_light ?? 0.93, pil: 0.55, rail: 0.8, cov: 0.5, frame: 0.7, lamp: 1.0, bridge: 0.66, crystal: 1.0 };
    // quad p0..p3 with uv function, oriented to face wantN
    // 25 Nov: each TRIANGLE is turned to face wantN on its own. A quad at a path corner can fold over itself on the inner side (the mitre is longer than the 2 m
    // sample step), so one triangle came out back-facing and was culled: the mirrored infantry tunnel had no floor/roof at its corners (found by find-tunnel-leaks.mjs front).
    const quad = (m, P, wantN, uvf) => { const b = m.verts.length;
      for (const [i, p] of P.entries()) { m.verts.push(p); m.uvs.push(uvf(p, i)); m.light.push(lit[Object.keys(parts).find((k) => parts[k] === m)]); }
      for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { const e1 = P[j].map((v, q) => v - P[i][q]), e2 = P[k].map((v, q) => v - P[i][q]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        m.tris.push(n[0] * wantN[0] + n[1] * wantN[1] + n[2] * wantN[2] < 0 ? [b + i, b + k, b + j] : [b + i, b + j, b + k]); } };
    // samples every 2 m + every corner + ramp/portal breaks; side vector mitred at corners
    // 25 Nov (infantry tunnel, the owner: crouch/hide spots): ALCOVES (2 Dec: bigger so a squad can hide and push: infantry 3 m wide x 2 m deep x 1.8 m high every 20 m; alcoves_vehicle:true adds 5 x 3 x 3.5 m niches to vehicle tunnels every 28 m; alcove_w / alcove_depth / alcove_h / alcove_every override) cut into the wall of the COVERED tube every alcove_every m on alternating sides,
    // on straight stretches only (>= 5 m from path corners, >= 10 m from the portals, >= 3 m from a crouch cover block). g.alcoves === false turns them off. Vehicle tunnels have none.
    // 2 Dec s35 (the owner, in the vehicle tunnel: "some form of defence ... a ramp at the side built up that you can hold down on"): DEFENCE LEDGES. Vehicle tunnels get one raised
    // firing ledge near each end of the covered tube, on opposite walls: ledge_len 14 m long, ledge_dep 3 m deep, ledge_h 2.6 m high, a 1 m parapet with 0.4 m wall on its front edge,
    // and a ramp ledge_ramp 9 m long (about 16 deg) up from the tunnel side, so infantry can hold the tunnel from above. Tanks keep W - 3 m (9 m) to pass. g.ledges === false turns them off.
    const { alcoves: alc, ledges: ldg, inLedge } = tunnelRecesses(g);
    const [lidStartEnd, lidFinishStart] = g.lidEnds;
    const fixed = new Set([0, g.L, g.R, g.L - g.R, ...g.lidEnds, g.R - 1, g.L - g.R + 1]);
    for (const segment of g.seg) fixed.add(segment.s0);
    for (const a of alc) { fixed.add(a.sA); fixed.add(a.sB); }
    const bends = g.safe_mitres !== false ? g.seg.slice(1).map((next, i) => {
      const prev = g.seg[i];
      const cosine = Math.max(-1, Math.min(1, prev.u[0] * next.u[0] + prev.u[1] * next.u[1]));
      const atMouth = next.s0 <= lidStartEnd || next.s0 >= lidFinishStart;
      const halfWidth = g.W / 2 + (atMouth ? g.lid_margin ?? 11 : 0);
      const shift = halfWidth * Math.tan(Math.acos(cosine) / 2);
      return { s: next.s0, shift };
    }).filter(bend => bend.shift > 1e-6) : [];
    const safeBends = [];
    for (const [index, bend] of bends.entries()) {
      const conflict = [...fixed].find(s => s >= 0 && s <= g.L && s !== bend.s && Math.abs(s - bend.s) <= bend.shift + 1e-3);
      const adjacent = [bends[index - 1], bends[index + 1]].some(other =>
        other && Math.abs(other.s - bend.s) <= other.shift + bend.shift + 1e-3);
      if (conflict === undefined && !adjacent) {
        safeBends.push(bend);
      } else if (g.safe_mitres) {
        throw new Error(`Tunnel ${g.name}: bend at ${bend.s.toFixed(2)} m needs ${bend.shift.toFixed(2)} m clear of fixed sections and adjacent mitres`);
      }
    }
    const stations = new Set(fixed);
    // A mitred corner offsets the inner edge along the segment. Ordinary
    // samples inside that offset fold the strip over itself.
    for (let s = 0; s < g.L; s += 2) {
      if (!safeBends.some(bend => Math.abs(s - bend.s) <= bend.shift + 1e-3)) stations.add(s);
    }
    const ss = [...stations].filter(s => s >= 0 && s <= g.L).sort((a, b) => a - b);
    const side = (s) => { const k = g.seg.findIndex((q) => Math.abs(q.s0 - s) < 1e-6); const n = (u) => [-u[1], u[0]];
      if (k > 0) { const n1 = n(g.seg[k - 1].u), n2 = n(g.seg[k].u), m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...m), c = (m[0] * n1[0] + m[1] * n1[1]) / ml; return [m[0] / ml / c, m[1] / ml / c]; }
      return n(g.at(Math.min(s + 1e-3, g.L)).u); };
    const off = (s, a, z) => { const p = g.at(s).p, n = side(s); return [p[0] + n[0] * a, p[1] + n[1] * a, z]; };
    const covered = (s) => s >= g.R && s <= g.L - g.R, top = g.fz + 0.03, hw = g.W / 2, LW = hw + (g.lid_margin ?? 11);
    const roofBottom = top - RAMP_DECK_THICKNESS, clearance = g.cover_clear ?? 3.4;
    const hasRampDeck = (a, b) => clearance > 0 && Number.isFinite(a) && Number.isFinite(b) &&
      !covered((a + b) / 2) && roofBottom - Math.max(g.prof(a), g.prof(b)) >= clearance;
    const barrierRuns = [];
    for (let k = 0; k + 1 < ss.length; k++) {
      const s0 = ss[k], s1 = ss[k + 1], sm = (s0 + s1) / 2; if (s1 - s0 < 1e-3) continue;
      const z0 = g.prof(s0), z1 = g.prof(s1), cov = covered(sm);
      quad(parts.floor, [off(s0, -hw, z0 + 0.02), off(s1, -hw, z1 + 0.02), off(s1, hw, z1 + 0.02), off(s0, hw, z0 + 0.02)], [0, 0, 1], (p) => [p[0] / 4, p[1] / 4]);
      for (const sgn of [1, -1]) { const t0 = cov ? g.D + g.H : top, t1 = cov ? g.D + g.H : top, n = side(sm);   // 25 Nov: ramp walls end at ground level (was top + 0.37, a free-standing strip), like stock NODWALL
        const inAlc = cov && alc.find((a) => a.sgn === sgn && sm > a.sA && sm < a.sB), wb0 = inAlc ? g.D + inAlc.h : z0 - 0.5, wb1 = inAlc ? g.D + inAlc.h : z1 - 0.5;   /* 2 Dec: 0.5 m below the floor, no crack at the foot */   // the wall stops 1.6 m above the floor where an alcove opens
        quad(parts.wall, [off(s0, sgn * hw, wb0), off(s1, sgn * hw, wb1), off(s1, sgn * hw, t1), off(s0, sgn * hw, t0)], [-n[0] * sgn, -n[1] * sgn, 0], (p) => [(p[0] + p[1]) / WU, p[2] / WU]);
        if (!cov) { quad(parts.lid, [off(s0, sgn * hw, top), off(s1, sgn * hw, top), off(s1, sgn * LW, top), off(s0, sgn * LW, top)], [0, 0, 1], (p) => [p[0] / 10, p[1] / 10]); } }
      if (cov) quad(parts.roof, [off(s0, -hw, g.D + g.H), off(s1, -hw, g.D + g.H), off(s1, hw, g.D + g.H), off(s0, hw, g.D + g.H)], [0, 0, -1], (p) => [p[0] / 4, p[1] / 4]);
      // 25 Nov (the owner: the open trench looks unfinished; stock maps cover their tunnel mouths): a DECK at ground level over the ramp wherever the ramp is deep enough for headroom
      // (design: tunnel.cover_clear metres, default 3.4, 0 = open trench). The ground cannot overhang, so the deck is a ground-level lid between the walls; the mouth then looks
      // like a portal under a bank instead of a ditch. The first ~11 m of a 26 m ramp stays open (the way in), the rest is roofed.
      const decked = hasRampDeck(s0, s1);
      if (decked) {
        quad(parts.lid, [off(s0, -hw, top), off(s1, -hw, top), off(s1, hw, top), off(s0, hw, top)], [0, 0, 1], ([x, y]) => [x / 10, y / 10]);
        // The terrain lid faces up. From inside the ramp it is back-face culled.
        quad(parts.soffit, [off(s0, -hw, roofBottom), off(s1, -hw, roofBottom), off(s1, hw, roofBottom), off(s0, hw, roofBottom)], [0, 0, -1], ([x, y]) => [x / 4, y / 4]);
        const nearStart = sm < g.R;
        const isLip = nearStart ? !hasRampDeck(ss[k - 1], s0) : !hasRampDeck(s1, ss[k + 2]);
        if (isLip) {
          const edge = nearStart ? s0 : s1, dir = nearStart ? -1 : 1, [x, y] = g.at(sm).u;
          quad(parts.soffit, [off(edge, -hw, roofBottom), off(edge, hw, roofBottom), off(edge, hw, top), off(edge, -hw, top)], [x * dir, y * dir, 0], ([, , z], i) => [i === 1 || i === 2 ? g.W / 4 : 0, z / 4]);
        }
      }
      // 25 Nov (the owner: a tank must not be able to drive over the edge and fall in): a steel kerb 0.5 m thick and 1.3 m high stands on the ground beside the OPEN part of each ramp (both sides,
      // never across the way in). Where the ramp is decked or the tube is covered no kerb is needed. Its outer face is a collision wall a vehicle cannot climb.
      if (g.portal_barrier && !cov && !decked) {
        const last = barrierRuns.at(-1);
        if (last?.at(-1) === s0) last.push(s1);
        else barrierRuns.push([s0, s1]);
      }
      if (!g.portal_barrier && !cov && !decked && g.rails !== false) for (const sgn of [1, -1]) { const a0 = sgn * hw, a1 = sgn * (hw + 0.5), zb = top - 0.4, zt = top + 1.3, n = side(sm);
        // Lid draping can lower the apron edge beneath the stock kerb foot.
        // Bury the outer mouth corners to the same depth as the stone barrier feet.
        const mouthFoot = top - 0.6;
        quad(parts.rail, [off(s0, a1, s0 === 0 ? mouthFoot : zb), off(s1, a1, s1 === g.L ? mouthFoot : zb), off(s1, a1, zt), off(s0, a1, zt)], [n[0] * sgn, n[1] * sgn, 0], (p) => [(p[0] + p[1]) / 3, p[2] / 3]);
        quad(parts.rail, [off(s0, a0, zb), off(s1, a0, zb), off(s1, a0, zt), off(s0, a0, zt)], [-n[0] * sgn, -n[1] * sgn, 0], (p) => [(p[0] + p[1]) / 3, p[2] / 3]);
        quad(parts.rail, [off(s0, a0, zt), off(s1, a0, zt), off(s1, a1, zt), off(s0, a1, zt)], [0, 0, 1], (p) => [(p[0] + p[1]) / 3, p[2] / 3]); }
      // pit lids just past each portal: full width at ground level
      if (cov && (sm < lidStartEnd || sm > lidFinishStart)) quad(parts.lid, [off(s0, -LW, top), off(s1, -LW, top), off(s1, LW, top), off(s0, LW, top)], [0, 0, 1], (p) => [p[0] / 10, p[1] / 10]);
    }
    // 2 Dec (the owner: "there's gaps ... I need these to be flush"): lid SKIRTS. The terrain is a 4 m grid, so a grid triangle always straddles a lid's open
    // edge, and under the lids the ground is cut 0.3-0.4 m below them (cut_floor_margin). Seen from outside, the lid edge floated over a slot.
    // A skirt hangs SKIRT m straight down from every open lid edge (the mouth front edges, the outer edges at +-LW, the far edge of each pit lid) so the
    // edge always meets the ground whatever the grid does. check-lid-edges.mjs measures the skirt bottoms.
    {
      const SKIRT = 1.2, APRON = 6, bot = top - SKIRT, uv = ([x, y, z]) => [(x + y) / 10, z / 10];
      const vq = (pa, pb, nrm) => quad(parts.lid, [[pa[0], pa[1], bot], [pb[0], pb[1], bot], [pb[0], pb[1], top], [pa[0], pa[1], top]], nrm, uv);
      for (const [sEdge, dir] of [[0, -1], [g.L, 1]]) { const u = g.at(sEdge === 0 ? 0 : g.L).u;   // mouth front edges, beside the trench only
        // s10: no skirt under the side lids at the mouth line any more: the apron covers it, and it lay in the barrier front-end plane (overlap)
        vq(off(sEdge, -hw, top), off(sEdge, hw, top), [u[0] * dir, u[1] * dir, 0]);   // 2 Dec: under the floor front edge too
        // 2 Dec s9 (the owner: "this needs to be flat going into it"): an APRON, a flat ground-level slab APRON m long in front of each mouth across the full lid
        // width. The 4 m ground triangles that cross the mouth line dip towards the cut under the ramp; the apron covers that dip, and its own front edge
        // sits on the flat approach strip (ground 8 cm under it), with skirts round it.
        const ex = (a, t) => { const p = off(sEdge, a, top); return [p[0] + u[0] * dir * t, p[1] + u[1] * dir * t, top]; };
        quad(parts.lid, [ex(-LW, 0), ex(LW, 0), ex(LW, APRON), ex(-LW, APRON)], [0, 0, 1], (p) => [p[0] / 10, p[1] / 10]);
        vq(ex(-LW, APRON), ex(LW, APRON), [u[0] * dir, u[1] * dir, 0]);
        for (const sgn of [1, -1]) { const n = side(sEdge); vq(ex(sgn * LW, 0), ex(sgn * LW, APRON), [n[0] * sgn, n[1] * sgn, 0]); } }
      for (const [sEdge, dir] of [[lidStartEnd, 1], [lidFinishStart, -1]]) { const u = g.at(sEdge).u;     // far edge of each pit lid, full width
        vq(off(sEdge, -LW, top), off(sEdge, LW, top), [u[0] * dir, u[1] * dir, 0]); }
      for (const [a, b] of [[0, lidStartEnd], [lidFinishStart, g.L]]) { const st = ss.filter((s) => s >= a - 1e-6 && s <= b + 1e-6);   // outer edges at +-LW
        for (let k = 0; k + 1 < st.length; k++) { const n = side((st[k] + st[k + 1]) / 2);
          for (const sgn of [1, -1]) vq(off(st[k], sgn * LW, top), off(st[k + 1], sgn * LW, top), [n[0] * sgn, n[1] * sgn, 0]); } }
    }
    if (g.portal_barrier) addPortalBarrier(parts.rail, barrierRuns, g, off, side, quad, hw, top);
    // alcove rooms: floor, ceiling (1.6 m), back wall and two side walls behind the opening (all facing into the room)
    for (const a of alc) { const dep = a.dep, aw = a.sgn * hw, ab = a.sgn * (hw + dep), zf = g.D + 0.02, zc = g.D + a.h, u = g.at(a.s).u, n = side(a.s);
      quad(parts.floor, [off(a.sA, aw, zf), off(a.sB, aw, zf), off(a.sB, ab, zf), off(a.sA, ab, zf)], [0, 0, 1], (p) => [p[0] / 4, p[1] / 4]);
      quad(parts.roof, [off(a.sA, aw, zc), off(a.sB, aw, zc), off(a.sB, ab, zc), off(a.sA, ab, zc)], [0, 0, -1], (p) => [p[0] / 4, p[1] / 4]);
      quad(parts.wall, [off(a.sA, ab, zf), off(a.sB, ab, zf), off(a.sB, ab, zc), off(a.sA, ab, zc)], [-n[0] * a.sgn, -n[1] * a.sgn, 0], (p) => [(p[0] + p[1]) / WU, p[2] / WU]);
      quad(parts.wall, [off(a.sA, aw, zf), off(a.sA, ab, zf), off(a.sA, ab, zc), off(a.sA, aw, zc)], [u[0], u[1], 0], (p) => [(p[0] + p[1]) / WU, p[2] / WU]);
      quad(parts.wall, [off(a.sB, aw, zf), off(a.sB, ab, zf), off(a.sB, ab, zc), off(a.sB, aw, zc)], [-u[0], -u[1], 0], (p) => [(p[0] + p[1]) / WU, p[2] / WU]); }
    // portal walls: from the tube roof up to the ground, across the whole cut width, facing out along the ramp
    for (const [s, dir] of [[g.R, -1], [g.L - g.R, 1]]) { const u = g.at(s).u; quad(parts.wall, [off(s, -LW, g.D + g.H), off(s, LW, g.D + g.H), off(s, LW, top), off(s, -LW, top)], [u[0] * dir, u[1] * dir, 0], (p) => [(p[0] + p[1]) / WU, p[2] / WU]); }
    // infantry blockers: two 0.5 m pillars at +-0.8 m across, at the bottom of each ramp
    // 25 Nov: the pillars stood 1 m BEFORE the roof starts, in the open ramp trench, so they held up nothing ("2 poles attached to nothing"); now 1.5 m inside the covered tube
    if (g.blockers) for (const s of [g.R + 1.5, g.L - g.R - 1.5]) { const z = g.prof(s); for (const a of [-1.15, 1.15]) { const c = [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]].map(([da, ds]) => off(s + ds, a + da, 0));
      for (let e = 0; e < 4; e++) { const A = c[e], B = c[(e + 1) % 4], mid = [(A[0] + B[0]) / 2 - (c[0][0] + c[2][0]) / 2, (A[1] + B[1]) / 2 - (c[0][1] + c[2][1]) / 2, 0]; quad(parts.pil, [[A[0], A[1], z - 0.5], [B[0], B[1], z - 0.5], [B[0], B[1], z + g.H], [A[0], A[1], z + g.H]], mid, (p) => [(p[0] + p[1]) / 2, p[2] / 2]); } } }
    // 25 Nov (the owner: places to crouch down and hide in the tunnels; ctrl or C crouches): low cover blocks 1.1 m high (crouch height) against the walls of the COVERED part, alternating sides, every
    // cover_every metres (default 16 m infantry, 30 m vehicle), at least 6 m from the portals and 5 m from path corners. Infantry: 0.8 m deep x 1.8 m long (the middle 1.4 m stays open);
    // vehicle: 2 m deep x 4 m long. g.cover === false turns them off.
    if (g.cover !== false) { const every = g.cover_every ?? (g.W >= 8 ? 30 : 16), dep = g.W >= 8 ? 2 : 0.8, half = g.W >= 8 ? 2 : 0.9, zb = g.D + 0.02, zt = g.D + (g.cover_h ?? 1.6); /* 2 Dec s32 (the owner photo: blocks do not go high enough to give cover): 1.1 -> 1.6 m, a crouched soldier is fully hidden, a standing one can shoot over */ let sgn = 1;
      for (let s = g.R + 8; s < g.L - g.R - 8; s += every) { const seg = g.seg.find((q) => s >= q.s0 && s <= q.s0 + q.l); if (!seg || s - half < seg.s0 + 5 || s + half > seg.s0 + seg.l - 5 || inLedge(s, half + 2)) { continue; } sgn = -sgn;
        const sA = s - half, sB = s + half;
        if (alc.some(a => a.sgn === sgn && sA < a.sB && a.sA < sB)) continue;
        const aW = sgn * hw, aF = sgn * (hw - dep), u = g.at(s).u, n = side(s);
        quad(parts.cov, [off(sA, aF, zt), off(sB, aF, zt), off(sB, aW, zt), off(sA, aW, zt)], [0, 0, 1], (p) => [p[0] / 2, p[1] / 2]);
        quad(parts.cov, [off(sA, aF, zb), off(sB, aF, zb), off(sB, aF, zt), off(sA, aF, zt)], [-n[0] * sgn, -n[1] * sgn, 0], (p) => [(p[0] + p[1]) / 2, p[2] / 2]);
        quad(parts.cov, [off(sA, aW, zb), off(sA, aF, zb), off(sA, aF, zt), off(sA, aW, zt)], [-u[0], -u[1], 0], (p) => [(p[0] + p[1]) / 2, p[2] / 2]);
        quad(parts.cov, [off(sB, aW, zb), off(sB, aF, zb), off(sB, aF, zt), off(sB, aW, zt)], [u[0], u[1], 0], (p) => [(p[0] + p[1]) / 2, p[2] / 2]); } }
    // defence ledges (see ldg above): block, parapet, ramp. All in the COV mesh (solid, stone).
    for (const q of ldg) { const zb = g.D + 0.02, zt = g.D + q.lh, zp = zt + 1, aW = q.sgn * hw, aF = q.sgn * (hw - q.dp), aP = q.sgn * (hw - q.dp + 0.4), n = side(q.sA), u = g.at(q.sA).u, wv = (p) => [(p[0] + p[1]) / 2, p[2] / 2], tv = (p) => [p[0] / 2, p[1] / 2], cs = [-n[0] * q.sgn, -n[1] * q.sgn, 0];
      quad(parts.cov, [off(q.sA, aP, zt), off(q.sB, aP, zt), off(q.sB, aW, zt), off(q.sA, aW, zt)], [0, 0, 1], tv);                       // walk top
      quad(parts.cov, [off(q.sA, aF, zb), off(q.sB, aF, zb), off(q.sB, aF, zp), off(q.sA, aF, zp)], cs, wv);                              // front face up to the parapet top
      quad(parts.cov, [off(q.sA, aF, zp), off(q.sB, aF, zp), off(q.sB, aP, zp), off(q.sA, aP, zp)], [0, 0, 1], tv);                       // parapet top
      quad(parts.cov, [off(q.sA, aP, zt), off(q.sB, aP, zt), off(q.sB, aP, zp), off(q.sA, aP, zp)], [n[0] * q.sgn, n[1] * q.sgn, 0], wv); // parapet back (the side you crouch behind)
      const cl = q.up > 0 ? q.sA : q.sB, op = q.up > 0 ? q.sB : q.sA, uo = q.up > 0 ? [-u[0], -u[1], 0] : [u[0], u[1], 0];
      quad(parts.cov, [off(cl, aW, zb), off(cl, aF, zb), off(cl, aF, zp), off(cl, aW, zt)], uo, wv);                                       // closed end (portal side)
      quad(parts.cov, [off(op, aF, zt), off(op, aP, zt), off(op, aP, zp), off(op, aF, zp)], [-uo[0], -uo[1], 0], wv);                     // parapet end at the ramp
      const rf = q.up > 0 ? q.r1 : q.r0;                                                                                                   // ramp foot (on the floor)
      quad(parts.cov, [off(op, aF, zt), off(rf, aF, zb), off(rf, aW, zb), off(op, aW, zt)], [0, 0, 1], tv);                               // ramp surface
      quad(parts.cov, [off(op, aF, zb), off(rf, aF, zb), off(op, aF, zt), off(op, aF, zt)], cs, wv); }                                      // ramp side (triangle)

    // 25 Nov (stock Under tunnel mouth: steel portal posts + beams, lamps; TUNNEL-BUILD-SPEC.md): a box in tunnel coordinates (s along the path, a across it, z up); faces point out of the box.
    const box = (m, s0, s1, a0, a1, z0, z1, tex) => { const sm = (s0 + s1) / 2, n = side(sm), u = g.at(sm).u, cq = (P, N) => quad(m, P, N, tex || ((p) => [(p[0] + p[1]) / 2, p[2] / 2]));
      cq([off(s0, a0, z1), off(s1, a0, z1), off(s1, a1, z1), off(s0, a1, z1)], [0, 0, 1]); if (z0 > g.D + 0.1) cq([off(s0, a0, z0), off(s1, a0, z0), off(s1, a1, z0), off(s0, a1, z0)], [0, 0, -1]);
      cq([off(s0, a1, z0), off(s1, a1, z0), off(s1, a1, z1), off(s0, a1, z1)], [n[0], n[1], 0]); cq([off(s0, a0, z0), off(s1, a0, z0), off(s1, a0, z1), off(s0, a0, z1)], [-n[0], -n[1], 0]);
      cq([off(s0, a0, z0), off(s0, a1, z0), off(s0, a1, z1), off(s0, a0, z1)], [-u[0], -u[1], 0]); cq([off(s1, a0, z0), off(s1, a1, z0), off(s1, a1, z1), off(s1, a0, z1)], [u[0], u[1], 0]); };
    if (gallery) {
      const { first, center, last, floor, upper } = gallery;
      const half = 1.7, thickness = 0.24, near = center - 7, far = center + 7;
      const deckUV = ([x, y]) => [x / 2, y / 2];
      const longUV = ([, , z], i) => [i === 1 || i === 2 ? 1 : 0, z / 2];
      const normal = side(center);
      for (const [start, end, z0, z1] of [[first, near, floor, upper], [near, far, upper, upper], [far, last, upper, floor]]) {
        quad(parts.bridge, [off(start, -half, z0), off(end, -half, z1), off(end, half, z1), off(start, half, z0)], [0, 0, 1], deckUV);
        quad(parts.bridge, [off(start, -half, z0 - thickness), off(end, -half, z1 - thickness), off(end, half, z1 - thickness), off(start, half, z0 - thickness)], [0, 0, -1], deckUV);
        for (const sign of [-1, 1]) {
          const edge = sign * half;
          quad(parts.bridge, [off(start, edge, z0 - thickness), off(end, edge, z1 - thickness), off(end, edge, z1), off(start, edge, z0)], [normal[0] * sign, normal[1] * sign, 0], longUV);
        }
      }
      for (const sign of [-1, 1]) box(parts.bridge, near, far, sign * half - 0.08, sign * half + 0.08, upper + 0.005, upper + 0.95);
      const direction = g.at(center).u;
      for (const [along, cross, width, height, tilt] of [[-3.4, -1, .27, .9, .22], [-2, -.1, .35, 1.3, -.21], [-.9, 1, .2, .62, .1], [1.5, -1, .29, 1.12, -.3], [2.3, .55, .32, 1.48, .24], [3.65, -.2, .24, .82, .15]]) {
        const s = center + along;
        const offsets = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const base = offsets.map(([a, b]) => off(s + a * width, cross + b * width, floor));
        const tip = offsets.map(([a, b]) => off(s + tilt + a * width * .16, cross + b * width * .16, floor + height));
        for (let j = 0; j < 4; j++) {
          const next = (j + 1) % 4;
          const [alongN, crossN] = [[0, -1], [1, 0], [0, 1], [-1, 0]][j];
          quad(parts.crystal, [base[j], base[next], tip[next], tip[j]], [direction[0] * alongN + normal[0] * crossN, direction[1] * alongN + normal[1] * crossN, 0], ([, , z], i) => [i === 1 || i === 2 ? 1 : 0, (z - floor) / height]);
        }
        quad(parts.crystal, tip, [0, 0, 1], (_point, i) => offsets[i].map(n => (n + 1) / 2));
      }
    }
    // Portal frames have a lintel and, on wide tunnels, posts on both sides.
    // 2 Dec (the owner: "can't use the tunnels", photo of the beam across the infantry portal): no lintel on infantry tubes; in a 3 m tube it leaves ~2.3 m over the ramp
    if (g.frame !== false && g.W >= 8) for (const [s, dir] of [[g.R, -1], [g.L - g.R, 1]]) { const sa = dir < 0 ? s - 0.4 : s, sb = dir < 0 ? s : s + 0.4;
      box(parts.frame, sa, sb, -hw, hw, g.D + g.H - 0.5, g.D + g.H + 0.05);
      if (g.W >= 8) for (const sg of [-1, 1]) box(parts.frame, sa, sb, sg < 0 ? -hw : hw - 0.7, sg < 0 ? -hw + 0.7 : hw, g.D + 0.02, g.D + g.H - 0.5); }
    // lamps: vehicle tunnel only (the infantry tube is 3 m high), one every lamp_every m (default 12) high on alternating walls, bright and non-solid, none within 6 m of a mouth. g.lamps === false turns them off.
    if (g.lamps !== false && g.W >= 8) { const ev = g.lamp_every ?? 12; let sg = 1; for (let s = g.R + 6, li = 0; s < g.L - g.R - 6; s += ev + ((li++ % 3) - 1) * 2) { sg = -sg;   /* 26 Nov (ChatGPT review): equal spacing looks artificial, so the gap varies -2/0/+2 m */ const seg = g.seg.find((q) => s >= q.s0 && s <= q.s0 + q.l); if (!seg || s - 0.3 < seg.s0 + 3 || s + 0.3 > seg.s0 + seg.l - 3) continue; box(parts.lamp, s - 0.3, s + 0.3, sg < 0 ? -hw : hw - 0.25, sg < 0 ? -hw + 0.25 : hw, g.D + g.H - 1.8, g.D + g.H - 1.1); } }
    for (const [k, m] of Object.entries(parts)) {
      if (!m.tris.length) continue;
      const lid = k === 'lid';
      let { verts, tris, uvs } = m;
      let light = m.light.map((l) => [l, l * (lid ? 0.96 : 1), l * (lid ? 0.9 : 1)]);
      if (lid && blend?.splitLid && g.lid_light == null) {
        verts = []; tris = []; uvs = []; light = [];
        for (const tr of m.tris) {
          const points = tr.map((i) => m.verts[i]);
          // 2 Dec: the skirts are vertical, so the 2D cut to the terrain grid would drop them (zero area seen from above). Keep them whole.
          if (Math.abs((points[1][0] - points[0][0]) * (points[2][1] - points[0][1]) - (points[1][1] - points[0][1]) * (points[2][0] - points[0][0])) < 1e-6) {
            const start = verts.length; verts.push(...points); uvs.push(...tr.map((i) => m.uvs[i])); /* 2 Dec s31 (the owner photo: one dark straight line left at the tunnel lid edge): the skirt is vertical, so its own normal lit it dark; where the ground sits a few cm under the lid edge that dark strip showed as a line. Skirts now take the GROUND light at their x,y */ light.push(...tr.map((i) => blend.lightAt ? blend.lightAt(m.verts[i][0], m.verts[i][1]) : (() => { const l = m.light[i]; return [l, l * 0.96, l * 0.9]; })())); tris.push([start, start + 1, start + 2]); continue;
          }
          for (const piece of blend.splitLid(points)) {
            const start = verts.length;
            verts.push(...piece.verts);
            uvs.push(...piece.verts.map(([x, y]) => [x / 10, y / 10]));
            light.push(...piece.light);
            tris.push([start, start + 1, start + 2]);
          }
        }
        if (!tris.length) continue;
      }
      const pickLayers = (vs, us) => blend.layers.map((l, oi) => ({ texture: l.tex, uvs: us, oi: l.order ?? oi, alpha: vs.map((v) => l.fn(v[0], v[1])) }))
        .filter((p) => p.alpha.some((a) => a > 0.02))
        /* 2 Dec (the owner photo: the lid at the INF mouth was a pale icy square in the snow): like the terrain tiles, the mouth dirt (order 9) and the road (order 10) are always kept, the patch layers compete for what is left */
        .sort((a, b) => ((b.oi >= 9) - (a.oi >= 9)) || b.alpha.reduce((s, v) => s + v, 0) - a.alpha.reduce((s, v) => s + v, 0)).slice(0, 3).sort((a, b) => a.oi - b.oi) /* 2 Dec: keep the terrain pass order (rock, patches, mouth) after picking the 3 biggest */;
      if (lid && blend) {
        // 2 Dec: one lid mesh PER MOUTH (PW_TUNn_LIDA / LIDB). One mesh for the whole tunnel picked its 3 layers from the coverage of every mouth together, so a mouth got
        // layers that belonged to the other end (ice where the ground around it was snow + mouth dirt).
        const pA = g.at(0).p, pB = g.at(g.L).p, groups = { A: [], B: [] };
        for (const tr of tris) { const c = [0, 1].map((ax) => (verts[tr[0]][ax] + verts[tr[1]][ax] + verts[tr[2]][ax]) / 3); groups[Math.hypot(c[0] - pA[0], c[1] - pA[1]) <= Math.hypot(c[0] - pB[0], c[1] - pB[1]) ? 'A' : 'B'].push(tr); }
        for (const [suf, gt] of Object.entries(groups)) { if (!gt.length) continue;
          const remap = new Map(), nv = [], nu = [], nl = []; const nt = gt.map((tr) => tr.map((vi) => { if (!remap.has(vi)) { remap.set(vi, nv.length); nv.push(verts[vi]); nu.push(uvs[vi]); nl.push(light[vi]); } return remap.get(vi); }));
          const passes = blend.surfacePasses?.(nv) ?? [{ texture: m.tex, uvs: nu }, ...pickLayers(nv, nu)];
          out.push({ name: m.name + suf, verts: nv, tris: nt, uvs: nu, passes, light: nl, surfaces: nt.map(() => 0) }); }
        continue;
      }
      out.push({ name: m.name, verts, tris, uvs, passes: [{ texture: m.tex, uvs }], light,
        surfaces: tris.map(() => lid ? 0 : 1), ...(['lamp', 'crystal'].includes(k) ? { solid: false } : {}) });
    }
  }
  return out;
}
