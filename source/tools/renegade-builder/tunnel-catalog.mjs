import { KIT_ROOT } from './kit-root.mjs';
// tunnel-catalog.mjs - tag every tunnel in the stock maps and work out how each one is built (22 Nov).
// From the feature dataset (feature-dataset.mjs): every item tagged 'tunnel' becomes a tunnel record with its size, depth below the
// ground above it, textures, and the pieces around its two ends (entrance dressing: bunkers, walls, rocks, ramps, lamps, other)
// within 18 m of the tunnel's long-axis ends. Ends are open when the ground above the end is higher than the tunnel floor by less
// than the tunnel's height (an opening), covered otherwise.
// Output: game-data/catalog/features/tunnels.json and tunnels.md.   Usage: node tunnel-catalog.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/game-data/catalog/features/');
const MAPS = ['Under', 'Canyon', 'City', 'Complex', 'Field', 'Hourglass', 'Islands', 'Mesa', 'Volcano', 'Walls'];
const recs = [], L = ['# Tunnels in the stock maps', '', 'Each row: one tagged tunnel piece group. Ends = the two ends of its long axis; dressing = other pieces within 18 m of an end.', '', '| map | group | size (m) | floor z | underground | textures | end A dressing | end B dressing |', '|---|---|---|---|---|---|---|---|'];
for (const map of MAPS) {
  let d; try { d = JSON.parse(readFileSync(D + map + '.json', 'utf8')); } catch { continue; }
  const items = d.items;
  for (const t of items.filter((i) => i.cat === 'tunnel')) {
    const longX = t.size[0] >= t.size[1], half = (longX ? t.size[0] : t.size[1]) / 2;
    const ends = [-1, 1].map((s) => [t.centre[0] + (longX ? s * half : 0), t.centre[1] + (longX ? 0 : s * half)]);
    const near = (p) => items.filter((o) => o !== t && o.cat !== 'mountain_ground' && o.cat !== 'tunnel' && Math.hypot(o.centre[0] - p[0], o.centre[1] - p[1]) < 18).map((o) => `${o.cat}:${o.group}`);
    const floor = +(t.centre[2] - t.size[2] / 2).toFixed(1);
    const r = { map, group: t.group, size: t.size, centre: t.centre, floor_z: floor, underground: t.underground, textures: t.textures.slice(0, 4), endA: [...new Set(near(ends[0]))], endB: [...new Set(near(ends[1]))], surface_types: t.surface_types };
    recs.push(r);
    L.push(`| ${map} | ${t.group} | ${t.size.join('x')} | ${floor} | ${t.underground ? 'yes' : 'no'} | ${r.textures.join(' ')} | ${r.endA.join(' ') || '-'} | ${r.endB.join(' ') || '-'} |`);
  }
}
// summary: which dressing appears at tunnel ends, and typical sizes
const dress = {}; for (const r of recs) for (const x of [...r.endA, ...r.endB]) { const c = x.split(':')[0]; dress[c] = (dress[c] || 0) + 1; }
const w = recs.map((r) => Math.min(r.size[0], r.size[1])).sort((a, b) => a - b), h = recs.map((r) => r.size[2]).sort((a, b) => a - b);
L.splice(4, 0, `Summary: ${recs.length} tunnel groups in ${new Set(recs.map((r) => r.map)).size} maps; width (short side) median ${w[Math.floor(w.length / 2)]} m, height median ${h[Math.floor(h.length / 2)]} m; ${recs.filter((r) => r.underground).length} fully underground.`, `Dressing found at tunnel ends (count): ${Object.entries(dress).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')}`, '');
writeFileSync(D + 'tunnels.json', JSON.stringify(recs, null, 1)); writeFileSync(D + 'tunnels.md', L.join('\n'));
console.log(L.slice(0, 40).join('\n'));
