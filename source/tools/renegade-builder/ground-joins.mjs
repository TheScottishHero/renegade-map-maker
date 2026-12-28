// ground-joins.mjs (25 Dec 2026): where two pieces of ground meet, both must show the same mix of pictures, or the player sees a hard zig-zag line.
// Usage: node ground-joins.mjs <design>     exit 1 when any shared point differs by more than 0.15
import { loadDesignFile } from './check-object-placement.mjs';
import { networkMeshes } from './network-map.mjs';

export function groundJoins(meshes) {
  const at = new Map(), lines = new Map(), where = []; let shared = 0;
  for (const m of meshes) {
    if (!/^PW_F/.test(m.name)) continue;
    m.verts.forEach((p, i) => {
      let left = 1; const s = {};
      for (let k = m.passes.length - 1; k >= 0; k--) { const q = m.passes[k]; if (q.add) continue; const a = q.alpha ? q.alpha[i] : 1; s[q.texture] = (s[q.texture] ?? 0) + left * a; left *= 1 - a; }
      const id = p.map((v) => Math.round(v * 20)).join(); if (!at.has(id)) at.set(id, []); at.get(id).push({ s, p, name: m.name.replace(/\d+$/, '') });
    });
  }
  for (const list of at.values()) {
    if (list.length < 2) continue; shared++; let worst = 0, pair = '';
    for (const a of list) for (const b of list) for (const t of new Set([...Object.keys(a.s), ...Object.keys(b.s)])) { const j = Math.abs((a.s[t] ?? 0) - (b.s[t] ?? 0)); if (j > worst) { worst = j; pair = a.name + ' to ' + b.name + ', ' + t; } }
    if (worst > 0.15) { lines.set(pair, (lines.get(pair) ?? 0) + 1); where.push(list[0].p.map((v) => +v.toFixed(1))); }
  }
  return { shared, bad: where.length, lines: [...lines].sort((a, b) => b[1] - a[1]), where };
}
if (process.argv[1] && /ground-joins\.mjs$/.test(process.argv[1])) {
  const made = networkMeshes(loadDesignFile(process.argv[2])), r = groundJoins(made.meshes ?? made);
  console.log(`GROUND JOINS ${r.bad ? 'FAIL' : 'PASS'}: ${r.bad} of ${r.shared} shared points show a hard line`);
  for (const [k, n] of r.lines.slice(0, 5)) console.log('FAIL ' + n + 'x ' + k); if (r.bad) console.log('  first at ' + r.where.slice(0, 5).map((p) => p.join(', ')).join(' ; '));
  process.exit(r.bad ? 1 : 0);
}
