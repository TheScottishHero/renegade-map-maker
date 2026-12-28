import { KIT_ROOT } from './kit-root.mjs';
// check-overlap-objects.mjs (2 Dec 2026, the owner photo: "objects inside objects" - hedgehogs through a concrete block and each other, beside a building and a wreck).
// Every placed object as a circle of its real footprint radius: kit props (design.props, by group), wrecks (VDX_ ~3.5 m), spawners (emplacements/turrets 3 m),
// building pads (terrain.flat boxes, both halves). Two objects overlap when their circles (or circle and pad box) come closer than 0.5 m. Lists every overlap.
// Usage: node check-overlap-objects.mjs <design> [--json out.json]   Exit 1 when there are overlaps.
import { writeFileSync, readFileSync as rfs } from 'node:fs';
import { isAbsolute } from 'node:path';
// own loader (check-models.mjs imports this file; importing it back would deadlock)
const loadDesign = (n) => JSON.parse(rfs(isAbsolute(n) ? n : new URL(`./designs/${n}.design.json`, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
export const RAD = { BUNK: 5, LRG: 4, MED: 3, BARR: 2.5, HEDGHOG: 2.5, FOOTBLCK: 2.5, SANDBAG: 2.5, LAMP: 1.2 };
export function objectsOf(d) { const o = [];
  for (const p of d.props || []) o.push({ kind: 'prop', name: p.group, at: p.at, r: RAD[p.group] ?? 2.5, ref: p });
  for (const m of d.models || []) if (/^VDX_/i.test(m.model)) o.push({ kind: 'wreck', name: m.model, at: m.at, r: 3.5, ref: m });
  for (const [x, y, only] of d.turrets || []) for (const [team, at] of only ? [[only, [x, y]]] : [['GDI', [x, y]], ['NOD', [-x, y]]]) if (d.turret_teams?.includes(team) ?? true) o.push({ kind: 'tower', name: team + ' tower', at, r: 3, ref: null });
  for (const s of d.spawners || []) for (const at of [s.at, ...(d.terrain.mirror && s.mirror !== false ? [[-s.at[0], s.at[1]]] : [])]) o.push({ kind: 'spawner', name: s.preset || s.name || 'spawner', at, r: 3, ref: s });
  return o; }
export function padsOf(d) { return (d.terrain.flat || []).filter((f) => !/^Emp_/.test(f.key)).flatMap((f) => [{ key: f.key, min: f.min, max: f.max }, { key: f.key + '(mirror)', min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] }]); }
export function overlaps(d, gap = 0.5) { const o = objectsOf(d), pads = padsOf(d), out = [];
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) { const a = o[i], b = o[j]; if (a.kind === 'spawner' && b.kind === 'spawner') continue; const dd = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]); if (dd < a.r + b.r + gap) out.push({ a, b, dist: dd, need: a.r + b.r + gap }); }
  for (const a of o) if (a.kind !== 'spawner') for (const p of pads) { const dx = Math.max(p.min[0] - a.at[0], 0, a.at[0] - p.max[0]), dy = Math.max(p.min[1] - a.at[1], 0, a.at[1] - p.max[1]), dd = Math.hypot(dx, dy); if (dd < a.r + gap) out.push({ a, b: { kind: 'building', name: p.key, at: [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2] }, dist: dd, need: a.r + gap }); }
  return out; }
// --fix: push the SMALLER prop of each overlapping pair straight away from the other until clear (GDI half x < 0 only; its Nod twin is mirrored). Wrecks, spawners and
// buildings never move. Up to 30 passes. Writes the design (backup .bak-overlap).
import { readFileSync, copyFileSync, existsSync } from 'node:fs';
function fixOverlaps(name) { const file = `${KIT_ROOT}/tools/renegade-builder/designs/${name}.design.json`, raw = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')), d = loadDesign(name); let moved = 0;
  for (let pass = 0; pass < 30; pass++) { const ov = overlaps(d).filter((v) => v.a.at[0] < 0 || v.b.at[0] < 0); if (!ov.length) break;
    for (const v of ov) { let m = null, o = null; const mov = (x) => x.kind === 'prop' && x.at[0] < 0; if (mov(v.a) && mov(v.b)) [m, o] = v.a.r <= v.b.r ? [v.a, v.b] : [v.b, v.a]; else if (mov(v.a)) [m, o] = [v.a, v.b]; else if (mov(v.b)) [m, o] = [v.b, v.a]; else continue;
      let ux = m.at[0] - o.at[0], uy = m.at[1] - o.at[1], L = Math.hypot(ux, uy); if (L < 0.01) { ux = -1; uy = 0; L = 1; } const step = v.need - v.dist + 0.3; const old = m.ref.at.slice();
      m.ref.at = [Math.min(-6, Math.round((old[0] + ux / L * step) * 2) / 2), Math.round((old[1] + uy / L * step) * 2) / 2]; m.at = m.ref.at;
      const tw = (d.props || []).find((q) => q !== m.ref && q.group === m.ref.group && Math.abs(q.at[0] + old[0]) < 0.6 && Math.abs(q.at[1] - old[1]) < 0.6); if (tw) tw.at = [-m.ref.at[0], m.ref.at[1]]; moved++; } }
  if (moved) { if (!existsSync(file + '.bak-overlap')) copyFileSync(file, file + '.bak-overlap'); raw.props = d.props; writeFileSync(file, JSON.stringify(raw, null, 2)); }
  console.log(`${name}: ${moved} prop moves`); }
if (process.argv.includes('--fix')) fixOverlaps(process.argv[2]);
if (process.argv[1] && /check-overlap-objects\.mjs$/.test(process.argv[1])) { const d = loadDesign(process.argv[2]), ov = overlaps(d);
  console.log(ov.length ? `OBJECT OVERLAPS: ${ov.length}` : 'OBJECT OVERLAPS: none');
  for (const v of ov) console.log(`  ${v.a.name} (${v.a.at}) x ${v.b.name} (${v.b.at.map((q) => Math.round(q * 10) / 10)}): ${v.dist.toFixed(1)} m apart, need ${v.need.toFixed(1)}`);
  const jo = process.argv.indexOf('--json'); if (jo > 0) writeFileSync(process.argv[jo + 1], JSON.stringify(ov.map((v) => ({ a: v.a.name, at: v.a.at, b: v.b.name, bt: v.b.at, dist: v.dist })), null, 2));
  process.exit(ov.length ? 1 : 0); }
