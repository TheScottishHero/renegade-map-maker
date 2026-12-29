// finishes.mjs (27 Dec 2026, the owner: "make 1000"): every built object also in versions that fit the land it stands in. The name says which:
//   rl-car  as it is      rs-car  snow lies on it      rd-car  desert sand lies on it      rm-car  moss has grown on it      rb-car  burnt out
// Same size, same foot, same solid parts as the rl- object, so a layout does not change. dressFor() gives the outdoor objects of a map their version.
const T = (n) => n + '.tga', V = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
export const FINISHES = { s: 'under snow', d: 'dusty with desert sand', m: 'grown over with moss', b: 'burnt out' };
export const baseName = (n) => (typeof n === 'string' ? n.toLowerCase().replace(/^r[sdmb]-/, 'rl-') : n);
const LAYER = { s: T('l02_snow'), d: T('l10_sandsmth'), m: T('l03_mossrock') };
// light, liquid, fire and crystal stay bare, and so does what is already covered
const BARE = new Set(['pwr_emisv_light01', 'ref_win4', '19_lava1', 'l05_creek', 'l03_tibcrys', 'l02_snow', 'com_holo', 'pwr_red_', 'ref_win1'].map(T));
const STONE = /ref_cemnt|cht_conc|l02_tunwall|cht_grystn|l05_stone|l01-brick|l05_cbble|lv8_conc|l10_wall|lv8_ruin|lv8_wall|lv8_trim|cht_hzbrk|cc_lavarck/, METAL = /steel|metal|metlside|mtl|pipe|bplat|vent|gdi_|lv8_lab|lv8_xlab|hpad/;
const charred = (t) => (STONE.test(t) ? t : /emisv|bglas|dsp_signs|con-panel|com_/.test(t) ? T('l01-metal-dark') : METAL.test(t) ? T('l01-metal-dark') : T('cc_lavarck'));
const normal = (c) => { const n = [0, 0, 0]; c.forEach((p, i) => { const q = c[(i + 1) % c.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); }); const l = Math.hypot(...n); return { up: l ? n[2] / l : 0, area: l / 2 }; };
// is there something of the object above this point?
const covered = (p, all, own) => all.some((f) => { if (f === own || f.hi <= p[2] + 0.1) return false; for (let k = 1; k + 1 < f.c.length; k++) { const [a, b, c] = [f.c[0], f.c[k], f.c[k + 1]], u = V(a, b), v = V(a, c), det = u[0] * v[1] - u[1] * v[0]; if (Math.abs(det) < 1e-7) continue; const w = [p[0] - a[0], p[1] - a[1]], s = (w[0] * v[1] - w[1] * v[0]) / det, t = (u[0] * w[1] - u[1] * w[0]) / det; if (s >= 0 && t >= 0 && s + t <= 1 && a[2] + s * u[2] + t * v[2] > p[2] + 0.1) return true; } return false; });
export function finished(draw, how) {
  return (s) => {
    const all = []; draw({ ...s, face: (tex, c, uv, ...more) => all.push({ tex, c, uv, more, hi: Math.max(...c.map((p) => p[2])) }) });
    for (const f of all) s.face(how === 'b' ? charred(f.tex) : f.tex, f.c, f.uv, ...f.more);
    if (!LAYER[how]) return;
    const thick = how === 's' ? 0.09 : 0.035, key = (p) => p.map((v) => Math.round(v * 200)).join(), top = [];
    for (const f of all) { const { up, area } = normal(f.c); if (up < 0.55 || area < 0.03 || BARE.has(f.tex) || Math.min(...f.c.map((p) => p[2])) < 0.2) continue; const m = [0, 1, 2].map((i) => f.c.reduce((q, p) => q + p[i], 0) / f.c.length); if (!covered(m, all, f)) top.push(f); }
    const edges = new Map(); for (const f of top) f.c.forEach((p, i) => { const q = f.c[(i + 1) % f.c.length], k = [key(p), key(q)].sort().join('|'); edges.set(k, (edges.get(k) ?? 0) + 1); });
    for (const f of top) { const up = f.c.map((p) => [p[0], p[1], p[2] + thick]); s.face(LAYER[how], up, up.map((p) => [p[0] / 2.5, p[1] / 2.5]));
      f.c.forEach((p, i) => { const j = (i + 1) % f.c.length, q = f.c[j]; if (key(p) === key(q) || edges.get([key(p), key(q)].sort().join('|')) > 1) return; const l = Math.hypot(...V(p, q)) / 2.5; s.face(LAYER[how], [p, q, up[j], up[i]], [[0, 0], [l, 0], [l, 0.04], [0, 0.04]]); }); }
  };
}
// a silo is a base building: like the others it keeps its team colours in sand and snow (29 Dec: sand hid the gold and the red)
// tunnel fronts and flat yards have their own look; a rail with lamps must stay readable
export const canChange = (n) => /^rl-/.test(n) && !/^rl-((conc|brick|timb|blast|rock)-\d+|tibsilo|tibsilonod|telepad|tankgate|apron|tarmac|bay|paved|lightrail|bollards|icespires|igloo|snowpole)$/.test(n);
// stone does not burn: an object that is mostly stone has no burnt version
export function burns(draw) { let all = 0, stone = 0; draw({ face: (tex, c) => { const { area } = normal(c); all += area; if (STONE.test(tex)) stone += area; } }); return stone < all * 0.6; }
// moss grows on what has stood there for years, not on a lorry in use
const OLD = /arch|ruin|chimney|well|trough|log|plank|wood|boat|fence|gabion|teeth|stack|lookout|barricade|monument|windmill|cart|headframe|coop|-silo|cemsilo|pipes|obelisk|stone|column|totem|altar|sarcoph|wreck|stump|tree|barn|chapel|cannon|dovecote|waterwheel|jetty|bridge|plough|catapult|ballista|pillbox|hatch|pyramid/;
// what each team has in its own colours: a layout holds one name on both sides (so that pairs are found), and when it is finished Nod, in the east, gets its own.
// Both have the same size and the same solid parts, or one team has the better cover
export const TEAM_TWIN = { tibsilo: 'tibsilonod' };
export function teamLook(design) { let n = 0; for (const m of design.extra_models ?? []) { const own = m.at?.[0] > 0 && TEAM_TWIN[String(m.model).replace(/^r[lsdmb]-/, '')]; if (own) { m.model = m.model.slice(0, 3) + own; n++; } } return n; }
// outdoors only (under = inside a tunnel or a room). Snow covers everything in a snow map; sand and moss come on some, the same on both sides of the map
const SHARE = { snow: ['s', 1], desert: ['d', 0.6], grass: ['m', 0.6], village: ['m', 0.5] };
// hot(name): what burns or glows with heat melts its snow and is no old thing with sand on it (27 Dec: sand lay on a glowing meteorite)
export function dressFor(design, look, hot = () => false) {
  const [how, share] = SHARE[look] ?? []; if (!how) return 0; let n = 0;
  for (const m of design.extra_models ?? []) { if (!m.real || m.under !== undefined || !m.at || !canChange(m.model) || hot(m.model) || (how === 'm' && !OLD.test(m.model))) continue; const x = Math.round(Math.abs(m.at[0])), y = Math.round(m.at[1]); if (((x * 73 + y * 151 + m.model.length * 37) % 100 + 100) % 100 >= share * 100) continue; m.model = m.model.replace(/^rl-/, 'r' + how + '-'); n++; }
  return n;
}
