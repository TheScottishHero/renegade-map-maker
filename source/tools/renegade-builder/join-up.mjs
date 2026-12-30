// join-up.mjs (27 Dec 2026, the owner: "tunnels into the ground / into the walls and have them all join up"): links the separate tunnels of a map with foot
// passages under the field. A link leaves a tunnel through its side wall, goes down inside the rock, runs level about 5 m under open ground, turns
// where it must, and climbs into the next one. A long one has a way up to the field in the middle (3 Dec, the owner: too long to resurface). Nothing is cut where the ground over it is too thin, where another passage or a building is.
import { layout, caveFloor } from './network-map.mjs';
import { heightAt } from './terrain-field.mjs';
import { openness } from './outline.mjs';
import { tunnelsJoin } from './tunnel-join.mjs';

const LONG = 95, W = 2, H = 3.6, LOW = -4.8, SLOPE = 0.4;   // half its width, headroom, its level floor, how steep it goes down
const box = (p, q, grow = 0) => ({ min: [Math.min(p[0], q[0]) - grow, Math.min(p[1], q[1]) - grow], max: [Math.max(p[0], q[0]) + grow, Math.max(p[1], q[1]) + grow] });
const meet = (a, b, g) => a.min[0] < b.max[0] + g && a.max[0] > b.min[0] - g && a.min[1] < b.max[1] + g && a.max[1] > b.min[1] - g;

