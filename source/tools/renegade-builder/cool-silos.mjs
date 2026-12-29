// cool-silos.mjs (29 Dec 2026, the owner: "can we use this one, with the textures to match the war factory"): a Tiberium silo for each team: eight sides, ribbed
// plates and big windows by turns, on splayed concrete feet, with a pump house. Drawn here from nothing, so everybody may have it, and dressed in the pictures
// of the game's own buildings: GDI as the War Factory, Nod as the Airstrip and its Power Plant. One shape, two colours: both teams get exactly the same cover.
// TEAM_TWIN (finishes.mjs) puts the Nod one on Nod's side. In a built map it is a working building: silos.mjs gives it its name, health bar, lights and damage.
import { X, piece as P, each, PAIR } from './cool-draw.mjs';
import { mid } from './cool-works.mjs';
const T = (n) => n + '.tga', RAD = Math.PI / 180, WINDOW = T('ref_win4');
export const LIGHTS = { x: 8.32, ys: [-1.9, -0.1, 1.7, 3.5, 5.3], z: 1.5 };   // the running lights on the pump house, in the drawing's own metres
// corner radius and height: the sloping concrete, the ledge, the collar, then the dome
const WALL = [[6.2, -0.3], [5.45, 1.35]], COLLAR = [[5.2, 1.35], [5.12, 1.75]], DOME = [[4.95, 1.75], [4.6, 2.35], [3.15, 3.75], [2, 4.25]];
const corner = ([r, z], k) => [r * Math.cos((k * 45 - 22.5) * RAD), r * Math.sin((k * 45 - 22.5) * RAD), z], between = (p, q, u) => p.map((v, k) => v + (q[k] - v) * u);
// the pane of window j (0 to 3), h metres in front of the dome: silos.mjs hangs a dark one there when the silo is destroyed
export function pane(j, h) {
  const k = j * 2 + 1, p = [corner(DOME[1], k), corner(DOME[1], k + 1), corner(DOME[2], k + 1), corner(DOME[2], k)], a = k * 45 * RAD, n = [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.7];
  return [[0.05, 0.03], [0.95, 0.03], [0.93, 0.97], [0.07, 0.97]].map(([u, v]) => between(between(p[0], p[1], u), between(p[3], p[2], u), v).map((c, d) => c + n[d] * h));
}
const silo = ({ ribs, trim, collar, side, sideHigh, metal, badge }) => (t) => {
  const { b, tube, face, obox, note } = t, at = corner;
  const len = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])), mix = between;
  // a sheet with its picture upright: s metres to one picture, or fit = once over the height
  const plate = (tex, p, s = 2.5, fit = false) => { const w = len(p[0], p[1]), q = len(p[3], p[2]), h = len(p[0], p[3]), m = fit ? h : s, n = fit ? Math.max(1, Math.round(w / h)) / (w / m) : 1; face(tex, p, [[0, 0], [w / m * n, 0], [(w + q) / 2 / m * n, h / m], [(w - q) / 2 / m * n, h / m]]); };
  const belt = (tex, from, to, s, fit) => each(8, (k) => plate(tex, [at(from, k), at(from, k + 1), at(to, k + 1), at(to, k)], s, fit));
  belt(X.conc, WALL[0], WALL[1]); belt(X.conc, WALL[1], COLLAR[0]); belt(collar, COLLAR[0], COLLAR[1], 2.4, false); belt(metal, COLLAR[1], DOME[0]);
  for (let i = 1; i < DOME.length; i++) each(8, (k) => { const p = [at(DOME[i - 1], k), at(DOME[i - 1], k + 1), at(DOME[i], k + 1), at(DOME[i], k)]; plate(k % 2 && i < 3 ? metal : ribs, p, 1.7); });
  each(8, (k) => { const c = [at(DOME[3], k), at(DOME[3], k + 1), [0, 0, 4.4]]; face(ribs, c, c.map(([x, y]) => [x / 1.7, y / 1.7])); }); note([-4.4, 4.4, -4.4, 4.4], 0, 4.4);
  // the four windows: the game's own picture of Tiberium behind glass, in a frame that stands out
  each(4, (j) => { const up = pane(j, 0.14), low = pane(j, -0.02), w = [len(up[0], up[1]), len(up[3], up[2])], W = w[0] * 1.02;
    face(WINDOW, up, [[0.5 - w[0] / 2 / W, 0.385], [0.5 + w[0] / 2 / W, 0.385], [0.5 + w[1] / 2 / W, 0.99], [0.5 - w[1] / 2 / W, 0.99]]); each(4, (i) => plate(X.steel, [low[i], low[(i + 1) % 4], up[(i + 1) % 4], up[i]])); });
  // a coloured rib over every corner of the dome, a lid on top
  each(8, (k) => { for (let i = 1; i < DOME.length; i++) { const p = at(DOME[i - 1], k), q = at(DOME[i], k), d = q.map((v, j) => v - p[j]), l = Math.hypot(d[0], d[1]); obox(X.dark, mix(p, q, 0.5), [Math.hypot(l, d[2]) + 0.1, 0.22, 0.16], Math.atan2(d[1], d[0]), Math.atan2(d[2], l)); } });
  tube([0, 0, 4.25], [0, 0, 4.62], 0.95, metal, 8, 0.8); tube([0, 0, 4.6], [0, 0, 4.72], 0.6, trim, 8);
  // the splayed feet under the ribbed sides
  each(4, (q) => { const a = q * 90 * RAD, c = Math.cos(a), s = Math.sin(a), w = (x, y, z) => [x * c - y * s, x * s + y * c, z], lo = [w(4.6, -2.7, -0.3), w(6.05, -2.25, -0.3), w(6.05, 2.25, -0.3), w(4.6, 2.7, -0.3)], hi = [w(4.6, -2.1, 1.5), w(5.3, -1.85, 1.5), w(5.3, 1.85, 1.5), w(4.6, 2.1, 1.5)];
    each(3, (i) => plate(X.conc, [lo[i], lo[i + 1], hi[i + 1], hi[i]])); plate(X.conc, [hi[0], hi[1], hi[2], hi[3]]); const f = [lo[1], lo[2], hi[2], hi[1]], g = (u, v) => mix(mix(f[0], f[1], u), mix(f[3], f[2], u), v).map((e, d) => e + [c, s, 0.4][d] * 0.03);
    if (q) plate(trim, [g(0.04, 0.8), g(0.96, 0.8), g(0.96, 0.95), g(0.04, 0.95)], 1); note([Math.min(...lo.map((e) => e[0])), Math.max(...lo.map((e) => e[0])), Math.min(...lo.map((e) => e[1])), Math.max(...lo.map((e) => e[1]))], -0.3, 1.5); });
  // the pump house: sloping concrete ends, walls as the big buildings have them, a roof of ribbed plates in a dark frame
  const [x0, x1, y0, y1, h] = [5.7, 8.3, -4, 6.6, 1.85], E = 0.95, foot = 0.35, base = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [x, y, -0.3]), top = [[x0, y0 + E], [x1, y0 + E], [x1, y1 - E], [x0, y1 - E]].map(([x, y]) => [x, y, h]);
  const cut = (i, z) => mix(base[i], top[i], (z + 0.3) / (h + 0.3)), ring4 = (z) => [0, 1, 2, 3].map((i) => cut(i, z)), m0 = ring4(foot);
  each(4, (i) => { const j = (i + 1) % 4; plate(X.conc, [base[i], base[j], m0[j], m0[i]]); if (i % 2) { const p = [m0[i], m0[j], top[j], top[i]], n = 6, [v0, v1] = sideHigh; each(n, (k) => { const q = [mix(p[0], p[1], k / n), mix(p[0], p[1], (k + 1) / n), mix(p[3], p[2], (k + 1) / n), mix(p[3], p[2], k / n)]; face(side, q, [[0, v0], [1, v0], [1, v1], [0, v1]]); }); } else plate(X.conc, [m0[i], m0[j], top[j], top[i]]); });
  plate(X.dark, top); note([x0, x1, y0 + 0.4, y1 - 0.4], -0.3, h);
  each(3, (k) => { const w = (y1 - y0 - 2 * E) / 3, y = y0 + E + k * w; b(x0 + 0.18, x1 - 0.18, y + 0.14, y + w - 0.14, h - 0.05, h + 0.1, X.dark, ribs); });
  // the badge of the team on both sloping ends
  for (const [i, j, s] of [[0, 1, -1], [2, 3, 1]]) { const p = [base[i], base[j], top[j], top[i]], g = (u, v, d) => mix(mix(p[0], p[1], u), mix(p[3], p[2], u), v).map((e, k) => e + [0, s * 0.9, 0.42][k] * d), q = [[0.24, 0.24], [0.76, 0.24], [0.76, 0.86], [0.24, 0.86]]; const f = q.map(([u, v]) => g(u, v, 0.05)), r = q.map(([u, v]) => g(u, v, 0)); face(badge, f, [[0, 0], [1, 0], [1, 1], [0, 1]]); each(4, (k) => plate(X.dark, [r[k], r[(k + 1) % 4], f[(k + 1) % 4], f[k]])); }
  for (const y of LIGHTS.ys) b(x1 - 0.06, x1 + 0.02, y - 0.27, y + 0.27, LIGHTS.z - 0.18, LIGHTS.z + 0.18, X.steel);
  // two bright pipes from the pump house into the dome
  for (const [d, z] of [[0, 0.75], [0.55, 1.05]]) { const w = [[x0 + 0.3, 4.55 + d, z], [4.3 + d * 0.5, 4.55 + d, z], [3.1 + d * 0.5, 3.35 + d, z]]; for (let i = 1; i < 3; i++) tube(w[i - 1], w[i], 0.2, X.pipe, 9); tube([x0 - 0.16, 4.55 + d, z], [x0 + 0.05, 4.55 + d, z], 0.29, trim, 9); }
};
// the dome stands this far from the middle, because of the pump house beside it
export const SILO_MID = [-1.12, 0];
const M = (title, use, draw) => mid(...SILO_MID, P(title, use, draw));
export const SILOS = {
  'rl-tibsilo': M('Tiberium silo of GDI', 'beside the Refinery: it keeps the Tiberium the harvester brings', silo({ ribs: T('gdi_slt'), trim: X.gold, collar: X.yellow, side: T('gdi_base'), sideHigh: [0, 0.62], metal: T('gd_metl'), badge: T('ref_gdilogo') })),
  'rl-tibsilonod': M('Tiberium silo of Nod', 'beside the Refinery: it keeps the Tiberium the harvester brings', silo({ ribs: X.red, trim: X.paint, collar: X.paint, side: T('pwr_base'), sideHigh: [0, 0.7], metal: T('gd_metl'), badge: T('ref_nodlogo') })),
};
const GREEN = [0.35, 1, 0.3];
export const SILO_GLOW = { effects: {}, lamps: Object.fromEntries(Object.keys(SILOS).map((n) => [n, { x: -5, y: -5, z: 2.6, reach: 9, colour: GREEN }])) };
