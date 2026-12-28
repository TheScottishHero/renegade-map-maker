// halves-check.mjs (26 Dec 2026): a map whose two halves are different must still be fair, and the halves must really differ.
// Usage: node halves-check.mjs <design>     exit 1 when one team has the shorter way or much more high ground, or the halves are copies
import { fileURLToPath } from 'node:url';
import { loadDesignFile } from './check-object-placement.mjs';
import { networkMeshes } from './network-map.mjs';
import { fairness, different, SAME } from '../map-studio/compose.mjs';
export { different };

// cracks: every edge of the ground on the middle line needs a triangle on both sides
export function cracks(meshes) {
  const edges = new Map();
  for (const m of meshes) if (/^PW_[FC]/.test(m.name) && !m.decor) for (const t of m.tris) for (let k = 0; k < 3; k++) {
    const a = m.verts[t[k]], b = m.verts[t[(k + 1) % 3]]; if (Math.abs(a[0]) > 0.01 || Math.abs(b[0]) > 0.01) continue;
    const id = [a, b].map((v) => v.map((q) => q.toFixed(2)).join()).sort().join('|'); edges.set(id, (edges.get(id) ?? 0) + 1);
  }
  return [...edges].filter(([, n]) => n % 2).map(([id]) => id);
}
export function halves(d) {
  if (!d.terrain?.network?.east) return { mirrored: true, problems: [] };
  const share = different(d), fair = fairness(d), problems = [...fair.problems];
  const open = cracks(networkMeshes(d)); if (open.length) problems.push('a crack on the middle line: ' + open.length + ' open edges, first at ' + open[0]);
  if (share < SAME) problems.push('the two halves are nearly the same: only ' + Math.round(100 * share) + ' % of the ground differs');
  return { mirrored: false, share, fair, problems };
}
if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = halves(loadDesignFile(process.argv[2]));
  console.log(r.mirrored ? 'HALVES PASS: one half and its mirror image' : `HALVES ${r.problems.length ? 'FAIL' : 'PASS'}: ${Math.round(100 * r.share)} % of the ground differs | way to the middle [GDI, Nod] on foot ${r.fair.says['on foot']}, in a tank ${r.fair.says['in a tank']} | high ground % ${r.fair.says.high}`);
  for (const p of r.problems) console.log('FAIL ' + p);
  process.exit(r.problems.length ? 1 : 0);
}