export function joinUp(design, { most = 3, reach = 190 } = {}) {
  let d = structuredClone(design); const links = [];
  for (let go = 0; go < most; go++) { const made = link(d, reach); if (!made) break; d = made.design; links.push(made.says); }
  return { design: d, links, systems: tunnelsJoin(d).systems };
}
function link(d, reach) {
  const N = d.terrain.network, C = N.tunnels.caves; if (!C?.halls?.length) return null;
  const halls = C.halls, group = groups(halls), pads = [...(d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key)), ...(d.terrain.lakes ?? []).map((k) => box(k.c, k.c, k.r)),
    // a street, a dam or a waterfall has its own ground pieces: nothing is cut under those
    ...(d.landmarks ?? []).filter((l) => /street|dam|waterfall|bridge|ship|launch|waterfall lake|temple|radio dish|forge|castle|reactor|station/.test(l.kind)).map((l) => ({ min: [l.box[0], l.box[2]], max: [l.box[1], l.box[3]] }))].filter((f) => f.min[0] < 0);
  layout(d);
  // 30 Dec: the ground kept for the harvesters. A passage may go under it, its slopes and its way up may not come out on it
  const kept = (d.terrain.clear_sites ?? []).filter((s) => s.harvester).map((s) => box(s.c, s.c, s.r)), sunk = (r) => r.z?.[0] === LOW && r.z?.[1] === LOW;
  // places in side walls where a passage can start: well away from corners, ways in and other passages. The base's own back rooms are left alone
  const starts = halls.flatMap((h, i) => {
    if (h.open || h.max[0] > -5 || h.max[0] < -215 || h.rush || h.link) return [];
    const out = [], main = h.max[0] - h.min[0] >= h.max[1] - h.min[1] ? 0 : 1;
    // through the long walls, and through the end wall of a wide room
    for (const long of h.max[1 - main] - h.min[1 - main] >= 13 ? [0, 1] : [main]) { const across = 1 - long;
    for (let q = Math.ceil(h.min[long]) + 5; q <= h.max[long] - 5; q += 2) for (const s of [-1, 1]) {
      const p = []; p[long] = q; p[across] = s > 0 ? h.max[across] : h.min[across]; const n = [0, 0]; n[across] = s;
      const z = caveFloor(h, ...p); if (Math.abs(caveFloor(h, ...[0, 1].map((k) => p[k] + (k === long ? W : 0))) - z) > 0.05) continue;   // from a level floor only
      const run = Math.max(4, Math.ceil(Math.abs(z - LOW) / SLOPE)), foot = p.map((v, k) => v + n[k] * run), side = long === 0 ? [W, 0] : [0, W];
      const slope = { ...box(p.map((v, k) => v - side[k]), foot.map((v, k) => v + side[k])), z: n[across] > 0 ? [z, LOW] : [LOW, z], axis: across ? 'y' : 'x' };
      if (free(slope, h)) for (const on of long === main ? [0] : [0, 10, 18]) { const p = foot.map((v, k) => v + n[k] * W); out.push({ i, n, slope, p, q: p.map((v, k) => v + n[k] * on) }); }   // out of a room's end wall it may go on a little before it turns
    } }
    return out;
  });
  function free(r, own) {
    if (r.max[0] > -3 || r.min[0] < -d.extent.x + 16 || pads.some((f) => meet(r, f, 1.5)) || (!sunk(r) && kept.some((f) => meet(r, f, 2))) || halls.some((o) => o !== own && meet(r, o, 1.5))) return false;
    // the far side of the mountains is not drawn: no passage under it, or it hangs in the sky
    if (N.outline) for (const x of [r.min[0], r.max[0]]) for (const y of [r.min[1], (r.min[1] + r.max[1]) / 2, r.max[1]]) if (openness(N.outline, x, y) < -(N.outline.run ?? 26) - 14) return false;
    for (let x = r.min[0]; x <= r.max[0]; x += 2) for (let y = r.min[1]; y <= r.max[1]; y += 2) if (heightAt(d, x, y) < caveFloor(r, x, y) + H + 1.05) return false;
    return true;
  }
  // 28 Dec: the mound over a passage spilled three metres onto the floor of an open canyon and buried its pipes and barrels. The low ground of a place stays as it is
  const places = (d.landmarks ?? []).map((l) => ({ min: [l.box[0], l.box[2]], max: [l.box[1], l.box[3]] })), old = new Map(), told = new Map();
  const was = (x, y) => { const k = x + ',' + y; if (!old.has(k)) old.set(k, heightAt(d, x, y)); return old.get(k); };
  // 28 Dec: the mound reaches 18 m, so a place beside the slope counts as well as one it goes under
  function buries(next, r) {
    const near = places.filter((p) => meet(r, p, 18)); if (!near.length) return false;
    for (let x = Math.floor(r.min[0]) - 18; x <= Math.min(0, r.max[0] + 18); x += 2) for (let y = Math.floor(r.min[1]) - 18; y <= r.max[1] + 18; y += 2) if (near.some((p) => x > p.min[0] && x < p.max[0] && y > p.min[1] && y < p.max[1]) && was(x, y) < 1 && heightAt(next, x, y) - was(x, y) > 0.3) return true;
    return false;
  }
  // the slope by itself, asked once: hundreds of routes share it. The whole route is still looked at before it is taken
  function slopeBuries(r) {
    if (!told.has(r)) { const one = structuredClone(d); one.terrain.network.tunnels.caves.halls.push({ kind: 'cave', ...structuredClone(r), h: H, dress: 'mine', sunk: r.z[0] === r.z[1], joined: true, link: true }); told.set(r, buries(one, r)); }
    return told.get(r);
  }
  // an open ramp beside the passage, up to level ground, off the roads, so that nobody is more than 95 m from a way out
  const roads = [...(N.clear ?? []).filter((c) => c.path.length > 1).map((c) => [c.path, c.w / 2]), ...(N.tracks ?? []).map((t) => [t.path, (t.w ?? 6) / 2])];
  const onRoad = (x, y) => roads.some(([p, w]) => p.slice(1).some((q, k) => { const [ax, ay] = p[k], dx = q[0] - ax, dy = q[1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) < w + 1.5; }));
  // 27 Dec: one came up inside the base, behind all its defences, and nobody had been told of it. A base has its four ways in and no other
  const yard = N.outline?.needs?.[0], inYard = (u) => !!yard && meet(u, { min: yard.min, max: yard.max }, 6);
  function wayUp(level) {
    const total = level.reduce((s, r) => s + Math.max(r.max[0] - r.min[0], r.max[1] - r.min[1]), 0), spots = []; let gone = 0;
    for (const r of level) { const k = r.max[0] - r.min[0] > r.max[1] - r.min[1] ? 0 : 1; for (let q = Math.ceil(r.min[k]) + 5; q <= r.max[k] - 5; q += 2) for (const s of [-1, 1]) spots.push([Math.abs(gone + q - r.min[k] - total / 2), r, k, q, s]); gone += r.max[k] - r.min[k]; }
    for (const [off, r, k, q, s] of spots.sort((a, b) => a[0] - b[0])) {
      if (off > Math.max(total * 0.22, LONG - total / 2)) break; const a = 1 - k, edge = s > 0 ? r.max[a] : r.min[a], far = edge + s * 13, min = [], max = []; min[k] = q - W; max[k] = q + W; min[a] = Math.min(edge, far); max[a] = Math.max(edge, far);
      const u = { min, max, z: s > 0 ? [LOW, 0] : [0, LOW], axis: a ? 'y' : 'x' }, wide = { min: [min[0] - 2, min[1] - 2], max: [max[0] + 2, max[1] + 2] }; if (max[0] > -4 || inYard({ min, max }) || [...pads, ...kept].some((f) => meet(wide, f, 3)) || [...halls, ...level.filter((o) => o !== r)].some((o) => meet(u, o, 2))) continue;
      let ok = true; const land = { min: [...min], max: [...max] }; if (s > 0) land.max[a] += 4; else land.min[a] -= 4;
      for (let x = land.min[0]; ok && x <= land.max[0]; x += 1) for (let y = land.min[1]; y <= land.max[1]; y += 1) { const z = heightAt(d, x, y); if (Math.abs(z) > 0.45 || (onRoad(x, y) && (s > 0 ? (a ? y : x) <= far : (a ? y : x) >= far))) { ok = false; break; } }
      if (ok && !(d.landmarks ?? []).some((l) => meet(wide, { min: [l.box[0], l.box[2]], max: [l.box[1], l.box[3]] }, 0)) && !(d.extra_models ?? []).some((m) => m.at && m.at[0] > min[0] - 8 && m.at[0] < max[0] + 8 && m.at[1] > min[1] - 8 && m.at[1] < max[1] + 8)) return u;
    }
    return null;
  }
  const pairs = []; for (const a of starts) for (const b of starts) if (group[a.i] < group[b.i]) { const far = Math.abs(a.q[0] - b.q[0]) + Math.abs(a.q[1] - b.q[1]) + [a, b].reduce((t, e) => t + Math.abs(e.q[0] - e.p[0]) + Math.abs(e.q[1] - e.p[1]), 0); if (far <= reach) pairs.push([far, a, b]); }
  pairs.sort((p, q) => p[0] - q[0]);
  for (const [far, a, b] of pairs.slice(0, 6000)) for (const via of [[[a.q[0], b.q[1]]], [[b.q[0], a.q[1]]], [[a.q[0], (a.q[1] + b.q[1]) / 2], [b.q[0], (a.q[1] + b.q[1]) / 2]].map((q) => q.map(Math.round)), [[(a.q[0] + b.q[0]) / 2, a.q[1]], [(a.q[0] + b.q[0]) / 2, b.q[1]]].map((q) => q.map((v) => Math.round(v * 2) / 2))]) {
    const pts = [a.p, a.q, ...via, b.q, b.p].filter((q, k, all) => !k || Math.hypot(q[0] - all[k - 1][0], q[1] - all[k - 1][1]) > 0.1).filter((q, k, all) => !k || k + 1 === all.length || !([0, 1].some((c) => all[k - 1][c] === q[c] && all[k + 1][c] === q[c]))); if (pts.length < 2) continue;
    // straight on or round a corner, never back over its own slope
    const dir = (p, q) => [Math.sign(+(q[0] - p[0]).toFixed(2)), Math.sign(+(q[1] - p[1]).toFixed(2))], back = (u, v) => u[0] === -v[0] && u[1] === -v[1];
    if (pts.slice(1).some((q, k) => { const u = dir(pts[k], q); return u[0] && u[1]; }) || back(dir(pts[0], pts[1]), a.n) || back(dir(pts.at(-1), pts.at(-2)), b.n) || pts.slice(2).some((q, k) => back(dir(pts[k], pts[k + 1]), dir(pts[k + 1], q)))) continue;
    const level = pts.slice(1).map((q, k) => ({ ...box(pts[k], q, W), z: [LOW, LOW], axis: q[0] === pts[k][0] ? 'y' : 'x' }));
    if (!level.every((r) => free(r)) || meet(a.slope, b.slope, 1.5) || slopeBuries(a.slope) || slopeBuries(b.slope)) continue;
    const next = structuredClone(d), dress = halls[a.i].dress ?? 'mine';
    next.terrain.network.tunnels.caves.halls.push(...[a.slope, ...level, b.slope].map((r) => ({ kind: 'cave', min: r.min.map((v) => +v.toFixed(2)), max: r.max.map((v) => +v.toFixed(2)), z: r.z, axis: r.axis, h: H, dress: dress === 'tiberium' ? 'mine' : dress, sunk: r.z[0] === r.z[1], joined: true, link: true })));
    const up = far > LONG ? wayUp(level) : null; if (far > LONG && !up) continue;
    if (up) next.terrain.network.tunnels.caves.halls.push({ kind: 'cave', ...up, open: true, h: H, dress: 'military', joined: true, link: true });
    if (up) (next.terrain.network.clear ??= []).push({ path: up.axis === 'y' ? [[(up.min[0] + up.max[0]) / 2, up.min[1] - 3], [(up.min[0] + up.max[0]) / 2, up.max[1] + 3]] : [[up.min[0] - 3, (up.min[1] + up.max[1]) / 2], [up.max[0] + 3, (up.min[1] + up.max[1]) / 2]], w: 10 });   // the field stays level round it
    if (tunnelsJoin(next).problems.length) continue;
    if ([a.slope, b.slope].some((r) => buries(next, r))) continue;
    const name = (i) => [0, 1].map((k) => Math.round((halls[i].min[k] + halls[i].max[k]) / 2)).join(',');
    return { design: next, says: name(a.i) + ' to ' + name(b.i) + ', ' + Math.round(far) + ' m under the field' + (up ? ', with a way up in the middle' : '') };
  }
  return null;
}
function groups(halls) {
  const g = halls.map((_, i) => i), root = (i) => (g[i] === i ? i : root(g[i]));
  halls.forEach((a, i) => halls.forEach((b, k) => { if (k > i && meet(a, b, 0.05)) g[root(k)] = root(i); }));
  return halls.map((_, i) => root(i));
}
