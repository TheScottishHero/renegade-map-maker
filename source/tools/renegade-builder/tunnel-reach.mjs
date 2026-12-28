// tunnel-reach.mjs (3 Dec 2026, the owner: tunnels too long to resurface): how far is it, walking underground, to a way up?
// A "way up" is the foot of a ramp. Measured on a 1 m grid over the tunnel halls of a network map.
// Usage: node tunnel-reach.mjs <design name>
import { readFileSync } from 'node:fs';
import { layout } from './network-map.mjs';

export function tunnelReach(d) {
  const L = layout(d);
  const inside = (list, x, y) => list.some((r) => x > r.min[0] && x < r.max[0] && y > r.min[1] && y < r.max[1]);
  const cells = new Map();
  for (const h of L.halls) {
    for (let i = Math.floor(h.min[0]); i < h.max[0]; i++) for (let j = Math.floor(h.min[1]); j < h.max[1]; j++) {
      const x = i + 0.5, y = j + 0.5;
      if (inside([h], x, y) && !inside(L.ramps, x, y)) cells.set(i + ',' + j, { i, j, dist: Infinity });
    }
  }
  const queue = [];
  for (const r of L.ramps) {
    const axis = r.down[1] === 'x' ? 0 : 1, low = r.down[0] === '+' ? r.max[axis] + 0.5 : r.min[axis] - 0.5;
    for (let s = r.min[1 - axis] + 0.5; s < r.max[1 - axis]; s++) {
      const p = axis ? [s, low] : [low, s], c = cells.get(Math.floor(p[0]) + ',' + Math.floor(p[1]));
      if (c && c.dist) { c.dist = 0; queue.push(c); }
    }
  }
  for (let n = 0; n < queue.length; n++) {
    const c = queue[n];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = cells.get((c.i + a) + ',' + (c.j + b));
      if (q && q.dist === Infinity) { q.dist = c.dist + 1; queue.push(q); }
    }
  }
  let worst = 0, at = null;
  for (const c of cells.values()) if (c.dist > worst) { worst = c.dist; at = [c.i + 0.5, c.j + 0.5]; }
  return { worst, at };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tunnel-reach.mjs')) {
  const d = JSON.parse(readFileSync(new URL(`./designs/${process.argv[2]}.design.json`, import.meta.url), 'utf8'));
  const r = tunnelReach(d);
  console.log(`${process.argv[2]}: furthest point from a way up is ${r.worst} m, at (${r.at})`);
}
