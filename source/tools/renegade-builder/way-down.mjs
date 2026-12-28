// way-down.mjs (27 Dec 2026, the owner: "see if there's any better way to build tunnels into the ground than it being open and left unfinished").
// A way into the ground was a slot with a grass edge. Now it is something somebody built:
//   for people    a small house over the ramp: walls, a roof that slopes down with the way, a framed doorway with a lamp over it
//   for tanks     stays open, with a thick wall and a pale cap round the edge, end posts, lamp posts, and a framed portal where the roof begins
//   sunken court  the same wall round its edge
// Every measure comes from the hall itself, so any ramp of any map gets it. The clear way through is never made narrower than 12 cm.
import { floorOf } from './cave-dress.mjs';
const CONCRETE = { wall: 'ref_cemnt.tga', cap: 'lv8_conc.tga', roof: 'lv8_conc.tga', frame: 'lv8_conc.tga', rib: 'ref_cemnt.tga', stripe: 'stp_arrow.tga' }, STEEL = { ...CONCRETE, roof: 'metlside.tga', rib: 'pwr_mtl_beam01.tga' };
export const FINISH = {
  road: CONCRETE, military: CONCRETE, tiberium: CONCRETE, service: STEEL, steel: STEEL,
  brickwork: { wall: 'cht_grystn.tga', cap: 'l05_stone02.tga', roof: 'metlside.tga', frame: 'l05_stone02.tga', rib: 'l05_stone02.tga' },
  highway: CONCRETE, ice: STEEL, vault: { wall: 'cht_grystn.tga', cap: 'l05_stone01.tga', roof: 'metlside.tga', frame: 'l05_stone01.tga', rib: 'l05_stone01.tga' },
  mine: { wall: 'cht_grystn.tga', cap: 'l03_wood01.tga', roof: 'metlside.tga', frame: 'l03_wood01.tga', rib: 'l03_wood01.tga' },
  timber: { wall: 'l01-woodplanks.tga', cap: 'l03_wood01.tga', roof: 'metlside.tga', frame: 'l03_wood01.tga', rib: 'l03_wood01.tga' },
};
const LOCAL = { village: 'timber', 'hill-village': 'timber', 'old-town': 'brickwork', town: 'brickwork', oldtown: 'brickwork' };   // a plain foot passage takes the look of the place
const GLASS = 'pwr_emisv_light01.tga', DARK = 'l01-metal-dark.tga', IN = 0.06, THICK = 0.36, KNEE = 0.8, HOUSE_WIDE = 6.5, HOUSE_LONG = 24;
export const DOOR = 3.1;   // the clear height of the doorway
const inside = (c, x, y, g = 0) => x > c.min[0] - g && x < c.max[0] + g && y > c.min[1] - g && y < c.max[1] + g;

// the wall of a finished way, for the lining of the pit under it as well: one stone from top to bottom (28 Dec, the owner: "no idea what's going on with all the walls and textures")
export const wallOf = (c) => (FINISH[c.dress] ?? CONCRETE).wall;
export const wallPer = 3;
// what every open hall gets, worked out without drawing: also used by the checks
export function wayPlan(caves, ground) {
  return caves.filter((c) => c.open && !c.cliff && c.max[0] - c.min[0] > 1).map((c) => {
    const a = c.axis === 'y' ? 1 : 0, z = c.z ?? [0, 0], slope = Math.abs(z[0] - z[1]) > 0.5, up = z[0] >= z[1], long = slope ? a : c.max[0] - c.min[0] >= c.max[1] - c.min[1] ? 0 : 1;
    const len = c.max[long] - c.min[long], w = (c.max[1 - long] - c.min[1 - long]) / 2, mid = (c.max[1 - long] + c.min[1 - long]) / 2, from = up ? c.min[long] : c.max[long], dir = up ? 1 : -1;
    const at = (s, t) => { const q = [0, 0]; q[long] = from + dir * s; q[1 - long] = mid + t; return q; }, floor = (s) => { const q = at(Math.max(0, Math.min(len, s)), 0); return floorOf(c, ...q); }, land = (s, t) => ground(...at(s, t));
    const edge = (s) => Math.max(...[-1, 1].flatMap((k) => [0.1, 0.8].map((g) => land(s, k * (w + g))))), low = caves.find((o) => o !== c && !o.open && inside(o, ...at(len + 0.5, 0)));
    const samples = Array.from({ length: 9 }, (_, i) => edge(len * i / 8)), range = Math.max(...samples) - Math.min(...samples), top = Math.max(land(-0.5, 0), floor(0));
    let kind = slope ? 'ramp' : 'court'; if (slope && low && 2 * w <= HOUSE_WIDE && len <= HOUSE_LONG && range < 2.5 && Math.abs(floor(0) - land(-0.5, 0)) < 0.6) kind = 'house';
    if (range > 6 || Math.min(...z) > -1.2) kind = 'none';
    let end = Math.max(edge(len) + 1.3, floor(len) + (low?.h ?? 3.6) + 0.3); const high = top + DOOR + 0.75; for (let s = 1; s < len; s++) end = Math.max(end, high + (edge(s) + 1 - high) * len / s);
    return { c, kind, long, len, w, at, floor, land, edge, low, top, dir, roof: (s) => high + (Math.min(end, high) - high) * Math.max(0, Math.min(1, s / len)) };
  }).filter((p) => p.kind !== 'none');
}

