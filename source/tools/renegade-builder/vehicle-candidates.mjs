// vehicle-candidates.mjs (2 Dec 2026): pick placement spots for 5 trucks and 5 humvees on the ground just outside each tunnel mouth,
// scored offline from the height field. Score = flatness under the footprint + clearance from the tunnel corridor + distance from the mouth.
// It does not drive anything: the spots still need a drive test in game.
// Usage: node vehicle-candidates.mjs <design name>
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
import { heightAt } from './terrain-field.mjs';

const [name] = process.argv.slice(2);
const d = loadDesign(name);
const G = tunnelList(d);
const KINDS = {
  truck: { len: 7, wid: 3, maxTilt: 0.35 },
  humvee: { len: 5, wid: 3, maxTilt: 0.35 },
};

// slope under a footprint: height range over the four corners and the centre
function tilt(x, y, yaw, len, wid) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const pts = [[len / 2, wid / 2], [len / 2, -wid / 2], [-len / 2, wid / 2], [-len / 2, -wid / 2], [0, 0]]
    .map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
  const hs = pts.map(([px, py]) => heightAt(d, px, py));
  return { range: Math.max(...hs) - Math.min(...hs), z: hs[4] };
}

// distance from a point to the tunnel centreline (full path, all tunnels)
function distToPath(x, y) {
  let best = 1e9;
  for (const g of G) for (const s of g.seg) {
    const t = Math.max(0, Math.min(s.l, (x - s.a[0]) * s.u[0] + (y - s.a[1]) * s.u[1]));
    best = Math.min(best, Math.hypot(x - (s.a[0] + s.u[0] * t), y - (s.a[1] + s.u[1] * t)));
  }
  return best;
}

// same minimum distances as check-models.mjs, so a spot that passes here passes the placement check
const mirrorPath = (p) => p.map(([x, y]) => [-x, y]);
const mirrored = !!(d.terrain.mirror);
function pathD(x, y, path) {
  let best = 1e9;
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; const ux = b[0] - a[0], uy = b[1] - a[1], l2 = ux * ux + uy * uy || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / l2)); best = Math.min(best, Math.hypot(x - (a[0] + ux * t), y - (a[1] + uy * t))); }
  return best;
}
const withMirror = (p) => (mirrored ? [p, mirrorPath(p)] : [p]);
const roads = (d.terrain.roads || []).flatMap((r) => withMirror(r.path).map((p) => ({ p, w: r.w ?? 0 })));
const lanes = (d.terrain.open || []).filter((s) => s.path).flatMap((s) => withMirror(s.path));
const runs = Object.entries(d.pads || {}).filter(([k]) => /Refinery/.test(k)).flatMap(([k, v]) => withMirror([v, ...((d.harvester_via || {})[k] || []), d.tiberium]));
const padCentres = Object.values(d.pads || {}).flatMap((v) => (Array.isArray(v) && typeof v[0] === "number" ? withMirror([v]) : []));
function legal(x, y) {
  for (const g of G) for (const s of g.seg) if (pathD(x, y, [s.a, s.b]) < 24) return false;   // tunnel ramp centre line
  for (const r of runs) if (pathD(x, y, r) < 16) return false;                              // harvester run
  for (const l of lanes) if (pathD(x, y, l) < 7) return false;                              // lane centre lines
  for (const r of roads) if (pathD(x, y, r.p) < 7 + r.w / 2) return false;                 // roads
  for (const c of padCentres) if (Math.hypot(x - c[0][0], y - c[0][1]) < 12) return false;  // building pads
  return true;
}

const cands = [];
for (const g of G) {
  if (g.name.endsWith('_M')) continue; // mirror is the same spot on the other side
  for (const end of ['start', 'end']) {
    const s0 = end === 'start' ? g.seg[0] : g.seg[g.seg.length - 1];
    const outward = end === 'start' ? [-s0.u[0], -s0.u[1]] : [s0.u[0], s0.u[1]];
    const mouth = end === 'start' ? s0.a : s0.b;
    for (const kind of Object.keys(KINDS)) {
      const K = KINDS[kind];
      for (let along = 10; along <= 60; along += 2) for (let lat = -24; lat <= 24; lat += 2) {
        const side = [-outward[1], outward[0]];
        const x = mouth[0] + outward[0] * along + side[0] * lat;
        const y = mouth[1] + outward[1] * along + side[1] * lat;
        const d2 = distToPath(x, y);
        if (d2 < g.W / 2 + 5) continue; // keep clear of the corridor
        if (!legal(x, y)) continue;
        const yaw = Math.atan2(outward[1], outward[0]);
        const t = tilt(x, y, yaw, K.len, K.wid);
        if (t.range > K.maxTilt) continue;
        const score = t.range * 4 + Math.abs(along - 20) / 20 + Math.abs(d2 - (g.W / 2 + 8)) / 10;
        cands.push({ kind, tunnel: g.name, end, x: +x.toFixed(1), y: +y.toFixed(1), yaw: +yaw.toFixed(2), along, lat, tilt: +t.range.toFixed(2), clear: +d2.toFixed(1), score: +score.toFixed(3) });
      }
    }
  }
}

// 5 trucks, then 5 humvees, all 10 spots at least 8 m apart so no two vehicles share a spot
const picks = { truck: [], humvee: [] };
const taken = [];
for (const kind of ["truck", "humvee"]) {
  for (const c of cands.filter((c) => c.kind === kind).sort((a, b) => a.score - b.score)) {
    if (taken.every((o) => Math.hypot(o.x - c.x, o.y - c.y) >= 8)) { picks[kind].push(c); taken.push(c); }
    if (picks[kind].length === 5) break;
  }
}

for (const kind of Object.keys(picks)) {
  console.log(`${kind}: ${picks[kind].length} spots`);
  for (const c of picks[kind]) console.log(`  ${c.tunnel} ${c.end} at (${c.x}, ${c.y}) yaw ${c.yaw} tilt ${c.tilt} m, ${c.along} m out, ${c.clear} m from corridor, score ${c.score}`);
}
const winners = Object.entries(picks).filter(([, v]) => v.length).map(([k, v]) => ({ kind: k, ...v[0] }));
console.log('winners (best spot per kind):', JSON.stringify(winners));
