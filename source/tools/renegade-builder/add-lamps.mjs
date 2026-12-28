import { KIT_ROOT } from './kit-root.mjs';
// add-lamps.mjs (27 Nov 2026, the owner: lights where possible that make sense): adds street LAMP props (stock Under lamp post) along the walkable lanes (terrain.open paths) and at the tunnel portals.
// Spacing 40 m along each lane, 7 m to the side of the centre line, GDI half only (x < 0) with the Nod twin mirrored (yaw 0 / 180 like the existing LAMP props). Lamps are skipped where ground is not flat (use fix-visual-placement.mjs afterwards)
// and when closer than 12 m to another lamp. Max 14 per half. Run again safely: it removes lamps it added earlier (tag lamp: 'auto').
// Usage: node add-lamps.mjs <design name> [more]
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { streetLampAllowed } from './object-rules.mjs';
for (const name of process.argv.slice(2)) {
  const f = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json'; const d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); const props = (d.props || []).filter((p) => p.lamp !== 'auto'); const have = props.filter((p) => p.group === 'LAMP' && p.at[0] < 0);
  const add = []; const near = (x, y, list, r) => list.some((q) => Math.hypot(q.at[0] - x, q.at[1] - y) < r);
  for (const o of d.terrain.open || []) { if (!o.path) continue; const P = o.path; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (let s = 10; s < L - 5; s += 40) { const cx = a[0] + ux * s, cy = a[1] + uy * s; if (cx > -12) continue;
      const x = Math.round((cx - uy * 7) * 2) / 2, y = Math.round((cy + ux * 7) * 2) / 2; if (x > -12 || near(x, y, have, 12) || near(x, y, add, 12) || add.length >= 14) continue;
      if (!streetLampAllowed(d, [x, y]) || !streetLampAllowed(d, [-x, y])) continue;
      add.push({ group: 'LAMP', map: 'Under', at: [x, y], yaw: 0, lamp: 'auto' }); } } }
  const twins = add.map((p) => ({ ...p, at: [-p.at[0], p.at[1]], yaw: 180 }));
  if (!existsSync(f + '.bak-lamps')) copyFileSync(f, f + '.bak-lamps'); d.props = [...props, ...add, ...twins]; writeFileSync(f, JSON.stringify(d, null, 2)); console.log(`${name}: ${add.length} lamps added per side (${add.length * 2} total)`);
}
