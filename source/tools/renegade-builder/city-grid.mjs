// city-grid.mjs (28 Dec 2026): the ground of a whole city (terrain.network.grid): roads with lines and crossings, tram rails, raised pavements. Drawn for the west half and
// mirrored. The ground itself is level at 0; a road lies 4 cm over it, a pavement 12 cm, so a tank drives up anywhere and nothing can trip a player.
// grid = { roads: [{ along: 'x' | 'y', at, from, to, w, lines }], plain: [[x0, x1, y0, y1]], blocks: [{ min, max, inner, ring }], crossings: [{ x, y, along, w }], rails: [{ at, from, to, z, side, mids }] }
export const Z = { road: 0.04, line: 0.055, rail: 0.075, kerb: 0.12 };
const ROAD = 'cc_road2.tga', PLAIN = 'l02_road01.tga', PAVE = 'ref_cemnt.tga', WHITE = 'cht_conc.tga', RAIL = 'cht_steel_1.tga', STEP = 8;
export const INNER = { paved: 'cement5.tga', grass: 'cc_grass1.tga', dirt: 'l05_gravel.tga', tar: 'stp_tarmak.tga' };
export function cityGrid(g, { add }) {
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'west' : 'east', P = ([x, y, z]) => [s < 0 ? x : -x || 0, y, z];   // written for the west (x below 0)
    const quad = (group, passes, pts, want, light = () => 0.92) => { const p = pts.map(P), w = [s < 0 ? want[0] : -want[0], want[1], want[2]]; add(group, passes, [p[0], p[1], p[2]], w, light); add(group, passes, [p[0], p[2], p[3]], w, light); };
    // level ground in pieces of at most 8 m, so lamps can light it. x runs up to 0
    const lay = (group, tex, x0, x1, y0, y1, z, uv) => { const cut = (a, b) => { const n = Math.max(1, Math.ceil((b - a) / STEP)); return Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); }; for (const [a, b] of cut(x0, x1)) for (const [c, d] of cut(y0, y1)) quad(group, [{ tex, uv }], [[a, c, z], [b, c, z], [b, d, z], [a, d, z]], [0, 0, 1]); };
    const per = (m) => (p) => [p[0] / m, p[1] / m];
    for (const r of g.roads) { const h = r.w / 2; r.along === 'x' ? lay('SR', r.lines === false ? PLAIN : ROAD, r.from, r.to, r.at - h, r.at + h, Z.road, r.lines === false ? per(8) : (p) => [(p[1] - r.at + h) / r.w, p[0] / 14]) : lay('SR', r.lines === false ? PLAIN : ROAD, r.at - h, r.at + h, r.from, r.to, Z.road, r.lines === false ? per(8) : (p) => [(-Math.abs(p[0]) - r.at + h) / r.w, p[1] / 14]); }
    for (const [x0, x1, y0, y1] of g.plain) lay('SR', PLAIN, x0, x1, y0, y1, Z.road, per(8));
    // zebra crossings: white bars along the way the cars go
    for (const c of g.crossings) for (let q = -c.w / 2 + 0.9; q <= c.w / 2 - 0.8; q += 1.2) { const x0 = c.along === 'x' ? c.x - 1.4 : c.x + q - 0.28, x1 = c.along === 'x' ? c.x + 1.4 : c.x + q + 0.28, y0 = c.along === 'x' ? c.y + q - 0.28 : c.y - 1.4, y1 = c.along === 'x' ? c.y + q + 0.28 : c.y + 1.4; quad('SL', [{ tex: WHITE, uv: per(3) }], [[x0, y0, Z.line], [x1, y0, Z.line], [x1, y1, Z.line], [x0, y1, Z.line]], [0, 0, 1], () => 1); }
    for (const r of g.rails) if (!r.side || r.side === side) for (const mid of r.mids ?? [-2.4, 2.4]) for (const q of [-0.72, 0.72]) lay('SL', RAIL, r.from, r.to, r.at + mid + q - 0.06, r.at + mid + q + 0.06, r.z ?? Z.rail, (p) => [p[0] / 3, p[1] * 4]);
    for (const b of g.blocks) {
      const [x0, y0] = b.min, [x1, y1] = b.max, w = b.ring ?? 4, inner = INNER[b[side]?.inner ?? b.inner ?? 'paved'], wide = x1 - x0 > 2 * w + 1 && y1 - y0 > 2 * w + 1;
      if (wide) { lay('SP', PAVE, x0, x1, y0, y0 + w, Z.kerb, per(4)); lay('SP', PAVE, x0, x1, y1 - w, y1, Z.kerb, per(4)); lay('SP', PAVE, x0, x0 + w, y0 + w, y1 - w, Z.kerb, per(4)); lay('SP', PAVE, x1 - w, x1, y0 + w, y1 - w, Z.kerb, per(4)); lay('SP', inner, x0 + w, x1 - w, y0 + w, y1 - w, Z.kerb, per(6)); } else lay('SP', PAVE, x0, x1, y0, y1, Z.kerb, per(4));
      const kerb = [{ tex: WHITE, uv: (p) => [(p[0] + p[1]) / 3, p[2]] }], L = -0.1, H = Z.kerb;
      quad('SP', kerb, [[x0, y0, L], [x1, y0, L], [x1, y0, H], [x0, y0, H]], [0, -1, 0]); quad('SP', kerb, [[x0, y1, L], [x1, y1, L], [x1, y1, H], [x0, y1, H]], [0, 1, 0]); quad('SP', kerb, [[x0, y0, L], [x0, y1, L], [x0, y1, H], [x0, y0, H]], [-1, 0, 0]); quad('SP', kerb, [[x1, y0, L], [x1, y1, L], [x1, y1, H], [x1, y0, H]], [1, 0, 0]);
    }
  }
}
