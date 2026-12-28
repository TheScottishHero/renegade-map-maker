// way-check.mjs (27 Dec 2026): nothing may stand where the wall or the house of a way into the ground goes, or in front of its door,
// and a way in must really be finished. wayFaults(design) -> list of what is wrong
import { layout } from './network-map.mjs';
import { wayPlan } from './way-down.mjs';
import { solids } from './move-check.mjs';
export function wayFaults(d) {
  const N = d.terrain?.network; if (!(N?.tunnels?.caves?.halls ?? []).some((h) => h.open)) return [];
  const L = layout(d), things = solids(d), out = new Set();
  for (const p of wayPlan(L.caves, L.height)) {
    const areas = [[p.at(-0.7, -p.w - 0.7), p.at(p.len + 0.7, p.w + 0.7)], ...(p.kind === 'court' ? [] : [[p.at(-3.5, -p.w), p.at(0, p.w)]])];
    for (const [a, b] of areas) for (const s of things) if (s.max[0] > Math.min(a[0], b[0]) && s.min[0] < Math.max(a[0], b[0]) && s.max[1] > Math.min(a[1], b[1]) && s.min[1] < Math.max(a[1], b[1])) out.add((s.m?.model ?? 'something') + ' blocks the way into the ground at ' + p.at(0, 0).map(Math.round));
    if (p.kind === 'house') for (let s = 0; s <= p.len; s++) if (p.roof(s) - p.floor(s) < 2.9) out.add('the roof over the way into the ground at ' + p.at(0, 0).map(Math.round) + ' is too low');
  }
  return [...out];
}
