// tunnel-join.mjs (27 Dec 2026, the owner: "make better tunnels ... and have them all join up"): walks every tunnel of a map over its real floors, from every
// way in. It reports a passage nobody can reach, one that has only one way out, a step between two floors, a ramp too steep to climb or drive, a
// sunken roof that breaks the surface, and says which tunnels belong together.
//   node tunnel-join.mjs <design>        exit 0 pass, 1 problems. A check on the design, not a game test
import { pathToFileURL } from 'node:url';
import { layout, caveFloor } from './network-map.mjs';
import { heightAt } from './terrain-field.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export const RULE = { step: 0.45, foot: 0.45, tank: 0.42, cover: 1, exits: 2 };
export function tunnelsJoin(d, side = -1) {
  const N = side > 0 && d.terrain.network.east ? d.terrain.network.east : d.terrain.network, halls = N.tunnels?.caves?.halls ?? [], top = N.tunnels?.caves?.h ?? 6, out = { problems: [], systems: [] };
  const in_ = (h, x, y) => x >= h.min[0] - 1e-6 && x <= h.max[0] + 1e-6 && y >= h.min[1] - 1e-6 && y <= h.max[1] + 1e-6, name = (h) => 'the passage at ' + [0, 1].map((k) => Math.round((h.min[k] + h.max[k]) / 2)).join(',');
  const group = halls.map((_, i) => i), root = (i) => (group[i] === i ? i : root(group[i])), exits = halls.map(() => 0);
  halls.forEach((h, i) => {
    const k = h.axis === 'y' ? 1 : 0, steep = h.z ? Math.abs(h.z[1] - h.z[0]) / (h.max[k] - h.min[k]) : 0, wide = Math.min(h.max[0] - h.min[0], h.max[1] - h.min[1]);
    if (steep > (wide >= 8 ? RULE.tank : RULE.foot)) out.problems.push(name(h) + ' is too steep (' + steep.toFixed(2) + ')');
    if (h.sunk) for (let x = h.min[0]; x <= h.max[0]; x += 2) for (let y = h.min[1]; y <= h.max[1]; y += 2) if (heightAt(d, side * Math.abs(x), y) < caveFloor(h, x, y) + h.h + RULE.cover - 0.01) { out.problems.push(name(h) + ' has too little ground over it'); x = y = 1e9; }
    // round its edge: another passage, or the open ground
    for (const [ax, along] of [[0, 1], [1, 0]]) for (const end of ['min', 'max']) {
      let free = 0, joins = new Map();
      for (let q = h.min[along] + 0.5; q < h.max[along]; q += 0.5) {
        const p = []; p[ax] = h[end][ax] + (end === 'min' ? -0.6 : 0.6); p[along] = q; const edge = [...p]; edge[ax] = h[end][ax];
        const other = halls.findIndex((o) => o !== h && in_(o, ...p)), z = caveFloor(h, ...edge);
        if (other >= 0) { if (Math.abs(caveFloor(halls[other], ...edge) - z) <= RULE.step) joins.set(other, (joins.get(other) ?? 0) + 0.5); else if (halls[other].z || h.z) out.problems.push('a step between ' + name(h) + ' and ' + name(halls[other])); }
        else if (Math.abs(heightAt(d, side * Math.abs(p[0]), p[1]) - z) <= RULE.step) free += 0.5;
      }
      if (free >= 3) exits[i]++;
      for (const [o, w] of joins) if (w >= 2.5) group[root(o)] = root(i);
    }
  });
  const sets = new Map(); halls.forEach((_, i) => { const r = root(i); sets.set(r, [...(sets.get(r) ?? []), i]); });
  for (const list of sets.values()) { const ways = list.reduce((n, i) => n + exits[i], 0); out.systems.push({ passages: list.length, waysIn: ways, at: name(halls[list[0]]).slice(15) }); if (ways < RULE.exits && list.some((i) => halls[i].joined)) out.problems.push(name(halls[list[0]]) + ' and what is joined to it has ' + ways + ' way in or out'); }
  out.problems = [...new Set(out.problems)]; return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = loadDesignFile(process.argv[2]), r = [-1, 1].map((s) => tunnelsJoin(d, s));
  console.log(JSON.stringify({ west: r[0].systems, east: r[1].systems })); for (const p of [...new Set(r.flatMap((q) => q.problems))]) console.log('NOT JOINED: ' + p);
  process.exitCode = r.some((q) => q.problems.length) ? 1 : 0;
}
