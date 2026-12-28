import { KIT_ROOT } from './kit-root.mjs';
// fix-vp-spawns.mjs (25 Nov 2026): the generic viewpoint maps put the mid-field spawn at (-45,0) whatever the ground is; design-check then reports 'spawn ... ground ... varies' (error) and the QA job never reaches the game
// (snow, desert, grass vp-mid). This searches near the default spot for a position where design-check passes and writes it to the design (Nod mirrored). Idempotent: skips designs that already pass.
// Usage: node fix-vp-spawns.mjs <design name> [more...]   e.g. snow-glacier-pass-vp-mid
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { scatterProps } from './prop-scatter.mjs';
const dir = (KIT_ROOT + '/tools/renegade-builder/designs/');
/* 26 Nov: the Nod mid-field spawn of desert-mesa-run sat inside a stock BUNK prop (bunker interior, dark room; walk STUCK after 3.5 s). The bunker is not mirror symmetric, so only one side collided. A spawn now also needs 24 m of clear space from every BUNK prop (and 8 m from any other prop) on BOTH sides. */
/* 26 Nov: snow vp-mid GDI spawn stood 3 m in front of a scattered pine (the trunk filled the view; STUCK 10 s). Scattered props come from prop-scatter.mjs at build time (deterministic, no random), so they are computed here too: 6 m clear of every scattered model on both sides. */
const clear = (name) => { try { const d = JSON.parse(readFileSync(dir + name + '.design.json', 'utf8').replace(/^﻿/, '')); const pts = [d.spawn_gdi, d.spawn_nod].filter(Boolean);
    if (d.terrain && d.terrain.scatter) { for (const p of scatterProps(d)) { const at = p.at; if (!at) continue; for (const s of pts) if (Math.hypot(at[0] - s[0], at[1] - s[1]) < 6) return false; } } for (const p of d.props || []) { const at = p.at; if (!at) continue; const lim = /BUNK|BUNKER|BUILD|HOUSE/i.test(p.group || '') ? 24 : 8; for (const s of pts) if (Math.hypot(at[0] - s[0], at[1] - s[1]) < lim) return false; } return true; } catch { return true; } };
const passes = (name) => { if (!clear(name)) return false; const r = spawnSync('C:/Program Files/nodejs/node.exe', ['design-check.mjs', `designs/${name}.design.json`], { cwd: (KIT_ROOT + '/tools/renegade-builder'), encoding: 'utf8' }); return !/ERROR/.test(r.stdout + r.stderr); };
for (const name of process.argv.slice(2)) {
  const f = dir + name + '.design.json'; if (!existsSync(f)) { console.log(name, 'missing'); continue; }
  if (passes(name)) { console.log(name, 'already passes'); continue; }
  const d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); const [x0, y0] = d.spawn_gdi; let ok = null;
  const cands = []; for (let r = 6; r <= 70; r += 6) for (let a = 0; a < 360; a += 30) cands.push([Math.round(x0 - r * Math.cos(a * Math.PI / 180)), Math.round(y0 + r * Math.sin(a * Math.PI / 180))]);
  for (const c of cands) { if (c[0] > -20 || c[0] < -150) continue; d.spawn_gdi = c; d.spawn_nod = [-c[0], c[1]]; writeFileSync(f, JSON.stringify(d, null, 1)); if (passes(name)) { ok = c; break; } }
  if (!ok) { d.spawn_gdi = [x0, y0]; d.spawn_nod = [-x0, y0]; writeFileSync(f, JSON.stringify(d, null, 1)); console.log(name, 'NO flat spot found within 70 m of', x0, y0); } else console.log(name, 'spawn moved to', ok);
}
