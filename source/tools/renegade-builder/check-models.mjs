// check-models.mjs <design>  (25 Nov): golden rule check for placed models (wrecks, fires, campfires): they must not block the ways in and out.
// Min distances (m): harvester run 16, Tiberium field centre 28, flight corridor centre line 22, tunnel ramp centre line 24 (ramp zone only), lane centre lines 7, building pads 12, road centre line 7 + half width.
import { fields, fieldFor } from './tiberium.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isAbsolute } from 'node:path';
const B = fileURLToPath(new URL('./', import.meta.url)).replace(/\\/g, '/'); const name = process.argv[2];
export const loadDesign = (n) => JSON.parse(readFileSync(
  n && isAbsolute(n) && n.endsWith('.design.json') ? n : B + `designs/${n}.design.json`,
  'utf8'
).replace(/^\uFEFF/, ''));
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const pathD = (p, path) => { let m = 1e9; for (let i = 0; i + 1 < path.length; i++) m = Math.min(m, segD(p, path[i], path[i + 1])); return m; };
const mirror = (path) => path.map(([x, y]) => [-x, y]);
export function modelProblems(d, models) { const bad = [];
for (const m of models) { const p = m.at; const tag = `${m.model} at (${p[0]},${p[1]})`;
  for (const [k, v] of Object.entries(d.pads || {})) if (/Refinery/.test(k)) { const run = [v, ...((d.harvester_via || {})[k] || []), fieldFor(d, k)]; if (pathD(p, run) < 16) bad.push(`${tag}: ${pathD(p, run).toFixed(1)} m from the ${k} harvester run (min 16)`); }
  if (fields(d).some((f) => Math.hypot(p[0] - f[0], p[1] - f[1]) < 28)) bad.push(`${tag}: too close to the Tiberium field`);
  for (const k of d.terrain.keep_out || []) for (const path of [k.path, mirror(k.path)]) if (pathD(p, path) < k.w / 2 + 7) bad.push(`${tag}: inside the ${k.why}`);
  for (const t of d.terrain.tunnels || []) for (const path of [t.path, ...(t.mirror ?? d.terrain.mirror ? [mirror(t.path)] : [])]) { const L = path.reduce((s, q, i) => i ? s + Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1]) : 0, 0); if (pathD(p, path) < 24 && (Math.hypot(p[0] - path[0][0], p[1] - path[0][1]) < t.ramp + 14 || Math.hypot(p[0] - path[path.length - 1][0], p[1] - path[path.length - 1][1]) < t.ramp + 14)) bad.push(`${tag}: on a tunnel ramp (${t.name})`); }
  for (const s of d.terrain.open || []) if (s.path) for (const path of [s.path, mirror(s.path)]) if (pathD(p, path) < 7) bad.push(`${tag}: ${pathD(p, path).toFixed(1)} m from a lane centre line (min 7)`);
  for (const r of d.terrain.roads || []) for (const path of [r.path, mirror(r.path)]) if (pathD(p, path) < 7 + r.w / 2) bad.push(`${tag}: on the road`);
  for (const f of d.terrain.flat || []) for (const g of [f, { min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] }]) { const dx = Math.max(g.min[0] - p[0], 0, p[0] - g.max[0]), dy = Math.max(g.min[1] - p[1], 0, p[1] - g.max[1]); const lim = /^Emp_/.test(f.key) ? 3 : 12; /* 2 Dec: emplacement pads are small, 3 m clear is enough */ if (Math.hypot(dx, dy) < lim) bad.push(`${tag}: within ${lim} m of the pad ${f.key}`); } }
return [...new Set(bad)]; }
export function propRouteProblems(design, props) {
  const runs = Object.entries(design.pads ?? {}).filter(([key]) => /Refinery/.test(key))
    .map(([key, dock]) => ({ key, path: [dock, ...(design.harvester_via?.[key] ?? []), fieldFor(design, key)] }));
  const problems = [];
  for (const prop of props) for (const { key, path } of runs) {
    const distance = pathD(prop.at, path);
    if (distance < 10) problems.push(`${prop.group}/${prop.map} at (${prop.at}): ${distance.toFixed(1)} m from the ${key} harvester run (min 10)`);
  }
  return problems;
}
if (process.argv[1] && /check-models\.mjs$/.test(process.argv[1])) { const d = loadDesign(name), models = (d.models || []).filter((m) => /^(VDX_|cht_fire|dsp_firelog|ref_ag_fire)/i.test(m.model)), uniq = modelProblems(d, models);
console.log(uniq.length ? `MODELS: ${uniq.length} problem(s)\n` + uniq.join('\n') : `MODELS OK: ${models.length} wreck/fire models clear of the routes, lanes, ramps, flight corridor, Tiberium and pads`);
// 2 Dec (the owner photo: a lamp post blocked the harvester on snow_owner): solid stock props (lamps, barriers ...) must keep 10 m from each harvester run,
// mirrored side included. A harvester is ~5 m wide and its pathing cuts corners, so a pole at the road edge (7 m) stops it.
const props = d.props || [], pbad = propRouteProblems(d, props);
console.log(pbad.length ? `PROPS: ${pbad.length} problem(s)\n` + pbad.join('\n') : `PROPS OK: ${props.length} props clear of the harvester runs`);
// 2 Dec (the owner photo: humvee wreck hanging off a small knoll, wheels in the air): ground under a wreck's whole footprint + 1.5 m must vary by at most 1.5 m
const { heightAt } = await import('./terrain-field.mjs'); const gbad = [];
for (const m of models.filter((q) => /^VDX_/i.test(q.model))) { const hs = []; for (let a = -4; a <= 4; a += 1) for (let b = -3; b <= 3; b += 1) hs.push(heightAt(d, m.at[0] + a, m.at[1] + b)); const sp = Math.max(...hs) - Math.min(...hs); if (sp > 1.5) gbad.push(`${m.model} at (${m.at}): ground under it varies ${sp.toFixed(1)} m (max 1.5)`); }
console.log(gbad.length ? `WRECK GROUND: ${gbad.length} problem(s)\n` + gbad.join('\n') : 'WRECK GROUND OK: every wreck sits on flat ground');
// 2 Dec s37 (the owner photo: objects inside objects): props, wrecks, spawners and building pads must not overlap (real footprint radii)
 const { overlaps } = await import('./check-overlap-objects.mjs'); const obad = overlaps(d); console.log(obad.length ? `OBJECT OVERLAPS: ${obad.length} (run check-overlap-objects.mjs ${name} --fix)\n` + obad.map((v) => `${v.a.name} (${v.a.at}) x ${v.b.name}: ${v.dist.toFixed(1)} m, need ${v.need.toFixed(1)}`).join('\n') :'OBJECT OVERLAPS OK: no object inside another');
process.exit(uniq.length || pbad.length || gbad.length || obad.length ? 1 : 0); }
