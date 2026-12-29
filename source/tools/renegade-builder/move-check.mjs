// move-check.mjs (25 Dec 2026, the owner: "our players can move around them and wont get stuck").
// Walks the WHOLE map, not only the tunnels, over the ground shape and the size of every solid object. It reports:
//   traps    places a player can drop or walk into and cannot walk out of again
//   wedges   gaps between two solid objects that look open but are too narrow for a soldier (or just narrow enough to jam in)
//   tank jams gaps on the tanks' own ground that look open and are too narrow for a vehicle
//   lanes    how many separate ways cross the middle of the map on foot and in a vehicle
// Limits: objects are taken as turned boxes, mission buildings are left to walk-in.mjs, and the climb limits are assumptions.
// It is a check on the design, not a game test.
//   node move-check.mjs <design> [--json]        exit 0 pass, 1 problems, 2 cannot run
import { slideOf } from './slide.mjs';
import { pathToFileURL } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { caveFloor } from './network-map.mjs';
import { realBlocks, isReal } from './real-pieces.mjs';
import { propBounds, overlapsBox } from './prop-bounds.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export const LIMITS = { walkUp: 0.9, driveUp: 0.55, soldier: 1.1, jam: 0.35, tank: 4.2, tankJam: 2.6, grid: 2, trapCells: 3 };
// not solid, or low enough to step over
const SOFT = /bush|small_dead|tropic40|smoke|fire(?!log)|blu_tib|ltib|mtib|^vdx_|glow|light|lamp|grass|fern|flag|cone|tibspill/i;

// the outline of everything solid that stands on open ground
export function solids(d) {
  const out = [];
  for (const list of ['models', 'props']) for (const m of d[list] ?? []) {
    if (!m.at || m.under !== undefined || SOFT.test(m.model ?? m.group ?? '')) continue;
    let b; try { b = propBounds(m); } catch { continue; }
    if ((b.top - b.bottom) - (m.sink ?? 0) < 0.45) continue;
    // a tree or a leaning thing is only solid where it meets the ground
    const pts = b.hasUnderside && /pine|tree/i.test(m.model) ? null : b.points;
    const shape = pts ? pts : [[-.4, -.4], [-.4, .4], [.4, -.4], [.4, .4]].map(([x, y]) => [m.at[0] + x, m.at[1] + y]);
    out.push({ list, m, points: shape, min: [0, 1].map((i) => Math.min(...shape.map((p) => p[i]))), max: [0, 1].map((i) => Math.max(...shape.map((p) => p[i]))) });
  }
  // 27 Dec: built real-life pieces (real-pieces.mjs) block the way with each of their legs, kerbs and boxes
  for (const m of d.extra_models ?? []) if (m.at && m.under === undefined && isReal(m.model)) for (const shape of realBlocks(m)) out.push({ list: 'extra_models', m, points: shape, min: [0, 1].map((i) => Math.min(...shape.map((p) => p[i]))), max: [0, 1].map((i) => Math.max(...shape.map((p) => p[i]))) });
  return out;
}

// the four corners come as (lo,lo) (lo,hi) (hi,lo) (hi,hi); put them in order round the box
const ring = ([a, b, c, e]) => [a, b, e, c];
const toSeg = ([px, py], [ax, ay], [bx, by]) => {
  const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l)) : 0;
  return Math.hypot(px - ax - (bx - ax) * t, py - ay - (by - ay) * t);
};
const within = (p, r) => { let on = false; r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % 4]; if (ay > p[1] !== by > p[1] && p[0] < ax + (bx - ax) * (p[1] - ay) / (by - ay)) on = !on; }); return on; };
export function gap(a, b) {
  const A = ring(a.points), B = ring(b.points);
  if (A.some((p) => within(p, B)) || B.some((p) => within(p, A))) return 0;
  let g = Infinity;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) g = Math.min(g, toSeg(A[i], B[k], B[(k + 1) % 4]), toSeg(B[i], A[k], A[(k + 1) % 4]));
  return g;
}

