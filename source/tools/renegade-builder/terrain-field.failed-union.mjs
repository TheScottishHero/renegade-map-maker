// terrain-field.mjs - one continuous "melted" ground surface for a whole map (22 Nov).
// Instead of boxes glued together (hidden faces, gaps, square edges) the map is ONE height function sampled on a grid, so every shape
// melts into the next: no unseen polygons, no seams, organic outline. Rules from terrain-study.mjs over the 10 stock maps:
//   - all stock terrain is blended (2-4 texture layers per mesh): ground layer on flat/gentle ground, rock on steep/cliff (Under: snow
//     85% flat; rock 47% cliff); a dirt/grass accent layer in patches; Tiberium ground fades in around the field
//   - walkable ground is only 28-64% of the map box: the rest is cliff/rock -> the outline is a shape, not a square
//   - ground is never flat: bumps of ~3 m per 16 m (median), 9-25 m at the 90th percentile; cliffs drop 2-6 m per step (terraces)
//   - lighting is baked into vertex colours (prelit), as stock
// d.terrain = { cell, floor_z, wall_h, wall_run, terrace, wobble, bumps, seed,
//   open: [ {ellipse:{c,r:[rx,ry]}} | {circle:{c,r}} | {path:[[x,y]...], w} ]       walkable floor (smooth union = melted)
//   mounds: [ {c, r, h, top?} ]   walkable hills (gentle)         rocks: [ {c, r:[rx,ry], h} ]  cliffy rock outcrops inside the floor
//   roads: [ {path, w} ]           flattened, textured lanes     flat: [ {min,max,z} ]  building pads (from design-check --footprints)
//   layers: { rock, ground, accent, road, tib } texture names }
// exports heightAt(d, x, y) (the exact surface, for checks) and terrainMeshes(d) -> [{ name, verts, tris, passes, light, surfaces }]
import { tunnelList, carve, tunnelMeshes } from './tunnel-free.mjs';
const T0 = (d) => d.terrain;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash(i, j, s) { let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), e = hash(i + 1, j + 1, s); return (a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v) * 2 - 1; }
const fbm = (x, y, s, oct = 4) => { let t = 0, a = 1, f = 1, n = 0; for (let k = 0; k < oct; k++) { t += a * vnoise(x * f, y * f, s + k * 17); n += a; a *= 0.5; f *= 2; } return t / n; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const pathD = (p, path) => { let m = 1e9; for (let i = 0; i + 1 < path.length; i++) m = Math.min(m, segD(p, path[i], path[i + 1])); return path.length === 1 ? Math.hypot(p[0] - path[0][0], p[1] - path[0][1]) : m; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function shapeD(s, p) {   // signed distance, negative inside
  if (s.ellipse) { const { c, r } = s.ellipse, q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1]]; return (Math.hypot(...q) - 1) * Math.min(...r); }
  if (s.circle) return Math.hypot(p[0] - s.circle.c[0], p[1] - s.circle.c[1]) - s.circle.r;
  if (s.path) return pathD(p, s.path) - s.w / 2;
  return 1e9;
}
const mirrorX = (s) => (s.ellipse ? { ellipse: { ...s.ellipse, c: [-s.ellipse.c[0], s.ellipse.c[1]] } } : s.circle ? { circle: { ...s.circle, c: [-s.circle.c[0], s.circle.c[1]] } } : s.path ? { ...s, path: s.path.map(([x, y]) => [-x, y]) } : s.c ? { ...s, c: [-s.c[0], s.c[1]] } : s.min ? { ...s, min: [-s.max[0], s.min[1]], max: [-s.min[0], s.max[1]] } : s);
export function expand(d) { const t = T0(d); if (t._x) return t._x; const m = (a) => (t.mirror ? [...(a || []), ...(a || []).map(mirrorX)] : a || []);
  t._x = { open: m(t.open), mounds: m(t.mounds), rocks: m(t.rocks), roads: m(t.roads), flat: [...(t.flat || []), ...tunnelList(d).flatMap((g) => g.pads)].map((f) => (t.mirror && f.min[0] + f.max[0] > 0 ? mirrorX(f) : f)), tunnels: tunnelList(d) };   // mirrored: every pad folded onto the west half, so both halves get both teams' pads
  return t._x; }
