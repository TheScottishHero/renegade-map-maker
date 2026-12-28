import { KIT_ROOT } from './kit-root.mjs';
// add-mouth-defences.mjs (25 Nov 2026): R4 build step. Adds two NEUTRAL emplacement spawners (one rocket, one cannon) 16 m either side of the tunnel line at every tunnel mouth that is on the left half (x<0, inside the map),
// so the right half gets its mirror twin from the pipeline. Skips a mouth that already has 2 defences within 45 m. Backups: <design>.bak-mouths. Idempotent. Spawners only (no GDI turret yet: R5).
// Usage: node add-mouth-defences.mjs [design names...]   then run turret-coverage.mjs, design-check.mjs and a build.
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/renegade-builder/designs/'), names = process.argv.length > 2 ? process.argv.slice(2) : ['canyon-melt-v10', 'snow-glacier-pass', 'city-downtown', 'desert-mesa-run', 'grass-rolling-hills-b', 'frozen-gauntlet', 'tank-graveyard', 'jungle-run'];
const isDef = (s) => /Emplacement|Turret|Gun/i.test(s || '');
for (const n of names) {
  const f = D + n + '.design.json'; if (!existsSync(f)) { console.log(n, 'missing'); continue; }
  const d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); d.spawners ||= []; let added = 0;
  const ext = (d.extent && (d.extent[0] || d.extent.x || d.extent)) || 330, half = (typeof ext === 'number' ? ext : 330) / 2;
  for (const t of (d.terrain && d.terrain.tunnels) || []) {
    const p = t.path || []; if (p.length < 2) continue;
    for (const [a, b] of [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]) {
      if (a[0] >= 0 || Math.abs(a[0]) > half - 10) continue;   /* left half only, inside the map */
      const near = [...d.spawners.filter((s) => isDef(s.preset)).map((s) => s.at), ...(d.models || []).filter((m) => isDef(m.model)).map((m) => m.at)].filter((q) => Math.hypot(q[0] - a[0], q[1] - a[1]) <= 45).length;
      if (near >= 2) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;   /* unit normal to the tunnel line */
      const sp = [[a[0] + nx * 16, a[1] + ny * 16, 'CnC_Spawner_Rocket_Emplacement'], [a[0] - nx * 16, a[1] - ny * 16, 'CnC_Spawner_Cannon_Emplacement']];
      for (const [x, y, preset] of sp) { d.spawners.push({ preset, at: [Math.round(x), Math.round(y)] }); added++; }
    }
  }
  if (added) { if (!existsSync(f + '.bak-mouths')) copyFileSync(f, f + '.bak-mouths'); writeFileSync(f, JSON.stringify(d, null, 1)); }
  console.log(n, 'added', added);
}