export function moveCheck(d) {
  const { x: W, y: H } = d.extent, G = LIMITS.grid, nx = Math.floor((2 * W) / G) + 1, ny = Math.floor((2 * H) / G) + 1;
  const caves = [...(d.terrain.network?.tunnels?.caves?.halls ?? []), ...(d.terrain.network?.tunnels?.caves?.mouths ?? [])];
  const inCave = (x, y) => caves.some((r) => -Math.abs(x) >= r.min[0] && -Math.abs(x) <= r.max[0] && y >= r.min[1] && y <= r.max[1]);
  // 27 Dec: a gallery cut into a cliff stands higher than the field; a cutting without a roof is a hole in the ground here (tunnel-join.mjs walks through it)
  const hallAt = (x, y) => caves.filter((r) => r.z && -Math.abs(x) >= r.min[0] && -Math.abs(x) <= r.max[0] && y >= r.min[1] && y <= r.max[1]), raised = (x, y) => Math.max(0, ...hallAt(x, y).map((r) => caveFloor(r, -Math.abs(x), y)));
  const pit = (x, y) => hallAt(x, y).some((r) => r.open && caveFloor(r, -Math.abs(x), y) < -0.9);
  // 28 Dec: the deck of a road bridge in a city is the ground there
  const decks = d.terrain.network?.grid ? (d.extra_models ?? []).filter((m) => m.model === 'lake-bridge') : [], deck = (x, y) => decks.find((b) => Math.abs(x - b.at[0]) <= 17 && Math.abs(y - b.at[1]) <= 5.2);
  const half = new Map();
  const z = new Float32Array(nx * ny), at = (i, j) => [-W + i * G, -H + j * G];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const [x, y] = at(i, j), id = (d.terrain.network?.east ? x : Math.abs(x)) + ',' + y;
    if (!half.has(id)) half.set(id, deck(x, y) ? (deck(x, y).z ?? 0) + 0.1 : inCave(x, y) ? raised(x, y) : heightAt(d, x, y));
    z[j * nx + i] = half.get(id);
  }
  const things = solids(d), blocked = (grow) => {
    const b = new Uint8Array(nx * ny);
    const cover = (min, max, test) => {
      for (let i = Math.max(0, Math.ceil((min[0] - grow + W) / G)); i <= Math.min(nx - 1, Math.floor((max[0] + grow + W) / G)); i++)
        for (let j = Math.max(0, Math.ceil((min[1] - grow + H) / G)); j <= Math.min(ny - 1, Math.floor((max[1] + grow + H) / G)); j++) if (test(at(i, j))) b[j * nx + i] = 1;
    };
    for (const s of things) { const r = ring(s.points); cover(s.min, s.max, (p) => within(p, r) || r.some((q, k) => toSeg(p, q, r[(k + 1) % 4]) < grow)); }
    for (const f of (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key))) cover(f.min, f.max, () => true);
    // the map's outer hills are the edge of play
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [x, y] = at(i, j); if (Math.abs(x) > W - 12 || Math.abs(y) > H - 12 || pit(x, y)) b[j * nx + i] = 1; }
    return b;
  };
  const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  // forward: where you can get to from the start. back: from where you can get to the start
  const flood = (starts, block, up, back, both) => {
    const seen = new Uint8Array(nx * ny), queue = [];
    for (const s of starts) if (!block[s] && !seen[s]) { seen[s] = 1; queue.push(s); }
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q], i = c % nx, j = (c - i) / nx;
      for (const [dx, dy, len] of steps) {
        const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const n = b * nx + a; if (seen[n] || block[n]) continue;
        const rise = (back ? z[c] - z[n] : z[n] - z[c]) / (len * G);
        if (rise > up || (both && -rise > up)) continue;
        seen[n] = 1; queue.push(n);
      }
    }
    return seen;
  };
  const near = ([x, y], block) => { let best = -1, bd = 1e9; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const n = j * nx + i; if (block[n]) continue; const p = at(i, j), q = Math.hypot(p[0] - x, p[1] - y); if (q < bd) { bd = q; best = n; } } return best; };
  const foot = blocked(0.5), tank = blocked(LIMITS.tank / 2);
  const homes = [d.spawn_area?.centre ?? [-W * 0.7, 0], d.spawn_nod ?? [W * 0.7, 0]];
  const home = homes.map((p) => near(p, foot));
  const go = flood(home, foot, LIMITS.walkUp), back = flood(home, foot, LIMITS.walkUp, true);
  // traps
  const traps = [], done = new Uint8Array(nx * ny);
  for (let n = 0; n < nx * ny; n++) if (go[n] && !back[n] && !done[n]) {
    const group = [n]; done[n] = 1;
    for (let q = 0; q < group.length; q++) { const i = group[q] % nx, j = (group[q] - i) / nx; for (const [dx, dy] of steps) { const a = i + dx, b = j + dy, m = b * nx + a; if (a >= 0 && b >= 0 && a < nx && b < ny && go[m] && !back[m] && !done[m]) { done[m] = 1; group.push(m); } } }
    if (group.length >= LIMITS.trapCells) { const p = group.map((g) => at(g % nx, (g - g % nx) / nx)); traps.push({ at: [0, 1].map((k) => Math.round(p.reduce((s, q) => s + q[k], 0) / p.length)), m2: group.length * G * G }); }
  }
  // tanks: from each base's vehicle building to the middle and over
  const doors = decks.length ? ['GDI_Refinery', 'Nod_Refinery'].map((k) => near([d.pads[k][0] - Math.sign(d.pads[k][0]) * 36, 4], tank)) : [['GDI_War_Factory', 'GDI'], ['Nod_Airstrip', 'Nod']].map(([k, t]) => d.pads?.[k] ?? d.vehicleYards?.[t]).filter(Boolean).map((p) => near([p[0] - Math.sign(p[0]) * 60, p[1]], tank));
  const drive = flood(doors.slice(0, 1), tank, LIMITS.driveUp, false, true);
  const crossTank = doors.length === 2 && !!drive[doors[1]];
  const mid = Math.round(W / G), lanesOf = (seen, wide) => { let n = 0, run = 0; for (let j = 0; j <= ny; j++) { if (j < ny && seen[j * nx + mid]) run++; else { if (run * G >= wide) n++; run = 0; } } return n; };
  // narrow gaps between two things on ground people use
  const used = (p, seen) => { const i = Math.round((p[0] + W) / G), j = Math.round((p[1] + H) / G); for (const [dx, dy] of [[0, 0], ...steps]) if (seen[(j + dy) * nx + i + dx]) return true; return false; };
  const wedges = [], tankJams = [];
  for (let i = 0; i < things.length; i++) for (let k = i + 1; k < things.length; k++) {
    const a = things[i], b = things[k];
    if (a.m === b.m || !overlapsBox(a, b, LIMITS.tank)) continue;   // a piece's own legs were looked at when it was drawn
    const g = gap(a, b), spot = [0, 1].map((q) => +((a.m.at[q] + b.m.at[q]) / 2).toFixed(1));
    const row = { gap: +g.toFixed(2), at: spot, a, b, what: (a.m.model ?? a.m.group) + ' x ' + (b.m.model ?? b.m.group) };
    if (g > LIMITS.jam && g < LIMITS.soldier && used(spot, go)) wedges.push(row);
    else if (g > LIMITS.tankJam && g < LIMITS.tank && used(spot, drive)) tankJams.push(row);
  }
  // how far each base is from the middle line, on foot and in a tank (for the fairness of a map with two different halves)
  const wayTo = (from, block, up) => {
    const D = new Float64Array(nx * ny).fill(Infinity), rings = [[from]]; if (from < 0) return Infinity; D[from] = 0;
    for (let r = 0; r < rings.length; r++) for (const c of rings[r] ?? []) {
      if (Math.floor(D[c] / G) !== r) continue; const i = c % nx, j = (c - i) / nx; if (i === mid) return D[c];
      for (const [dx, dy, len] of steps) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const n = b * nx + a; if (block[n] || Math.abs(z[n] - z[c]) / (len * G) > up) continue; const q = D[c] + len * G; if (q < D[n] - 1e-6) { D[n] = q; (rings[Math.floor(q / G)] ??= []).push(n); } }
    }
    return Infinity;
  };
  const toMiddle = { 'on foot': home.map((h) => wayTo(h, foot, LIMITS.walkUp)), 'in a tank': [-1, 1].map((s) => near(decks.length ? [d.pads[s < 0 ? 'GDI_Refinery' : 'Nod_Refinery'][0] - s * 36, 4] : [s * (190 - slideOf(d)), -84], tank)).map((h) => wayTo(h, tank, LIMITS.driveUp)) };
  const high = [-1, 1].map((s) => { let n = 0, all = 0; for (let k = 0; k < nx * ny; k++) if (go[k]) { const x = at(k % nx, 0)[0]; if (x * s <= 0 || Math.abs(x) > 176) continue; all++; if (z[k] > 3) n++; } return Math.round(100 * n / Math.max(1, all)); });
  let walk = 0; for (const v of go) walk += v;
  const lanes = { foot: lanesOf(go, 4), tank: lanesOf(drive, 6) };
  const problems = [];
  if (!go[home[1]] || !back[home[0]]) problems.push('no way on foot between the bases');
  if (!crossTank) problems.push('no way for a tank between the bases');
  for (const t of traps) problems.push('a player can get stuck at ' + t.at.join(',') + ' (' + t.m2 + ' m2 with no way out)');
  for (const w of wedges) problems.push('gap of ' + w.gap + ' m at ' + w.at.join(',') + ' jams a soldier (' + w.what + ')');
  // share of a place (its box, west half) that can be walked to and back from
  const reach = ([x0, x1, y0, y1]) => { let on = 0, all = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [x, y] = at(i, j); if (x < x0 || x > x1 || y < y0 || y > y1) continue; all++; if (go[j * nx + i] && back[j * nx + i]) on++; } return on / Math.max(1, all) > 0.12; };
  return { problems, traps, wedges, tankJams, lanes, toMiddle, high, walkM2: walk * G * G, reach };
}