// floor signed distance: smooth union (melt) of the open shapes, its edge wobbled by noise so nothing is a clean ellipse
export function floorD(d, x, y) { const t = T0(d), X = expand(d); let v = 1e9; for (const s of X.open) v = smin(v, shapeD(s, [x, y]), t.melt ?? 24); return v + (t.wobble ?? 7) * fbm(x / 45, y / 45, (t.seed ?? 1) + 5); }
const flatW = (d, x, y) => { let w = 0, z = 0; for (const f of expand(d).flat) { const dx = Math.max(f.min[0] - x, 0, x - f.max[0]), dy = Math.max(f.min[1] - y, 0, y - f.max[1]), q = 1 - ss(f.falloff ? 1 : 3, f.falloff ? f.falloff : 14, Math.hypot(dx, dy)); if (q > w) { w = q; z = f.z ?? 0; } } return { w, z }; };
const roadW = (d, x, y) => { let w = 0; for (const r of expand(d).roads) w = Math.max(w, 1 - ss(r.w / 2 - 3, r.w / 2 + 18, pathD([x, y], r.path))); return w; };
export function heightAt(d, x, y) {
  if (d.terrain.mirror) x = -Math.abs(x);   // mirrored map: both halves identical, bumps included (fair)
  const t = T0(d), s = t.seed ?? 1, z0 = t.floor_z ?? 0, fd = floorD(d, x, y), H = t.wall_h ?? 24, run = t.wall_run ?? 10, ter = t.terrace ?? 0.4;
  // cliff walls: a terrace step (stock cliffs drop 2-6 m per step), then the upper wall; roughness grows with height
  let z = z0 + H * (ter * ss(0, run * 0.5, fd) + (1 - ter) * ss(run * 0.5 + 6, run + 6, fd)   /* upper wall ~70 deg: too steep to run up (22 Nov) */);
  z += ss(0, 6, fd) * (3 * fbm(x / 9, y / 9, s + 9) + 4 * fbm(x / 30, y / 30, s + 3));
  // beyond the wall the rock keeps rising into peaks (stock tops are rough and out of reach, not flat shelves)
  z += Math.min(26, Math.max(0, fd - run * 1.5 - 8) * 0.45) * (0.7 + 0.6 * fbm(x / 25, y / 25, s + 15));
  // walkable bumps on the floor (stock median ~3 m per 16 m), softened on roads and pads
  const fl = flatW(d, x, y), rw = roadW(d, x, y);
  z += (1 - ss(-4, 0, fd)) * (t.bumps ?? 1.6) * fbm(x / 22, y / 22, s + 1) * (1 - fl.w) * (1 - 0.85 * rw);
  for (const m of expand(d).mounds) { const r = Math.hypot(x - m.c[0], y - m.c[1]); z += m.h * (1 - ss(m.top ?? 0, m.r, r)) * (1 - fl.w); }
  for (const k of expand(d).rocks) { const q = Math.hypot((x - k.c[0]) / k.r[0], (y - k.c[1]) / k.r[1]) + 0.18 * fbm(x / 12, y / 12, s + 11); z += k.h * (1 - ss(0.75, 1, q)) * (1 + 0.15 * fbm(x / 6, y / 6, s + 13)); }
  if (fl.w > 0) z = z + (fl.z - z) * fl.w;
  // map border: always a high rim so nobody walks off the grid
  const ex = d.extent, edge = Math.min(ex.x - Math.abs(x), ex.y - Math.abs(y)); z = Math.max(z, z0 + (H + 8) * (1 - ss(0, 10, edge)));
  // tunnel ramps cut into the (flat) mouth pads (tunnel-free.mjs). 25 Nov: this runs AFTER the border rim; before, the rim max() raised every negative height back to
  // floor_z, so the ramp cut never opened the ground and the tunnels were sealed (measured: ground tile at z=0 above the ramp floor at -5.2).
  if (expand(d).tunnels.length) z = carve(expand(d).tunnels, x, y, z);
  return z;
}
export function terrainMeshes(d) {
  const t = T0(d), g = t.cell ?? 4, ex = d.extent, L = t.layers || {}, tile = t.tile ?? 16, GT = expand(d).tunnels || [];
  const nx = Math.round((2 * ex.x) / g), ny = Math.round((2 * ex.y) / g), X = (i) => -ex.x + i * g, Y = (j) => -ex.y + j * g;
  const Z = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) Z[j * (nx + 1) + i] = heightAt(d, X(i), Y(j));
  const z = (i, j) => Z[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  // 25 Nov (the owner: no block edges, blend everything; find-texture-seams.mjs): the rock-versus-ground mix is decided from the slope SMOOTHED over 5x5 vertices (16 m), not from the single
  // vertex slope. A vertex at the foot of a wall has a steep central slope while its flat neighbour at the same height does not, which flipped sand to cliff rock in one 4 m step.
  const SLG = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const gx = (z(i + 1, j) - z(i - 1, j)) / (2 * g), gy = (z(i, j + 1) - z(i, j - 1)) / (2 * g); SLG[j * (nx + 1) + i] = (Math.atan(Math.hypot(gx, gy)) * 180) / Math.PI; }
  const slopeSm = (i, j) => { let sum = 0, wsum = 0; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const w = Math.exp(-(di * di + dj * dj) / 6), ii = Math.max(0, Math.min(nx, i + di)), jj = Math.max(0, Math.min(ny, j + dj)); sum += w * SLG[jj * (nx + 1) + ii]; wsum += w; } return sum / wsum; };
  const sun = [-0.45, -0.35, 0.82], sl = Math.hypot(...sun); sun.forEach((v, k) => (sun[k] = v / sl));
  const tib = d.tiberium, tibR = d.tiberium_radius || 22, s = t.seed ?? 1, MOUTHS = GT.flatMap((g) => [g.at(0).p, g.at(g.L).p]), MOUTH_TEX = L.mouth || 'l01-harddirt.tga';
  const vtx = (i, j) => { const x = X(i), y = Y(j), h = z(i, j), gx = (z(i + 1, j) - z(i - 1, j)) / (2 * g), gy = (z(i, j + 1) - z(i, j - 1)) / (2 * g);
    const n = [-gx, -gy, 1], nl = Math.hypot(...n); n.forEach((v, k) => (n[k] = v / nl)); const slope = (Math.acos(n[2]) * 180) / Math.PI;
    // occlusion-ish: valleys darker (lower than neighbours 8 m around)
    const cav = Math.max(-1, Math.min(1, ((z(i - 2, j) + z(i + 2, j) + z(i, j - 2) + z(i, j + 2)) / 4 - h) / 4));
    const lit = Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]), l = Math.max(0.55, Math.min(1, 0.6 + 0.4 * lit - 0.06 * cav));   // softer light (22 Nov: 0.3-1 was harsh)
    const hn = Math.hypot(n[0], n[1]) || 1, hx = n[0] / hn, hy = n[1] / hn;
    // 25 Nov (the owner: blend textures around the entrances): 1 at a tunnel mouth, fading to 0 by 28 m; layers.mouth (default l01-harddirt, a calm worn dirt) is drawn there so the ground melts into the tunnel pad
    let mouthW = 0; for (const mp of MOUTHS) mouthW = Math.max(mouthW, 1 - ss(6, 28, Math.hypot(x - mp[0], y - mp[1])));
    const rw = roadW(d, x, y), dt = tib ? Math.hypot(x - tib[0], y - tib[1]) : 1e9;
    // optional patch layers fade out smoothly near roads and the Tiberium field: a tile that holds road + Tiberium + ground + rock has no pass left for them and must drop them, so they must already be ~0 there (no straight tile edges)
    const optFade = (1 - roadNear(d, x, y)) * ss((tibR || 22) + 8, (tibR || 22) + 44, dt);
    // terrain.rock_blend [lo, hi] (25 Nov): slope range (degrees) over which the ground fades out and the rock base shows through; default [34, 48] = only real cliffs.
    // A wider range like [18, 40] gives a soft blend: the strong rock texture comes in gradually on slopes and "pokes out like a cliff" (the owner: blended textures, not one harsh one).
    const RB = t.rock_blend || [26, 52], ground = (1 - ss(RB[0], RB[1], slopeSm(i, j) + 4 * fbm(x / 7, y / 7, s + 21)))   /* dunes stay sand; only real cliffs show rock */;
    // accent: patches (default). terrain.accent_mode 'slope' (25 Nov, the owner: the busy ground texture is too much on the eyes): the calm texture covers the flat ground and the
    // busy accent texture only pokes out on slopes like a cliff, plus a few sparse patches
    const patch = ss(-0.25, 0.65, fbm(x / 40, y / 40, s + 31)) * 0.8, accent = ground * (t.accent_mode === 'slope' ? Math.min(1, ss(10, 24, slope) * 0.95 + 0.12 * patch) : patch) * (1 - rw) * optFade;
    // 25 Nov (the owner: more sand textures blended the way the grass blends): layers.accent2 / accent3 are two more patch textures at different scales (broad 55 m and small 28 m
    // noise), e.g. a warmer sand and a tan stone floor; they blend softly over the base ground like the grass patches do
    const accent2 = L.accent2 ? ground * ss(-0.3, 0.7, fbm(x / 55, y / 55, s + 41)) * 0.75 * (1 - rw) * optFade : 0, accent3 = L.accent3 ? ground * ss(-0.2, 0.7, fbm(x / 28, y / 28, s + 51)) * 0.6 * (1 - rw) * optFade : 0;
    return { p: [x, y, h], light: [l * 1.0, l * 0.96, l * 0.9],
      uvG: [x / 10, y / 10], // stock rule (slope-uv-study.mjs): cliffs are textured from the SIDE - u runs along the wall, v up it - repeating every 3-4 m
      // (Under 3.5 m, Canyon 2.5 m); flat ground from above every 9-10 m. The wall axis follows the dominant horizontal normal.
      uvR: Math.abs(hx) >= Math.abs(hy) ? [y / (t.rock_uv ?? 4), (h - 0.35 * x * Math.sign(hx)) / (t.rock_uv ?? 4)] : [x / (t.rock_uv ?? 4), (h - 0.35 * y * Math.sign(hy)) / (t.rock_uv ?? 4)],
      a: { ground, accent, accent2, accent3, mouth: mouthW * ground, road: rw * ground, tib: ground * (1 - ss(tibR - 4, tibR + 10, dt)) }, inTib: dt < tibR };
  };
  const out = [];
  // 25 Nov (find-texture-seams: seams at TILE BORDERS): each tile picks its texture layers from the statistics of its own area PLUS its 8 neighbours (sampled every 2 cells), so two
  // adjacent tiles see nearly the same union and choose the same layers; before, each tile chose from its own vertices and a layer dropped by one tile but kept by the next left a hard border.
  const uniCache = new Map(), unionStat = (ti, tj) => { const key = ti + ',' + tj; if (uniCache.has(key)) return uniCache.get(key); const U = { max: {}, sum: {}, minGround: 1 };
    for (let j = Math.max(0, tj - tile); j <= Math.min(ny, tj + 2 * tile); j += 2) for (let i = Math.max(0, ti - tile); i <= Math.min(nx, ti + 2 * tile); i += 2) { const a = vtx(i, j).a; U.minGround = Math.min(U.minGround, a.ground); for (const k in a) { U.max[k] = Math.max(U.max[k] || 0, a[k]); U.sum[k] = (U.sum[k] || 0) + a[k]; } }
    uniCache.set(key, U); return U; };
  for (let tj = 0; tj < ny; tj += tile) for (let ti = 0; ti < nx; ti += tile) {
    const verts = [], light = [], uvG = [], uvR = [], A = { ground: [], accent: [], accent2: [], accent3: [], mouth: [], road: [], tib: [] }, idx = new Map(), tris = [], surf = [];
    const cache = new Map(), V = (i, j) => { const k = j * (nx + 1) + i; if (!cache.has(k)) cache.set(k, vtx(i, j)); return cache.get(k); };
    const RU = t.rock_uv ?? 4;
    // per-FACE vertices: each triangle picks ONE projection for the rock from its own normal (stock cliffs: 98% wall projection per face).
    // Shared vertices let one triangle mix projections = the zigzag / chevron smears seen in game (22 Nov).
    const emit = (vs) => { const [P, Q, R] = vs.map((v) => v.p), e1 = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], e2 = [R[0] - P[0], R[1] - P[1], R[2] - P[2]];
      const n = [Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), Math.abs(e1[0] * e2[1] - e1[1] * e2[0])];
      const proj = n[2] >= n[0] && n[2] >= n[1] ? (p) => [p[0] / RU, p[1] / RU] : n[0] >= n[1] ? (p) => [p[1] / RU, p[2] / RU] : (p) => [p[0] / RU, p[2] / RU];
      const base = verts.length; for (const v of vs) { verts.push(v.p); light.push(v.light); uvG.push(v.uvG); uvR.push(proj(v.p)); for (const k in A) A[k].push(v.a[k]); } return [base, base + 1, base + 2]; };
    for (let j = tj; j < Math.min(ny, tj + tile); j++) for (let i = ti; i < Math.min(nx, ti + tile); i++) {
      const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), e = V(i, j + 1);
      // split along the diagonal that follows the ground best (shorter height difference): cliffs stay crisp, no saw-teeth
      const q = Math.abs(z(i, j) - z(i + 1, j + 1)) <= Math.abs(z(i + 1, j) - z(i, j + 1)) ? [[a, b, c], [a, c, e]] : [[a, b, e], [b, c, e]];
      for (const tv of q) {
        // 25 Nov (the owner: "tunnel goes nowhere"): where the carved pit meets the uncarved ground the heightfield climbs through the INSIDE of the tube (about 2 m of wall,
        // 6 m past each portal, cliff texture), plugging it. The pit lids already cover that spot from above, so drop terrain triangles that lie inside the tube footprint
        // and below the roof (found with an axis ray: all three tunnels were plugged at s = ramp + 6).
        { const cx0 = (tv[0].p[0] + tv[1].p[0] + tv[2].p[0]) / 3, cy0 = (tv[0].p[1] + tv[1].p[1] + tv[2].p[1]) / 3, zmin0 = Math.min(tv[0].p[2], tv[1].p[2], tv[2].p[2]);
          if (GT.some((g) => { if (zmin0 > g.D + g.H + 0.2) return false; const qq = g.proj(cx0, cy0); return qq.dist <= g.W / 2 + 2.2 && qq.s >= g.R - 0.5 && qq.s <= g.L - g.R + 0.5; })) continue; }
        const tr = emit(tv); tris.push(tr); const cx = (verts[tr[0]][0] + verts[tr[1]][0] + verts[tr[2]][0]) / 3, cy = (verts[tr[0]][1] + verts[tr[1]][1] + verts[tr[2]][1]) / 3;
        const rockish = tr.reduce((s2, v) => s2 + A.ground[v], 0) / 3 < 0.5; surf.push(tib && Math.hypot(cx - tib[0], cy - tib[1]) < tibR ? 16 : rockish ? 10 : rw0(d, cx, cy) > 0.5 ? 1 : 0); }
    }
    // layers: rock is the opaque base (as stock: rock under everything), then ground, accent, road, Tiberium - only those present here
    // 25 Nov: at most 4 passes per mesh. The old passes.slice(0, 4) cut the LAST pass, the Tiberium ground (the owner: "no green Tiberium, just the crystals"). Now:
    //  - a tile with no rock showing (ground alpha ~1 everywhere) does not need the rock pass: the ground texture is the opaque base, which frees a pass for blending
    //  - ground (when rock shows), road and Tiberium are kept; the optional patch layers (accent, accent2, accent3) compete for the remaining passes, biggest coverage first
    const UN = unionStat(ti, tj), rockNeeded = UN.minGround < 0.98, passes = [], ground = L.ground || 'l10_sandsmth.tga';
    passes.push(rockNeeded ? { texture: L.rock || 'l10_cliff1.tga', uvs: uvR, layer: 'rock' } : { texture: ground, uvs: uvG, layer: 'ground' });
    const has = (n, tex) => tex && (UN.max[n] || 0) > 0.02, wt = (n) => UN.sum[n] || 0;
    const must = [rockNeeded && 'ground', has('road', L.road) && 'road', has('mouth', MOUTH_TEX) && 'mouth', has('tib', L.tib || 'l03_tibgrnd.tga') && 'tib'].filter(Boolean);
    const optional = ['accent', 'accent2', 'accent3'].filter((n) => has(n, L[n])).sort((p, q) => wt(q) - wt(p)).slice(0, Math.max(0, 4 - 1 - must.length));
    const order = ['ground', 'accent2', 'accent3', 'accent', 'mouth', 'road', 'tib'], texOf = { ground, accent: L.accent, accent2: L.accent2, accent3: L.accent3, mouth: MOUTH_TEX, road: L.road, tib: L.tib || 'l03_tibgrnd.tga' };
    for (const n of order) if (must.includes(n) || optional.includes(n)) passes.push({ texture: texOf[n], uvs: uvG, alpha: A[n], layer: n });
    out.push({ name: `PW_T${String(tj / tile).padStart(2, '0')}_${String(ti / tile).padStart(2, '0')}`, verts, tris, passes: passes.slice(0, 4), light, surfaces: surf, uvs: uvG });
  }
  // the pit lids get the terrain's own patch layers (same noise, same textures) so they blend into the ground around them (25 Nov)
  const sd = t.seed ?? 1, lidLayers = []; lidLayers.push({ tex: L.mouth || 'l01-harddirt.tga', fn: (x, y) => { let w = 0; for (const mp of MOUTHS) w = Math.max(w, 1 - ss(6, 28, Math.hypot(x - mp[0], y - mp[1]))); return w; } });
  if (L.accent2) lidLayers.push({ tex: L.accent2, fn: (x, y) => ss(-0.3, 0.7, fbm(x / 55, y / 55, sd + 41)) * 0.75 });
  if (L.accent3) lidLayers.push({ tex: L.accent3, fn: (x, y) => ss(-0.2, 0.7, fbm(x / 28, y / 28, sd + 51)) * 0.6 });
  if (L.accent) lidLayers.push({ tex: L.accent, fn: (x, y) => ss(-0.25, 0.65, fbm(x / 40, y / 40, sd + 31)) * 0.8 });
  out.push(...tunnelMeshes(d, expand(d).tunnels, L.ground || 'l10_sandsmth.tga', lidLayers.length ? { layers: lidLayers } : null));
  return out;
}
const rw0 = (d, x, y) => roadW(d, x, y);
const roadNear = (d, x, y) => { let w = 0; for (const r of expand(d).roads) w = Math.max(w, 1 - ss(r.w / 2 + 4, r.w / 2 + 40, pathD([x, y], r.path))); return w; };   // 25 Nov: 1 on the road, 0 at 40 m from its edge
