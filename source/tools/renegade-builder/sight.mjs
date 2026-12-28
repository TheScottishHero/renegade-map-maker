// sight.mjs (3 Dec, the owner: "so you can't see all the stuff on the map"): how much of the open field one standing player can see.
// Pairs of points on the field between the bases, 40-250 m apart; a pair is "seen" if no ground rises above the line between them.
// Usage: node sight.mjs <design name>      (lower is more cover)
import { readFileSync } from 'node:fs';
import { layout } from './network-map.mjs';
export function sight(d) {
  const L = layout(d), pts = [];
  for (let x = -230; x <= 230; x += 20) for (let y = -140; y <= 140; y += 20) { const h = L.height(x, y); if (h < 3) pts.push([x, y, h]); }
  let seen = 0, total = 0;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 40 || len > 250) continue;
    total++;
    let ok = true;
    for (let s = 4; s < len && ok; s += 4) { const t = s / len; ok = L.height(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) < a[2] + 2 + (b[2] + 1.5 - a[2] - 2) * t; }
    if (ok) seen++;
  }
  return +(100 * seen / total).toFixed(1);
}
if (process.argv[1]?.endsWith('sight.mjs')) console.log(`${process.argv[2]}: ${sight(JSON.parse(readFileSync(new URL(`./designs/${process.argv[2]}.design.json`, import.meta.url), 'utf8')))}% of the field in view`);