// Closes the gaps. Things that stand together (stores, a landmark's pieces) are pushed up against each other, which is how a stack
// should look; loose ones, and any that still jam, lose the smaller of the two, on both sides, so the teams stay the same.
export function freeGaps(design) {
  const d = structuredClone(design), gone = [], closed = [];
  for (let round = 0; round < 6; round++) {
    const { wedges, tankJams } = moveCheck(d), out = new Set(), pushed = new Set();
    for (const w of round < 3 ? wedges : []) {
      if (!(w.a.m.pocket || w.a.m.landmark) || !(w.b.m.pocket || w.b.m.landmark) || pushed.has(w.a.m) || pushed.has(w.b.m)) continue;
      const area = (s) => (s.max[0] - s.min[0]) * (s.max[1] - s.min[1]), [small, big] = area(w.a) < area(w.b) ? [w.a, w.b] : [w.b, w.a];
      // straight across the gap: along the axis where the two do not overlap
      const move = [0, 1].map((k) => { const lo = big.min[k] - small.max[k], hi = small.min[k] - big.max[k]; return lo > 0.05 ? lo - 0.05 : hi > 0.05 ? -(hi - 0.05) : 0; });
      if (!move[0] && !move[1]) continue;
      small.m.at = [0, 1].map((k) => +(small.m.at[k] + move[k]).toFixed(2)); pushed.add(small.m); pushed.add(big.m);
      closed.push((small.m.model ?? small.m.group) + ' at ' + small.m.at.join(','));
    }
    if (pushed.size) continue;
    for (const w of [...wedges, ...tankJams]) {
      if (out.has(w.a.m) || out.has(w.b.m)) continue;
      const keep = (s) => (s.m.real ? 8 : 0) + (s.m.landmark ? 4 : 0) + (s.m.pocket ? 2 : 0) + (s.list === 'props' ? 1 : 0), size = (s) => (s.max[0] - s.min[0]) * (s.max[1] - s.min[1]);
      const drop = keep(w.a) !== keep(w.b) ? (keep(w.a) < keep(w.b) ? w.a : w.b) : size(w.a) < size(w.b) ? w.a : w.b;
      if (drop.m.real) continue;
      for (const m of d[drop.list]) if ((m.model ?? m.group) === (drop.m.model ?? drop.m.group) && Math.abs(Math.abs(m.at[0]) - Math.abs(drop.m.at[0])) < 0.2 && Math.abs(m.at[1] - drop.m.at[1]) < 0.2) out.add(m);
    }
    if (!out.size) break;
    for (const m of out) gone.push((m.model ?? m.group) + ' at ' + m.at.join(','));
    for (const l of ['models', 'props']) d[l] = (d[l] ?? []).filter((m) => !out.has(m));
  }
  return { design: d, gone, closed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const r = moveCheck(loadDesignFile(process.argv[2]));
    if (process.argv.includes('--json')) console.log(JSON.stringify({ problems: r.problems, lanes: r.lanes, traps: r.traps, tankJams: r.tankJams.length, walkM2: r.walkM2 }));
    else { for (const p of r.problems) console.log('STUCK: ' + p); console.log((r.problems.length ? 'FAIL ' : 'PASS ') + r.problems.length + ' problems; ways across the middle: ' + r.lanes.foot + ' on foot, ' + r.lanes.tank + ' for tanks; tight for tanks: ' + r.tankJams.length + ' gaps'); }
    process.exitCode = r.problems.length ? 1 : 0;
  } catch (e) { console.log('CANNOT RUN: ' + e.message); process.exitCode = 2; }
}
