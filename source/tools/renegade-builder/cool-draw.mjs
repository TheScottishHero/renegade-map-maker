// cool-draw.mjs (27 Dec 2026, the owner: "make 100 more"): the drawing tools of the hundred objects in cool-army, cool-works, cool-town and cool-wonders.
// piece(title, use, draw): draw gets the plain tools (b = block, tube, board, lamp, face) and the ones made here. Rules: middle at 0,0, front towards -y,
// long side along x, foot 0.3 m in the ground, nothing longer than 12.5 m, names of 15 letters at most, only pictures the game has.
const T = (n) => n + '.tga';
export const X = {
  conc: T('ref_cemnt'), clean: T('cht_conc'), stained: T('l02_tunwall'), grey: T('cht_grystn'), tan: T('l05_stone04'), rough: T('l05_stone02'), stone: T('l05_stone05'), wood: T('l03_wood01'), plank: T('l01-woodplanks'), deck: T('l05_wood01'), box: T('l01-woodbox'), oak: T('cht_oak'), bark: T('bark_pine'),
  steel: T('cht_steel_5'), light: T('cht_steel_1'), plate: T('shp_bigpipe'), dark: T('l01-metal-dark'), beam: T('pwr_mtl_beam01'), pipe: T('ref_pipe'), tread: T('shp_bplat'), vent: T('pwr_vent'), grille: T('lv8_vent01'), panel: T('com_wall_pipes'), slate: T('lv8_lab4'), lab: T('lv8_xlab'), army: T('ref_glass'), alien: T('l10_alienmtl'),
  warn: T('lv8_wrng'), stripe: T('stp_arrow'), yellow: T('gdi_trim'), red: T('ref_red'), paint: T('pwr_red'), gold: T('gdi_gold'), glass: T('pwr_emisv_light01'), window: T('lv8_bglas'), pane: T('lv8_bglas') + '*', wade: T('l05_creek') + '*~', desk: T('pwr_con-panel01'), map: T('com_holo'), signs: T('dsp_signs'),
  canvas: T('l10_sandsmth'), hay: T('l01-bail5'), roof: T('l01-shingle'), shake: T('l05_shng01'), snow: T('l02_snow'), coal: T('cc_lavarck'), moss: T('l03_mossrock'), brick: T('l01-brick'), cobble: T('l05_cbble01'), sand: T('l10_wall1'), relief: T('lv8_wall3'), ruin: T('lv8_ruinwall2'), sphinx: T('lv8_spnx'), trim: T('lv8_trim'), figure: T('lv8_stat2'), star: T('l05_cathceil'), tile: T('cht_tile01'),
  water: T('l05_creek'), goo: T('ref_win4'), hot: T('19_lava1'), gate: T('bluetibeffect') + '=~', crystal: T('l03_tibcrys'), tyre: T('v_tire_heavy2'),
};
const PI2 = Math.PI * 2, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ring = (r, k, n, z = 0, x = 0, y = 0, turn = 0) => [x + r * Math.cos(PI2 * k / n + turn), y + r * Math.sin(PI2 * k / n + turn), z];
export const each = (n, f) => { for (let k = 0; k < n; k++) f(k); };
export const fewSides = (n, r) => Math.min(n, r < 0.06 ? 5 : r < 0.12 ? 6 : r < 0.22 ? 8 : r < 0.36 ? 10 : n);   // what is small needs few sides: nobody counts the corners of a cup
export const PAIR = [-1, 1], FOUR = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
function kit(t) {
  const { b, tube, face, note } = t;
  const two = (tex, p, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const w = uv.slice(0, p.length); for (let k = 1; k + 1 < p.length; k++) { const i = [0, k, k + 1]; face(tex, i.map((q) => p[q]), i.map((q) => w[q])); i.reverse(); face(tex, i.map((q) => p[q]), i.map((q) => w[q])); } };   // in triangles: a bent sheet must fold the same way on both sides
  // a block turned by yaw (round z) and tilt (nose up), middle at c
  const obox = (tex, c, size, yaw = 0, tilt = 0, roll = 0) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), u = [cy * ct, sy * ct, st], v0 = [-sy, cy, 0], w0 = cross(u, v0), cr = Math.cos(roll), sr = Math.sin(roll), v = v0.map((q, i) => q * cr + w0[i] * sr), w = cross(u, v), A = [u, v, w], h = size.map((q) => q / 2), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, k = (i + 2) % 3; for (const s of PAIR) { const p = [[-s, -1], [s, -1], [s, 1], [-s, 1]].map(([p1, p2]) => c.map((q, d) => q + s * h[i] * A[i][d] + p1 * h[j] * A[j][d] + p2 * h[k] * A[k][d])), uw = size[j] / 2.5, vw = size[k] / 2.5; for (const q of p) for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], q[d]); hi[d] = Math.max(hi[d], q[d]); } face(tex, i === 1 ? [p[3], p[0], p[1], p[2]] : p, i === 1 ? [[0, 0], [vw, 0], [vw, uw], [0, uw]].map((q) => q) : [[0, 0], [uw, 0], [uw, vw], [0, vw]]); } }
    note([lo[0], hi[0], lo[1], hi[1]], lo[2], hi[2]);
  };
  // a ball, or its upper part (from = 0 for a dome, -1 for a whole ball); s stretches it
  const ball = (tex, x, y, z, r, { n = 12, m = 6, from = -1, s = [1, 1, 1] } = {}) => {
    if (r < 0.1) { n = Math.min(n, 5); m = Math.min(m, 3); } else if (r < 0.22) { n = Math.min(n, 7); m = Math.min(m, 4); } else if (r < 0.45) { n = Math.min(n, 9); m = Math.min(m, 5); }   // small balls, few sides
    const at = (k, q) => { const a = from === -1 ? -Math.PI / 2 + Math.PI * q / m : Math.PI / 2 * q / m, c = Math.cos(a); return [x + s[0] * r * c * Math.cos(PI2 * (k % n) / n), y + s[1] * r * c * Math.sin(PI2 * (k % n) / n), z + s[2] * r * Math.sin(a)]; };
    each(m, (q) => each(n, (k) => { const p = [at(k, q), at(k + 1, q), at(k + 1, q + 1), at(k, q + 1)], w = [[k / 3, q / 3], [(k + 1) / 3, q / 3], [(k + 1) / 3, (q + 1) / 3], [k / 3, (q + 1) / 3]], top = q === m - 1, bot = from === -1 && q === 0; if (top) face(tex, p.slice(0, 3), w.slice(0, 3)); else if (bot) face(tex, [p[0], p[2], p[3]], [w[0], w[2], w[3]]); else face(tex, p, w); }));
    if (from !== -1) each(n, (k) => face(tex, [[x, y, z], at(k + 1, 0), at(k, 0)], [[0, 0], [0.3, 0], [0, 0.3]])); note([x - r * s[0] * 0.85, x + r * s[0] * 0.85, y - r * s[1] * 0.85, y + r * s[1] * 0.85], from === -1 ? z - r * s[2] : z, z + r * s[2]);
  };
  // a wheel sinks a little into soft ground, so that nothing shows below it on a slope
  const wheel = (x, y, z, r, w = 0.35) => tube([x, y - w / 2, z - 0.1], [x, y + w / 2, z - 0.1], r, X.tyre, 10);
  const wheels = (xs, y, r, w = 0.35, z = r - 0.04) => { for (const x of xs) for (const s of PAIR) wheel(x, s * y, z, r, w); };
  // a roof with its ridge along x, closed underneath
  const gable = (tex, x0, x1, y0, y1, z, h, end = tex) => { const m = (y0 + y1) / 2, l = (x1 - x0) / 2.5, w = Math.hypot(m - y0, h) / 2.5; face(tex, [[x0, y0, z], [x1, y0, z], [x1, m, z + h], [x0, m, z + h]], [[0, 0], [l, 0], [l, w], [0, w]]); face(tex, [[x1, y1, z], [x0, y1, z], [x0, m, z + h], [x1, m, z + h]], [[0, 0], [l, 0], [l, w], [0, w]]);
    face(end, [[x0, y1, z], [x0, y0, z], [x0, m, z + h]], [[0, 0], [1, 0], [0.5, 0.6]]); face(end, [[x1, y0, z], [x1, y1, z], [x1, m, z + h]], [[0, 0], [1, 0], [0.5, 0.6]]); face(end, [[x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]], [[0, 0], [1, 0], [1, l], [0, l]]); note([x0, x1, y0, y1], z, z + h); };
  // a square shaft that grows narrower, faces to front, back and sides, open below, closed on top
  const taper = (tex, x, y, z0, z1, w0, w1, d0 = w0, d1 = w1) => { const p = (k, w, d, z) => [x + FOUR[k % 4][0] * w, y + FOUR[k % 4][1] * d, z]; each(4, (k) => face(tex, [p(k, w0, d0, z0), p(k + 1, w0, d0, z0), p(k + 1, w1, d1, z1), p(k, w1, d1, z1)], [[0, 0], [w0 * 0.8, 0], [w0 * 0.8, (z1 - z0) / 2.5], [0, (z1 - z0) / 2.5]])); face(tex, [0, 1, 2, 3].map((k) => p(k, w1, d1, z1)), [[0, 0], [w1, 0], [w1, d1], [0, d1]]); note([x - w0, x + w0, y - d0, y + d0], z0, z1); };
  // an upright glowing skin: only the bright part of the picture
  const glow = (x, y, r, z0, z1, hot = false, n = 12) => { const uv = hot ? [[0.46, 0.58], [0.6, 0.58], [0.6, 0.68], [0.46, 0.68]] : [[0.36, 0.6], [0.64, 0.6], [0.6, 0.8], [0.4, 0.8]]; each(n, (k) => face(hot ? X.hot : X.goo, [ring(r, k, n, z0, x, y), ring(r, k + 1, n, z0, x, y), ring(r, k + 1, n, z1, x, y), ring(r, k, n, z1, x, y)], uv)); };
  const pool = (tex, x, y, z, r, n = 14, s = 2.5) => each(n, (k) => { const c = [[x, y, z], ring(r, k, n, z, x, y), ring(r, k + 1, n, z, x, y)]; face(tex, c, tex === X.hot || tex === X.goo ? [[0.53, 0.63], [0.58, 0.61], [0.58, 0.66]].map(([a, c2]) => (tex === X.goo ? [a - 0.03, c2 + 0.07] : [a, c2])) : c.map((p) => [p[0] / s, p[1] / s])); });
  // a cab with windows and lamps, nose at x0 towards -x
  const cab = (tex, x0, x1, w, z0, z1) => { b(x0, x1, -w, w, z0, z1, tex); const h = z1 - z0, a = z0 + h * 0.5, c = z1 - h * 0.1; b(x0 - 0.04, x0, -w * 0.85, w * 0.85, a, c, X.window); for (const s of PAIR) { const y = s < 0 ? [-w - 0.04, -w] : [w, w + 0.04]; b(x0 + 0.25, x1 - 0.25, ...y, a, c, X.window); b(x0 - 0.08, x0, ...(s < 0 ? [-w * 0.9, -w * 0.6] : [w * 0.6, w * 0.9]), z0 + h * 0.12, z0 + h * 0.27, X.glass); } b(x0 - 0.12, x0, -w, w, z0 - 0.12, z0 + 0.08, X.dark); };
  const lorry = (tex, len = 6.4) => { const h = len / 2; b(-h, h, -0.8, 0.8, 0.55, 0.85, X.dark); wheels([-h + 0.95, h - 1.9, h - 0.75], 0.88, 0.5); cab(tex, -h, -h + 1.8, 1.05, 0.85, 2.45); return h; };
  const legs = (x, y, z, tex = X.beam, r = 0.08) => { for (const [a, c] of FOUR) tube([a * x, c * y, -0.3], [a * x, c * y, z], r, tex, 6); };
  const rope = (p, q, r = 0.03) => tube(p, q, r, X.dark, 4);
  return { ...t, two, obox, ball, wheel, wheels, gable, taper, glow, pool, cab, lorry, legs, rope };
}
export const piece = (title, use, draw) => ({ title, use, draw: (t) => draw(kit(t)) });