export function finishWays(caves, { add, ground, snow = null, theme = '' }) {
  for (const p of wayPlan(caves, ground)) {
    const { c, kind, len, w, at, floor, land, edge, low, top, roof, long } = p, F = FINISH[c.dress === 'military' && kind === 'house' ? LOCAL[theme] ?? c.dress : c.dress] ?? CONCRETE;
    // a block between two outlines: four points of (s, t, z) below, four above, in the same order round
    const block = (A, B, tex, { group = 'CD', lit = () => 0.95, per = 3, upper = tex, under = true, fit = false, swept = false } = {}) => {
      const V = [...A, ...B].map(([s, t, z]) => [...at(s, t), z].map((v) => +v.toFixed(3))), m = [0, 1, 2].map((k) => V.reduce((q, v) => q + v[k], 0) / 8);
      const side = (ix, tx, crown) => {
        const q = ix.map((i) => V[i]), o = [0, 1, 2].map((k) => q.reduce((r, v) => r + v[k], 0) / 4 - m[k]), e1 = [0, 1, 2].map((k) => q[1][k] - q[0][k]), e2 = [0, 1, 2].map((k) => q[3][k] - q[0][k]);
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = n.map((v) => -v);
        const f = n.map(Math.abs), uv = (v) => { if (fit) return [[0, 0], [1, 0], [1, 1], [0, 1]][q.indexOf(v)] ?? [0, 0]; return f[2] > f[0] && f[2] > f[1] ? [v[long] / per, v[1 - long] / per] : [(f[0] > f[1] ? v[1] : v[0]) / per, v[2] / per]; };
        const passes = [{ tex: tx, uv }, ...(crown && snow ? [{ tex: snow, uv: (v) => [v[0] / 8, v[1] / 8], a: () => 0.88 }] : [])];
        add(group, passes, [q[0], q[1], q[2]], n, lit); add(group, passes, [q[0], q[2], q[3]], n, lit);
      };
      for (let i = 0; i < 4; i++) side([i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i], tex); side([4, 5, 6, 7], upper, !swept); if (under) side([3, 2, 1, 0], tex);
    };
    const box = (s0, s1, t0, t1, lo, hi, tex, more) => { const L = typeof lo === 'function' ? lo : () => lo, H = typeof hi === 'function' ? hi : () => hi, o = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]]; block(o.map(([s, t]) => [s, t, L(s)]), o.map(([s, t]) => [s, t, H(s)]), tex, more); };
    const steps = (a, b, want = 2) => { const n = Math.max(1, Math.round((b - a) / want)); return Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); };
    // the foot of a wall follows the ground without steps
    const foot = (t) => (s) => { let m = 1e9; for (let g = -2; g <= 2; g += 1) m = Math.min(m, land(s + g, t), land(s + g, t + Math.sign(t) * 0.6)); return m - 0.5; }, deep = (s0, s1, t) => Math.min(foot(t)(s0), foot(t)(s1));
    const lamp = (s, t, z, out) => { box(s - 0.16, s + 0.16, t - 0.34, t + 0.34, z - 0.16, z + 0.18, DARK); box(...(out < 0 ? [s - 0.22, s - 0.16] : [s + 0.16, s + 0.22]), t - 0.27, t + 0.27, z - 0.1, z + 0.12, GLASS, { group: 'CL', lit: () => 1, fit: true }); };

    if (kind === 'house') {
      for (const k of [-1, 1]) for (const [a, b] of steps(0, len)) {
        box(a, b, k * (w - IN), k * (w + THICK), foot(k * w), roof, F.wall);
        if (a > 0.1) box(a - 0.14, a + 0.14, k * (w + THICK - 0.02), k * (w + THICK + 0.16), deep(a, b, k * w), (s) => roof(s) - 0.05, F.rib);
      }
      const back = Math.min(deep(len, len, w), deep(len, len, -w), land(len + 0.4, 0) - 0.55, floor(len) + (low.h ?? 3.6) + 0.05); box(len - IN, len + THICK, -w - THICK, w + THICK, back, roof(len), F.wall);
      // a roof with an eave, in lengths; under it a dark edge
      for (const [a, b] of steps(-0.75, len + 0.75, 3)) { const r = (s) => roof(0) + (roof(len) - roof(0)) * s / len; box(a, b, -w - 0.7, w + 0.7, r, (s) => r(s) + 0.16, F.cap, { upper: F.roof }); }
      // the doorway: two posts, a beam, a stripe, a lamp, a step. 28 Dec: the step rises with the ground in front and is swept: with snow on it only its edge showed, as a dark line
      const stepTop = (s) => s > 0 ? top + 0.05 : Math.max(top, ...[-1, -0.5, 0, 0.5, 1].map((k) => land(s, k * (w + 0.5)))) + 0.05;
      for (const k of [-1, 1]) box(-0.34, 0.12, k * (w - IN - 0.05), k * (w + THICK + 0.12), top - 0.55, top + DOOR + 0.05, F.frame);
      box(-0.34, 0.12, -w - THICK - 0.12, w + THICK + 0.12, top + DOOR, roof(0) - 0.02, F.frame); if (F.stripe) box(-0.38, -0.34, -w, w, top + DOOR + 0.06, top + DOOR + 0.32, F.stripe, { per: 1.2 });
      lamp(-0.5, 0, top + DOOR + 0.48, -1); box(-1.7, 0.02, -w - 0.5, w + 0.5, top - 0.5, stepTop, F.cap, { swept: true });
      // two lamps on the walls inside, so the way down is seen
      for (const [f, k] of [[0.38, 1], [0.78, -1]]) { const s = len * f, t = k * (w - IN), z = floor(s) + 2.4; box(s - 0.3, s + 0.3, t - k * 0.16, t, z - 0.14, z + 0.14, DARK); box(s - 0.24, s + 0.24, t - k * 0.2, t - k * 0.16, z - 0.08, z + 0.08, GLASS, { group: 'CL', lit: () => 1, fit: true }); }
      continue;
    }
    // the wall round an open edge: its top runs level with the ground beside it, smoothed, and never dips below knee height
    const taken = (s, t) => { const q = at(s, t); return caves.some((o) => o !== c && o.open && inside(o, ...q)); }, need = (s, t) => land(s, t) - floor(s) > 0.45 && !taken(s, t);
    const crest = (s, t) => { let m = -1e9; for (let g = -2; g <= 2; g += 1) m = Math.max(m, land(s + g, t), land(s + g, t + Math.sign(t) * 0.6)); return m + KNEE; };
    for (const k of [-1, 1]) {
      let first = null, last = null, n = 0;
      for (const [a, b] of steps(0, len)) {
        if (!need((a + b) / 2, k * (w + 0.4)) && !(kind === 'ramp' && a < 3 && !taken((a + b) / 2, k * (w + 0.4)))) continue; const H = (s) => crest(s, k * (w + 0.1));
        box(a, b, k * (w - IN), k * (w + THICK), foot(k * w), H, F.wall); box(a, b, k * (w - IN - 0.05), k * (w + THICK + 0.1), H, (s) => H(s) + 0.14, F.cap); first ??= a; last = b;
        if (n++ % 4 === 2) { const z = H(a) + 0.14; box(a - 0.06, a + 0.06, k * (w + 0.09), k * (w + 0.21), z, z + 1.9, DARK); lamp(a, k * (w + 0.3), z + 1.95, -1); }
      }
      if (first !== null) for (const s of [first, last]) if (!(s === last && low)) { const h = crest(s, k * (w + 0.1)) + 0.45; box(s - 0.3, s + 0.3, k * (w - IN - 0.02), k * (w + 0.58), deep(s, s, k * w), h, F.frame); if (F.stripe) box(s - 0.33, s + 0.33, k * (w - IN - 0.02) - k * 0.03, k * (w + 0.61), h - 0.3, h - 0.08, F.stripe, { per: 1.2 }); }
    }
    // across the ends: where the roof begins there is a portal; a court's other ends get the same wall
    for (const [s, out] of kind === 'ramp' ? [[len, 1]] : [[0, -1], [len, 1]]) {
      const over = steps(-w - THICK, w + THICK, 2), next = caves.find((o) => o !== c && !o.open && inside(o, ...at(s + out * 0.5, 0)));
      // one straight top from side wall to side wall, high enough for the ground behind it: it went up in steps
      const full = w + THICK, rail = (t) => { const A = crest(s, -(w + 0.1)), B = crest(s, w + 0.1); return A + (B - A) * (t + full) / (2 * full); }, behind = (t) => Math.max(...[0.1, 0.8, 1.6].map((g) => land(s + out * g, t))) + KNEE;
      const lift = Math.max(0, ...over.flatMap(([a, b]) => [a, (a + b) / 2, b].map((t) => behind(t) - rail(t)))), Z = (t) => rail(t) + lift, slab = (s0, s1, a, b, lo, hi, tex) => { const o = [[s0, a], [s1, a], [s1, b], [s0, b]]; block(o.map(([q, t]) => [q, t, lo(t)]), o.map(([q, t]) => [q, t, hi(t)]), tex); };
      for (const [a, b] of over) { const m = (a + b) / 2; if (!need(s + out * 0.4, m) && !(next && land(s + out * 0.4, m) - floor(s) > 1.5) || taken(s + out * 0.5, m)) continue;
        // down to the roof of the tunnel: bare rock showed between the wall and the doorway
        const lo = Math.min(land(s + out * 0.4, a), land(s + out * 0.4, b), next ? floor(s) + (next.h ?? 8) + 0.6 : 1e9) - 0.55, s0 = Math.min(s - out * IN, s + out * THICK), s1 = Math.max(s - out * IN, s + out * THICK); slab(s0, s1, a, b, () => lo, Z, F.wall); slab(s0 - 0.08, s1 + 0.08, a, b, Z, (t) => Z(t) + 0.14, F.cap); }
      if (!next) continue; const half = (next.max[1 - long] - next.min[1 - long]) / 2, off = (at(s, 0), (next.max[1 - long] + next.min[1 - long]) / 2 - at(s, 0)[1 - long]), h = floor(s) + (next.h ?? 8), s0 = Math.min(s - out * 0.32, s), s1 = Math.max(s - out * 0.32, s);
      if (half > w + 0.2) continue; const rim = Math.min(land(s + out * 0.5, 0) - 0.1, h + 0.75); if (rim - h < 0.2) continue;
      box(s0, s1, off - half, off + half, h - 0.02, rim, F.frame); if (F.stripe) box(...(out > 0 ? [s0 - 0.04, s0] : [s1, s1 + 0.04]), off - half, off + half, h + 0.04, Math.min(rim - 0.05, h + 0.36), F.stripe, { per: 1.2 });
      for (const k of [-1, 1]) box(s0, s1, off + k * (half - IN), off + k * (half + 0.02), floor(s) - 0.1, h, F.frame); lamp(s - out * 0.45, off, rim - 0.28, -out);
    }
  }
}
