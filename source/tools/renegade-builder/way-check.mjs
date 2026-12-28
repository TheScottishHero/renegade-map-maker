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
    // 28 Dec: a bump of the land lay across the foot of a ramp, up to 4 m high, and no check looked there
    if (p.kind !== 'court') { let most = 0; for (const s of [-0.5, -2, -4, -6]) for (const t of [-0.8, 0, 0.8]) most = Math.max(most, p.land(s, t * p.w) - p.floor(0) - 0.45 * -s); if (most > 0.6) out.add('the ground lies ' + most.toFixed(1) + ' m high across the way into the ground at ' + p.at(0, 0).map(Math.round)); }
    if (p.kind === 'house') for (let s = 0; s <= p.len; s++) if (p.roof(s) - p.floor(s) < 2.9) out.add('the roof over the way into the ground at ' + p.at(0, 0).map(Math.round) + ' is too low');
  }
  return [...out];
}
