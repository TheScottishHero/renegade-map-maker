// roof-cover.mjs (7 Dec 2026, the owner: "floating gaps" at tunnel entrances and exits). A covered ramp has a thin snow roof. Wherever the
// ground beside the ramp is LOWER than the tunnel ceiling, that side is open: a slab sticks out and you see in one side and out the other.
// Usage: node roof-cover.mjs <design>   (exit 1 if any side is open)
import { layout, networkHeight } from './network-map.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export function openSides(d) {
  const L = layout(d), out = [];
  for (const r of L.ramps.filter((q) => q.cover)) {
    const a = r.down[1] === 'x' ? 0 : 1, h = L.N.tunnels.kinds[r.kind].h;
    for (const edge of [r.min[1 - a] - 0.05, r.max[1 - a] + 0.05]) {
      let worst = 0, length = 0, at = null;
      for (let s = r.min[a] + 0.25; s < r.max[a]; s += 0.5) {
        const p = [0, 0]; p[a] = s; p[1 - a] = edge;
        const gap = L.rampZ(r, ...p) + h - networkHeight(d, ...p);
        if (gap > 0.05 && L.rampZ(r, ...p) + h > 0.05) { length += 0.5; if (gap > worst) { worst = gap; at = p; } }
      }
      if (length) out.push({ kind: r.kind, ramp: [r.min, r.max], gap: +worst.toFixed(2), length, at });
    }
  }
  return out;
}

if (process.argv[1] && /roof-cover\.mjs$/.test(process.argv[1])) {
  const open = openSides(loadDesignFile(process.argv[2]));
  console.log(open.length ? `OPEN TUNNEL SIDES: ${open.length}` : 'OPEN TUNNEL SIDES: none');
  for (const o of open) console.log(`  ${o.kind} ramp ${JSON.stringify(o.ramp)}: ${o.length} m of side open, up to ${o.gap} m high, at ${o.at}`);
  process.exit(open.length ? 1 : 0);
}
