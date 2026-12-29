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
import { networkHeight, networkMeshes } from './network-map.mjs';
import { settle } from './soft-joins.mjs';
import { grassEdges } from './grass-edges.mjs';
import { fewer, lighten } from './lighter-ground.mjs';
// 12 Dec 2026 (Faultline had NO tunnels): map-recipe adds an EMPTY terrain.network wrapper to legacy designs for routing;
// testing only "network exists" switched the generator to tunnel-first mode, which ignores terrain.tunnels. Network mode now
// needs a network with content, or a design with no ordinary tunnels.
export function usesNetwork(d) {
  const n = d.terrain?.network; if (!n) return false;
  const tu = n.tunnels || {}, has = [tu.halls, tu.ramps, tu.caves?.halls, tu.caves?.mouths, n.ridges, n.tracks, n.lookouts].some((a) => a?.length);
  return has || !(d.terrain.tunnels?.length);
}
import { tunnelList, carve, tunnelMeshes } from './tunnel-free.mjs';
import { levelHeight, levelSpec } from './levels.mjs';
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
  const relief = Math.max(0, ...(t.mounds ?? []).map(mound => mound.h ?? 0), ...(t.rocks ?? []).map(rock => rock.h ?? 0));
  const ceiling = (t.floor_z ?? 0) + (t.wall_h ?? 24) + 8 + relief + 6;
  t._x = { open: m(t.open), mounds: m(t.mounds), rocks: m(t.rocks), roads: m(t.roads), flat: [...(t.flat || []), ...tunnelList(d).flatMap((g) => g.pads)].map((f) => (t.mirror && f.min[0] + f.max[0] > 0 ? mirrorX(f) : f)), tunnels: tunnelList(d), ceiling };   // mirrored: every pad folded onto the west half, so both halves get both teams' pads
  return t._x; }
// floor signed distance: smooth union (melt) of the open shapes, its edge wobbled by noise so nothing is a clean ellipse
export function floorD(d, x, y) { const t = T0(d), X = expand(d); let v = 1e9; for (const s of X.open) v = smin(v, shapeD(s, [x, y]), t.melt ?? 24); return v + (t.wobble ?? 7) * fbm(x / 45, y / 45, (t.seed ?? 1) + 5); }
// 2 Dec (the owner photo: emplacement on a square shelf with a hard lip): a pad with r (radius) is ROUND: distance from its centre minus r, so the flat top and its shoulder are circles
const flatW = (d, x, y) => { let w = 0, z = 0; for (const f of expand(d).flat) { const cx = (f.min[0] + f.max[0]) / 2, cy = (f.min[1] + f.max[1]) / 2, dx = Math.max(f.min[0] - x, 0, x - f.max[0]), dy = Math.max(f.min[1] - y, 0, y - f.max[1]), dist = f.r ? Math.max(0, Math.hypot(x - cx, y - cy) - f.r) : Math.hypot(dx, dy), q = 1 - ss(f.falloff ? 1 : 3, f.falloff ? f.falloff : 14, dist); if (q > w) { w = q; z = f.z ?? 0; } } return { w, z }; };
const roadW = (d, x, y, fade = 1) => { let w = 0; for (const r of expand(d).roads) w = Math.max(w, 1 - ss(r.w / 2 - 3, r.w / 2 + 18 * fade, pathD([x, y], r.path))); return w; };
export function heightAt(d, x, y, nocarve = false) {
  if (usesNetwork(d)) return networkHeight(d, x, y);   // 3 Dec: tunnel-first maps
  const wx = x;   // world x before mirroring: lakes are one-sided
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
  // Roughness, wall relief and explicit rocks can stack above the terrain
  // envelope. Taper their combined summit before applying authored levels.
  const taper = expand(d).ceiling - 4;
  if (z > taper) z = taper - 4 * Math.expm1((taper - z) / 4);
  if (fl.w > 0) z = z + (fl.z - z) * fl.w;
  // map border: always a high rim so nobody walks off the grid
  const ex = d.extent, edge = Math.min(ex.x - Math.abs(x), ex.y - Math.abs(y)); z = Math.max(z, z0 + (H + 8) * (1 - ss(0, 10, edge)));
  if (edge >= 10 && (t.plateaus?.length || t.ramps?.length)) z = levelHeight(levelSpec(d), x, y, z, t.cell ?? 4);
  // lakes (7 Dec): [{c:[x,y], r, depth}] basins dug AFTER the rim max() (which lifts any earlier dip back to floor_z). Not mirrored.
  for (const L of t.lakes ?? []) z -= (L.depth ?? 2.5) * (1 - ss(L.r * 0.45, L.r, Math.hypot(wx - L.c[0], y - L.c[1])));
  // tunnel ramps cut into the (flat) mouth pads (tunnel-free.mjs). 25 Nov: this runs AFTER the border rim; before, the rim max() raised every negative height back to
  // floor_z, so the ramp cut never opened the ground and the tunnels were sealed (measured: ground tile at z=0 above the ramp floor at -5.2).
  if (!nocarve && expand(d).tunnels.length) z = carve(expand(d).tunnels, x, y, z);
  return z;
}
// 3 Dec: OFF. The soft field lays rock under every tile and the game showed that rock instead of the snow painted over it (confirmed in game on snow_owner).
// Do not turn back on without an outdoor game screenshot; offline blend scores cannot see this.
export const usesSoftTransitions = terrain => terrain?.soft_transitions === 'experimental';

export function terrainMeshes(d) {
  if (usesNetwork(d)) { const all = lighten(settle(fewer(networkMeshes(d))) /* joining triangles makes new slivers */, { cell: d.terrain.network?.grid ? 130 : 64, few: 100 }); return [...all, ...grassEdges(all, d)]; }   // 28 Dec: the same ground in a little over half the drawing work
  // 26 Nov GUIDELINES (bible/core/MAP-TEXTURE-GUIDELINES.md): rock only on steep faces (rock_blend default [30,55]); snow maps use an ice band instead of rock/dirt on gentle slopes and the ground texture at tunnel mouths
  const t = { ...T0(d) }, g = t.cell ?? 4, ex = d.extent, L = { ...(t.layers || {}) }, tile = t.tile ?? 16, GT = expand(d).tunnels || [];
  const soft = usesSoftTransitions(t);
  const nx = Math.round((2 * ex.x) / g), ny = Math.round((2 * ex.y) / g), X = (i) => -ex.x + i * g, Y = (j) => -ex.y + j * g;
  const Z = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) Z[j * (nx + 1) + i] = heightAt(d, X(i), Y(j));
  const z = (i, j) => Z[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  // 2 Dec (the owner photo: tunnel lid a pale icy square): texture slopes ignore the tunnel ramp cut. The cut is covered by flat lids, but its 5 m deep walls made the
  // slope rule paint ice/rock on the lids and on the ground around each mouth. ZS = the ground before the cut, used only for the texture slope.
  const ZS = GT.length ? new Float64Array((nx + 1) * (ny + 1)).map((_, k) => heightAt(d, X(k % (nx + 1)), Y(Math.floor(k / (nx + 1))), true)) : Z;
  const zs = (i, j) => ZS[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  // 25 Nov (the owner: no block edges, blend everything; find-texture-seams.mjs): the rock-versus-ground mix is decided from the slope SMOOTHED over 5x5 vertices (16 m), not from the single
  // vertex slope. A vertex at the foot of a wall has a steep central slope while its flat neighbour at the same height does not, which flipped sand to cliff rock in one 4 m step.
  const SLG = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const gx = (zs(i + 1, j) - zs(i - 1, j)) / (2 * g), gy = (zs(i, j + 1) - zs(i, j - 1)) / (2 * g); SLG[j * (nx + 1) + i] = (Math.atan(Math.hypot(gx, gy)) * 180) / Math.PI; }
  // 2 Dec (the owner photo: narrow steep snow walls stay plain white while the wide cliff next to them blends rock and ice): the 7x7 average (+-12 m) flattened narrow walls; take the larger of it and a tight 3x3 average
  const slopeN = (i, j) => { let sum = 0, wsum = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const w = di || dj ? 0.5 : 1, ii = Math.max(0, Math.min(nx, i + di)), jj = Math.max(0, Math.min(ny, j + dj)); sum += w * SLG[jj * (nx + 1) + ii]; wsum += w; } return sum / wsum; };
  // 2 Dec s30 (the owner photos: rock patches with hard straight edges on FLAT floors next to cliffs): the rock rule reads the smoothed slope (+-12 m), which is high on a flat floor
  // beside a wall. terrain.rock_local = margin in degrees: rock slope = min(smoothed, local 3x3 slope + margin), so flat floors stay snow while walls keep their rock.
  const rockSlope = (i, j) => t.rock_local == null ? slopeSm(i, j) : Math.min(slopeSm(i, j), slopeN(i, j) + t.rock_local);
  const slopeSm = (i, j) => { const w = slopeW(i, j); return w + (t.slope_tight ?? 0.5) * Math.max(0, slopeN(i, j) - w); };
  const slopeW = (i, j) => { let sum = 0, wsum = 0; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const w = Math.exp(-(di * di + dj * dj) / 6), ii = Math.max(0, Math.min(nx, i + di)), jj = Math.max(0, Math.min(ny, j + dj)); sum += w * SLG[jj * (nx + 1) + ii]; wsum += w; } return sum / wsum; };
  const sun = [-0.45, -0.35, 0.82], sl = Math.hypot(...sun); sun.forEach((v, k) => (sun[k] = v / sl));
  if (/^l02_snow/i.test(L.ground || '')) { if (!L.mouth) L.mouth = L.ground; if (!L.accent || L.accent === L.ground) { L.accent = 'l02_ice.tga'; if (!t.accent_mode) t.accent_mode = 'slope'; } }
  // 2 Dec 2026: snow ice accent now ramps over the SMOOTHED slope 2-60 deg (t.accent_slope [lo,hi]); it used the raw vertex slope over 10-24 deg and jumped 0 to 0.95 across terrace steps: 163 seam places on snow-glacier-pass, now 20 (offline find-texture-seams.mjs). Experiments bl1-bl9 never saw this: the next line also overrides rock_blend lo below 30.
  if (!t.rock_blend) t.rock_blend = [30, 55];   // 2 Dec (the owner photo: plain white snow slopes stand out): a design rock_blend is now kept (it was forced to start at 30 deg, so 20-30 deg slopes stayed plain snow)
  const tib = d.tiberium, tibR = d.tiberium_radius || 22, s = t.seed ?? 1, MOUTHS = GT.flatMap((g) => [g.at(0).p, g.at(g.L).p]), MOUTH_TEX = L.mouth || 'l01-harddirt.tga';
  // 2 Dec s38 (the owner photo: flat white emplacement pads with grey slopes around them, "we can use more textures like dirt and stuff here"): terrain.accent2_mode 'worn'
  // draws layers.accent2 (a dirt) as WORN ground: strong round every building pad, emplacement pad, prop, lamp and spawner (trampled), on mid slopes (snow slides off,
  // so a mid-tone sits between the white snow and the grey rock), and in loose patches. Still faded out near roads / Tiberium (pass budget).
  const WP = [], WB = []; if (t.accent2_mode === 'worn') { const mir = !!t.mirror;
    for (const f of t.flat || []) for (const q of [f, ...(mir ? [{ min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] }] : [])]) WB.push(q);
    for (const p of d.props || []) WP.push(p.at); for (const sp of d.spawners || []) for (const q of [sp.at, ...(mir ? [[-sp.at[0], sp.at[1]]] : [])]) WP.push(q); }
  const wornNear = (x, y) => { let m = 1e9; for (const b of WB) m = Math.min(m, Math.hypot(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[1] - y, 0, y - b.max[1]))); for (const p of WP) m = Math.min(m, Math.hypot(x - p[0], y - p[1]) - 2); return m; };
  const vtx = (i, j) => { const x = X(i), y = Y(j), h = z(i, j), gx = (z(i + 1, j) - z(i - 1, j)) / (2 * g), gy = (z(i, j + 1) - z(i, j - 1)) / (2 * g);
    const n = [-gx, -gy, 1], nl = Math.hypot(...n); n.forEach((v, k) => (n[k] = v / nl)); const slope = (Math.acos(n[2]) * 180) / Math.PI;
    // occlusion-ish: valleys darker (lower than neighbours 8 m around)
    const cav = Math.max(-1, Math.min(1, ((z(i - 2, j) + z(i + 2, j) + z(i, j - 2) + z(i, j + 2)) / 4 - h) / 4));
    // 2 Dec (the owner photo: faceted slopes, one bright triangle on the floor): light from the normal SMOOTHED over +-8 m (the 4 m central difference made terrace steps
    // light/dark per triangle), and a narrower range (0.66-1 instead of 0.55-1)
    const sgx = (z(i + 2, j) - z(i - 2, j) + 0.5 * (z(i + 2, j + 1) - z(i - 2, j + 1) + z(i + 2, j - 1) - z(i - 2, j - 1))) / (8 * g), sgy = (z(i, j + 2) - z(i, j - 2) + 0.5 * (z(i + 1, j + 2) - z(i + 1, j - 2) + z(i - 1, j + 2) - z(i - 1, j - 2))) / (8 * g);
    const sn = [-sgx, -sgy, 1], snl = Math.hypot(...sn);
    const lit = Math.max(0, (sn[0] * sun[0] + sn[1] * sun[1] + sn[2] * sun[2]) / snl), l = Math.max(0.62, Math.min(1, 0.66 + 0.34 * lit - 0.05 * cav));   // softer light (22 Nov: 0.3-1 was harsh)
    const hn = Math.hypot(n[0], n[1]) || 1, hx = n[0] / hn, hy = n[1] / hn;
    // 25 Nov (the owner: blend textures around the entrances): 1 at a tunnel mouth, fading to 0 by 28 m; layers.mouth (default l01-harddirt, a calm worn dirt) is drawn there so the ground melts into the tunnel pad
    let mouthW = 0; for (const mp of MOUTHS) mouthW = Math.max(mouthW, 1 - ss(6, 28, Math.hypot(x - mp[0], y - mp[1])));
    const rw = roadW(d, x, y, soft ? 1.5 : 1), dt = tib ? Math.hypot(x - tib[0], y - tib[1]) : 1e9;
    // optional patch layers fade out smoothly near roads and the Tiberium field: a tile that holds road + Tiberium + ground + rock has no pass left for them and must drop them, so they must already be ~0 there (no straight tile edges)
    const optFade = (1 - roadNear(d, x, y)) * ss((tibR || 22) + 8, (tibR || 22) + 44, dt);
    // terrain.rock_blend [lo, hi] (25 Nov): slope range (degrees) over which the ground fades out and the rock base shows through; default [34, 48] = only real cliffs.
    // A wider range like [18, 40] gives a soft blend: the strong rock texture comes in gradually on slopes and "pokes out like a cliff" (the owner: blended textures, not one harsh one).
    /* 2 Dec s30 (the owner: textures too harsh, hard lines): terrain.rock_noise (deg, default 4) wobbles the rock edge so it does not follow the 4 m grid; terrain.ground_min keeps a snow dusting over the rock */ const RB = t.rock_blend || [26, 52], ground = Math.max(t.ground_min ?? 0, 1 - ss(RB[0], RB[1], rockSlope(i, j) + (t.rock_noise ?? 4) * fbm(x / 9, y / 9, s + 21)))   /* dunes stay sand; only real cliffs show rock */;
    // accent: patches (default). terrain.accent_mode 'slope' (25 Nov, the owner: the busy ground texture is too much on the eyes): the calm texture covers the flat ground and the
    // busy accent texture only pokes out on slopes like a cliff, plus a few sparse patches
    const patch = ss(-0.25, 0.65, fbm(x / 40, y / 40, s + 31)) * 0.8, accent = ground * (t.accent_mode === 'slope' ? Math.min(1, ss(...(t.accent_slope || [2, 60]), slopeSm(i, j)) * (t.accent_max ?? 0.95) /* 2 Dec s36: accent_max caps the ice on slopes (snow 212 vs ice 144 brightness showed triangle shapes) */ + 0.12 * patch) : patch) * (1 - rw) * optFade;
    // 25 Nov (the owner: more sand textures blended the way the grass blends): layers.accent2 / accent3 are two more patch textures at different scales (broad 55 m and small 28 m
    // noise), e.g. a warmer sand and a tan stone floor; they blend softly over the base ground like the grass patches do
    const W2 = t.worn || {}, sl2 = slopeSm(i, j), MF = MOUTHS.reduce((m, mp) => Math.min(m, ss(30, 50, Math.hypot(x - mp[0], y - mp[1]))), 1) /* worn fades out near tunnel mouths: the lids do not carry it, and the mouth dirt covers there */, accent2 = !L.accent2 ? 0 : t.accent2_mode === 'worn' ? ground * Math.min(W2.max ?? 0.85, Math.max((1 - ss(W2.near_in ?? 2, W2.near_out ?? 24, wornNear(x, y) + 3 * fbm(x / 20, y / 20, s + 61))) * 0.85, ss(...(W2.slope ?? [6, 36]), sl2) * (1 - ss(42, 64, sl2)) * (W2.slope_max ?? 0.4), ss(0.15, 0.85, fbm(x / 30, y / 30, s + 41)) * (W2.patch ?? 0.45))) * (1 - rw) * optFade * MF : ground * ss(-0.3, 0.7, fbm(x / 55, y / 55, s + 41)) * 0.75 * (1 - rw) * optFade, accent3 = L.accent3 ? ground * ss(-0.2, 0.7, fbm(x / 28, y / 28, s + 51)) * 0.6 * (1 - rw) * optFade : 0;
    const LM = t.light_mult ?? 1;   // 27 Nov: dusk / night look (LT-6): terrain.light_mult 1.0 normal, 0.7 dusk, 0.45 night
    return { p: [x, y, h], light: [l * LM, l * 0.96 * LM, l * 0.9 * LM],
      uvG: [x / 10, y / 10], // stock rule (slope-uv-study.mjs): cliffs are textured from the SIDE - u runs along the wall, v up it - repeating every 3-4 m
      // (Under 3.5 m, Canyon 2.5 m); flat ground from above every 9-10 m. The wall axis follows the dominant horizontal normal.
      uvR: Math.abs(hx) >= Math.abs(hy) ? [y / (t.rock_uv ?? 4), (h - 0.35 * x * Math.sign(hx)) / (t.rock_uv ?? 4)] : [x / (t.rock_uv ?? 4), (h - 0.35 * y * Math.sign(hy)) / (t.rock_uv ?? 4)],
      a: { ground, accent, accent2, accent3, mouth: mouthW * ground, road: rw * ground, tib: ground * (1 - ss(tibR - 4, tibR + 10, dt)) }, inTib: dt < tibR };
  };
  const meters = t.blend_blur_m;
  if (meters !== undefined && (!Number.isFinite(meters) || meters < 0 || meters / g > 16)) {
    throw Error('terrain.blend_blur_m must be nonnegative and within 16 terrain cells');
  }
  const blurRadius = meters === undefined
    ? t.blend_blur_r ?? (soft ? Math.ceil(8 / g) : 2)
    : Math.ceil(meters / g);
  const kernel = [1];
  for (let q = 0; q < 2 * blurRadius; q++) {
    kernel.push(0);
    for (let k = kernel.length - 1; k > 0; k--) kernel[k] += kernel[k - 1];
  }
  const gridLight = new Map(), rawV = new Map();
  const dirtAlpha = a => 0.8 * (1 - (1 - a.accent2) * (1 - a.road) * (1 - a.mouth));
  const rawVertex = (i, j) => {
    const key = j * (nx + 1) + i;
    if (!rawV.has(key)) rawV.set(key, vtx(i, j));
    return rawV.get(key);
  };
  const gridVertex = (i, j) => {
    const key = j * (nx + 1) + i;
    // 2 Dec s40 (the owner photos: hard straight snow/dirt/rock polygon edges): weights were sampled per 4 m vertex and jumped 0 -> 0.85 between neighbours. ground and
    // accent2 are now BLURRED over a 5x5 vertex kernel (+-8 m, weights 1-4-6-4-1) so each change takes 3-4 triangles. terrain.blend_blur false turns it off.
    if (!gridLight.has(key)) { const raw = rawVertex(i, j), v = { ...raw, a: { ...raw.a } }; let dirt = dirtAlpha(v.a);
      if (t.blend_blur !== false) { const BR = blurRadius, K = kernel; let sg = 0, s2 = 0, sdirt = 0, sw = 0;
        for (let di = -BR; di <= BR; di++) for (let dj = -BR; dj <= BR; dj++) { const ii = Math.max(0, Math.min(nx, i + di)), jj = Math.max(0, Math.min(ny, j + dj)); const r = rawVertex(ii, jj), w = K[di + BR] * K[dj + BR]; sg += w * r.a.ground; s2 += w * (r.a.ground > 0.01 ? r.a.accent2 / r.a.ground : 0); if (soft) sdirt += w * dirtAlpha(r.a); sw += w; }
        if (soft) dirt = sdirt / sw;
        const G = soft ? sg / sw : Math.max(v.a.ground, sg / sw), A2 = s2 / sw; v.a = { ...v.a, ground: G, accent2: A2 * G * (1 - (v.a.road / Math.max(G, 1e-6) || 0)) }; }
      if (soft) {
        const [x, y] = v.p, dt = tib ? Math.hypot(x - tib[0], y - tib[1]) : Infinity;
        v.a.dirt = dirt;
        v.a.tib = v.a.ground * (1 - ss(tibR - 14, tibR + 26, dt));
      }
      gridLight.set(key, v); }
    return gridLight.get(key);
  };
  const cellTriangles = (i, j) => {
    const a = gridVertex(i, j), b = gridVertex(i + 1, j);
    const c = gridVertex(i + 1, j + 1), e = gridVertex(i, j + 1);
    return Math.abs(a.p[2] - c.p[2]) <= Math.abs(b.p[2] - e.p[2])
      ? [[a, b, c], [a, c, e]] : [[a, b, e], [b, c, e]];
  };
  // Snow, exposed rock, shared worn dirt, and Tiberium fit in the same four
  // W3D passes everywhere. An optional pass can no longer end at a tile edge.
  const surfacePasses = (verts, alphas) => {
    const uvs = verts.map(([x, y]) => [x / 10, y / 10]);
    const ru = t.rock_uv ?? 4;
    return [
      { texture: L.rock ?? 'l10_cliff1.tga', uvs: verts.map(([x, y, z]) => [(x + y) / ru, (y + z) / ru]), layer: 'rock' },
      ...[['ground', L.ground ?? 'l10_sandsmth.tga'],
        ['dirt', L.accent2 ?? L.road ?? L.mouth ?? MOUTH_TEX],
        ['tib', L.tib ?? 'l03_tibgrnd.tga']].map(([layer, texture]) => ({ texture, layer, uvs, alpha: alphas.map(a => a[layer]) })),
    ];
  };
  const out = [];
  for (let tj = 0; tj < ny; tj += tile) for (let ti = 0; ti < nx; ti += tile) {
    const verts = [], light = [], uvG = [], uvR = [], A = { ground: [], accent: [], accent2: [], accent3: [], mouth: [], road: [], tib: [], ...(soft ? { dirt: [] } : {}) }, tris = [], surf = [];

    const RU = t.rock_uv ?? 4;
    // per-FACE vertices: each triangle picks ONE projection for the rock from its own normal (stock cliffs: 98% wall projection per face).
    // Shared vertices let one triangle mix projections = the zigzag / chevron smears seen in game (22 Nov).
    const emit = (vs) => { const [P, Q, R] = vs.map((v) => v.p), e1 = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], e2 = [R[0] - P[0], R[1] - P[1], R[2] - P[2]];
      const n = [Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), Math.abs(e1[0] * e2[1] - e1[1] * e2[0])];
      const proj = n[2] >= n[0] && n[2] >= n[1] ? (p) => [p[0] / RU, p[1] / RU] : n[0] >= n[1] ? (p) => [p[1] / RU, p[2] / RU] : (p) => [p[0] / RU, p[2] / RU];
      const base = verts.length; for (const v of vs) { verts.push(v.p); light.push(v.light); uvG.push(v.uvG); uvR.push(proj(v.p)); for (const k in A) A[k].push(v.a[k]); } return [base, base + 1, base + 2]; };
    for (let j = tj; j < Math.min(ny, tj + tile); j++) for (let i = ti; i < Math.min(nx, ti + tile); i++) {
      const q = cellTriangles(i, j);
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
    // 26 Nov (the owner: hard cut between textures): split the tile into a FLAT mesh (no vertex with rock showing: ground texture is the opaque base, so flat ground never shows rock)
    // and a CLIFF mesh (rock base + ground alpha). Before, one cliff in a tile made the whole tile rock-based and the flat part showed grey rock against the snow of the next tile.
    const subMesh = (suffix, triIdx) => {
      if (!triIdx.length) return;
      const remap = new Map(), nv = [], nl = [], nu = [], nA = {}; for (const k in A) nA[k] = []; const nsurf = [];
      const ntris = triIdx.map((ti2) => tris[ti2].map((vi) => { if (!remap.has(vi)) { remap.set(vi, nv.length); nv.push(verts[vi]); nl.push(light[vi]); nu.push(uvG[vi]); for (const k in A) nA[k].push(A[k][vi]); } return remap.get(vi); }));
      const nuR = []; remap.forEach((nvIdx, vi) => { nuR[nvIdx] = uvR[vi]; }); triIdx.forEach((ti2) => nsurf.push(surf[ti2]));
      const A_ = nA, verts_ = nv, uvR_ = nuR, uvG_ = nu;
    const rockNeeded = A_.ground.some((v) => v < 0.98), passes = [], ground = L.ground || 'l10_sandsmth.tga';
    passes.push(rockNeeded ? { texture: L.rock || 'l10_cliff1.tga', uvs: uvR_, layer: 'rock' } : { texture: ground, uvs: uvG_, layer: 'ground' });
    const has = (n, tex) => tex && A_[n].some((v) => v > 0.02), wt = (n) => A_[n].reduce((s2, v) => s2 + v, 0);
    const must = [rockNeeded && 'ground', has('road', L.road) && 'road', has('mouth', MOUTH_TEX) && 'mouth', has('tib', L.tib || 'l03_tibgrnd.tga') && 'tib'].filter(Boolean);
    const optional = ['accent', 'accent2', 'accent3'].filter((n) => has(n, L[n])).sort((p, q) => wt(q) - wt(p)).slice(0, Math.max(0, 4 - 1 - must.length));
    const order = ['ground', 'accent2', 'accent3', 'accent', 'mouth', 'road', 'tib'], texOf = { ground, accent: L.accent, accent2: L.accent2, accent3: L.accent3, mouth: MOUTH_TEX, road: L.road, tib: L.tib || 'l03_tibgrnd.tga' };
    for (const n of order) if (must.includes(n) || optional.includes(n)) passes.push({ texture: texOf[n], uvs: uvG_, alpha: A_[n], layer: n });
    out.push({ name: `PW_T${String(tj / tile).padStart(2, '0')}_${String(ti / tile).padStart(2, '0')}${suffix}`, verts: verts_, tris: ntris, passes: passes.slice(0, 4), light: nl, surfaces: nsurf, uvs: uvG_ });
    };
    if (soft) {
      if (tris.length) out.push({ name: `PW_T${String(tj / tile).padStart(2, '0')}_${String(ti / tile).padStart(2, '0')}`, verts, tris, passes: surfacePasses(verts, verts.map((_, i) => ({ ground: A.ground[i], dirt: A.dirt[i], tib: A.tib[i] }))), light, surfaces: surf, uvs: uvG });
      continue;
    }
    const needsRock = (tr) => tr.some((vi) => A.ground[vi] < 0.98), cliffIdx = [], flatIdx = []; tris.forEach((tr, k) => (needsRock(tr) ? cliffIdx : flatIdx).push(k));
    subMesh('', flatIdx); subMesh('R', cliffIdx);
  }
  // the pit lids get the terrain's own patch layers (same noise, same textures) so they blend into the ground around them (25 Nov)
  const sd = t.seed ?? 1, lidLayers = []; /* 2 Dec: lids meeting rock-based cliff meshes jumped from snow to rock (find-texture-seams 1.0): give the lid the same rock show-through as the ground (1 - ground fade) */ { const RB2 = t.rock_blend || [26, 52]; lidLayers.push({ order: 0, tex: L.rock || "l10_cliff1.tga", fn: (x, y) => { const i = Math.max(0, Math.min(nx, Math.round((x + ex.x) / g))), j = Math.max(0, Math.min(ny, Math.round((y + ex.y) / g))); return Math.min(1 - (t.ground_min ?? 0), ss(RB2[0], RB2[1], rockSlope(i, j) + (t.rock_noise ?? 4) * fbm(x / 9, y / 9, sd + 21))); } }); } lidLayers.push({ order: 9, tex: L.mouth || 'l01-harddirt.tga', fn: (x, y) => { let w = 0; for (const mp of MOUTHS) w = Math.max(w, 1 - ss(6, 28, Math.hypot(x - mp[0], y - mp[1]))); return w; } });
  // 2 Dec s38: in accent2_mode 'worn' the lid samples the ground's own worn value (bilinear over the 4 m grid, ground factor divided out) - the old patch rule put 0.67 dirt on the lid beside 0 on the ground (seam 0.67 at the INF lid)
  const a2g = (i, j) => { const v = gridVertex(Math.max(0, Math.min(nx, i)), Math.max(0, Math.min(ny, j))); return v.a.ground > 0.01 ? v.a.accent2 / v.a.ground : 0; };
  if (L.accent2) lidLayers.push({ order: 2, tex: L.accent2, fn: t.accent2_mode === 'worn' ? (x, y) => { const fi = (x + ex.x) / g, fj = (y + ex.y) / g, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, w = fj - j; return (a2g(i, j) * (1 - u) + a2g(i + 1, j) * u) * (1 - w) + (a2g(i, j + 1) * (1 - u) + a2g(i + 1, j + 1) * u) * w; } : (x, y) => ss(-0.3, 0.7, fbm(x / 55, y / 55, sd + 41)) * 0.75 });
  if (L.accent3) lidLayers.push({ order: 3, tex: L.accent3, fn: (x, y) => ss(-0.2, 0.7, fbm(x / 28, y / 28, sd + 51)) * 0.6 });
  // 2 Dec (the owner photo: a hard-edged light square in front of the tunnel mouth): in accent_mode slope the ground gets the accent from its SLOPE (+0.12 patch), so the lid must use the same rule, not the patch rule
  if (L.road) lidLayers.push({ order: 10, tex: L.road, fn: (x, y) => roadW(d, x, y) });   // 2 Dec: the road crossing a lid ended in a hard edge at the lid
  if (L.accent) lidLayers.push({ order: 4, tex: L.accent, fn: (x, y) => { const p = ss(-0.25, 0.65, fbm(x / 40, y / 40, sd + 31)) * 0.8; if (t.accent_mode !== "slope") return p; const i = Math.max(0, Math.min(nx, Math.round((x + ex.x) / g))), j = Math.max(0, Math.min(ny, Math.round((y + ex.y) / g))); return Math.min(1, ss(...(t.accent_slope || [2, 60]), slopeSm(i, j)) * 0.95 + 0.12 * p); } });
  // Clip each lid triangle to the terrain triangles under it. Each resulting
  // triangle uses the same affine light field as the underlying terrain face.
  const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const clip = (poly, a, b) => {
    const keep = [];
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], dp = cross(a, b, p), dq = cross(a, b, q);
      if (dp >= 0) keep.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        keep.push(p.map((v, ax) => v + t * (q[ax] - v)));
      }
    }
    return keep;
  };
  const splitLid = (points) => {
    // Retain geometry where an outer lid extends beyond the heightfield.
    if (points.some(([x, y]) => x < X(0) || x > X(nx) || y < Y(0) || y > Y(ny))) {
      const light = points.map(([x, y]) => {
        const i = Math.max(0, Math.min(nx, Math.round((x - X(0)) / g)));
        const j = Math.max(0, Math.min(ny, Math.round((y - Y(0)) / g)));
        return gridVertex(i, j).light;
      });
      return [{ verts: points, light }];
    }
    const span = (axis, origin, count) => {
      const coords = points.map((p) => (p[axis] - origin) / g);
      return [Math.max(0, Math.floor(Math.min(...coords))), Math.min(count - 1, Math.floor(Math.max(...coords)))];
    };
    const [i0, i1] = span(0, X(0), nx), [j0, j1] = span(1, Y(0), ny);
    const pieces = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      for (const [a, b, c] of cellTriangles(i, j)) {
        const poly = clip(clip(clip(points, a.p, b.p), b.p, c.p), c.p, a.p);
        for (let k = 1; k + 1 < poly.length; k++) {
          const verts = [poly[0], poly[k], poly[k + 1]];
          if (cross(...verts) <= 1e-8) continue;
          const light = verts.map((p) => {
            const u = cross(b.p, c.p, p) / (g * g), v = cross(c.p, a.p, p) / (g * g);
            return a.light.map((l, ch) => u * l + v * b.light[ch] + (1 - u - v) * c.light[ch]);
          });
          pieces.push({ verts, light });
        }
      }
    }
    return pieces;
  };
  const surfaceWeights = ([x, y]) => {
    x = Math.max(X(0), Math.min(X(nx), x)); y = Math.max(Y(0), Math.min(Y(ny), y));
    const i = Math.min(nx - 1, Math.floor((x - X(0)) / g)), j = Math.min(ny - 1, Math.floor((y - Y(0)) / g));
    for (const [a, b, c] of cellTriangles(i, j)) {
      const u = cross(b.p, c.p, [x, y]) / (g * g), v = cross(c.p, a.p, [x, y]) / (g * g), w = 1 - u - v;
      if (Math.min(u, v, w) < -1e-6) continue;
      return Object.fromEntries(['ground', 'dirt', 'tib'].map(k => [k, u * a.a[k] + v * b.a[k] + w * c.a[k]]));
    }
    throw new Error(`no terrain blend sample at ${x},${y}`);
  };
  const tm = tunnelMeshes(d, GT, L.ground || 'l10_sandsmth.tga', { layers: lidLayers, splitLid, ...(soft ? { surfacePasses: verts => surfacePasses(verts, verts.map(surfaceWeights)) } : {}), /* ground light for vertical lid skirts */ lightAt: (x, y) => gridVertex(Math.max(0, Math.min(nx, Math.round((x - X(0)) / g))), Math.max(0, Math.min(ny, Math.round((y - Y(0)) / g)))).light });
  // 2 Dec s39 (the owner photos: thin dark dotted lines across flat snow by every tunnel): the lid's OUTER edge sat 3-12 cm above the ground (the 4 m ground triangle
  // straddling the edge already dips towards the cut under the lid), so a strip of vertical skirt showed as a line. Now every outer-edge lid vertex is DRAPED
  // onto the built ground surface (+1 cm), and the skirt top at that point follows it. Lid and ground share the same triangulation (splitLid), so the lid stays above the ground inside.
  const groundZ = (x, y) => { const i = Math.floor((x - X(0)) / g), j = Math.floor((y - Y(0)) / g); let best = null;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
      for (const [a, b, c] of cellTriangles(ii, jj)) { const A = cross(b.p, c.p, a.p); if (Math.abs(A) < 1e-9) continue; const u = cross(b.p, c.p, [x, y]) / A, v = cross(c.p, a.p, [x, y]) / A, w = 1 - u - v; if (u > -1e-5 && v > -1e-5 && w > -1e-5) { const z = u * a.p[2] + v * b.p[2] + w * c.p[2]; if (best == null || z > best) best = z; } } }
    return best; };
  if (t.lid_drape !== false) for (const m of tm) if (/LID/.test(m.name)) { const K = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2), ec = new Map(), flat = (tr) => Math.abs(cross(m.verts[tr[0]], m.verts[tr[1]], m.verts[tr[2]])) > 1e-6;
    for (const tr of m.tris) if (flat(tr)) for (let k = 0; k < 3; k++) { const ka = K(m.verts[tr[k]]), kb = K(m.verts[tr[(k + 1) % 3]]); if (ka === kb) continue; const e = ka < kb ? ka + '|' + kb : kb + '|' + ka; ec.set(e, (ec.get(e) || 0) + 1); }
    const edgeZ = new Map(); for (const [e, n] of ec) if (n === 1) for (const s of e.split('|')) if (!edgeZ.has(s)) { const [x, y] = s.split(',').map(Number), gz = groundZ(x, y); edgeZ.set(s, gz); }
    const topZ = new Map();
    for (const p of m.verts) { const k = K(p); if (edgeZ.has(k)) topZ.set(k, Math.max(topZ.get(k) ?? -Infinity, p[2])); }
    const tunnel = GT[Number(m.name.match(/^PW_TUN(\d+)/)[1])];
    m.verts.forEach((p, vi) => {
      const k = K(p), gz = edgeZ.get(k), lz = topZ.get(k);
      if (gz == null || p[2] < lz - 0.02) return; // Skirt bottom.
      const { s } = tunnel.proj(p[0], p[1]);
      if (Math.abs(s - tunnel.R) < 0.001 || Math.abs(s - (tunnel.L - tunnel.R)) < 0.001) return; // Keep the lid welded to the portal cap.
      const dz = lz - gz;
      if (dz > 0.015 && dz < 0.6) m.verts[vi] = [p[0], p[1], gz + 0.01];
    }); }
  out.push(...tm);
  return out;
}
const rw0 = (d, x, y) => roadW(d, x, y);
const roadNear = (d, x, y) => { let w = 0; for (const r of expand(d).roads) w = Math.max(w, 1 - ss(r.w / 2 + 4, r.w / 2 + 40, pathD([x, y], r.path))); return w; };   // 25 Nov: 1 on the road, 0 at 40 m from its edge
