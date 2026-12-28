import { KIT_ROOT } from './kit-root.mjs';
// check-object-placement.mjs (7 Dec 2026, the owner: rocks were floating; need a tool that finds misplaced objects before a build).
// Checks one design and lists every problem it finds:
//   floating / sunk / uneven  - a model whose underside is more than 1.4 m above or below the ground under it (uses grounding() from placement-quality.mjs)
//   overlap                   - two objects closer than their radii (props, wrecks, spawners, towers) (uses overlaps() from check-overlap-objects.mjs)
//   pad-gap                   - two building pads closer than 8 m apart (the stock median gap is 6 m; airstrip against refinery was 0 m before)
// Usage: node check-object-placement.mjs <design-name-or-path> [--json out.json]
// Exit 0 when clean, 1 when any problem is found, 2 when the design cannot be read.
import { readFileSync, writeFileSync } from 'node:fs';
import fs from 'node:fs';
import { groundSampler, grounding } from './placement-quality.mjs';
import { overlaps } from './check-overlap-objects.mjs';
import { heightAt } from './terrain-field.mjs';
const flatHeight = (d) => (d?.terrain && d.extent ? (x, y) => heightAt(d, x, y) : null);

const readNorms = () => JSON.parse(readFileSync((KIT_ROOT + '/updateforclaude/research/map-lessons/model-norms.json'), 'utf8'));
const PAD_GAP = 8;
// 12 Dec 2026 (the owner: Faultline crashed at load - the Obelisk fired at emplacement guns spawned 20 m from it).
// Emplacement guns (rocket/cannon/gun spawners) must spawn outside every base defence's range, or the defence shoots them at load.
export const DEFENCE_RANGE = { big: 100, small: 70 };   // Obelisk / AGT; turrets / guard towers (conservative)
export function defencesOf(d) {
  const out = [];
  for (const [k, at] of Object.entries(d.pads || {})) if (/Obelisk|Advanced_Guard_Tower/.test(k)) out.push({ what: k, at, r: DEFENCE_RANGE.big });
  for (const t of d.turrets || []) { out.push({ what: 'turret', at: t, r: DEFENCE_RANGE.small }); out.push({ what: 'turret', at: [-t[0], t[1]], r: DEFENCE_RANGE.small }); }
  return out;
}
// Same defences with their team (turret pairs: west = GDI tower, mirrored east = Nod turret, unless the third value names one team).
export function defenceTeams(d) {
  const out = [];
  for (const [k, at] of Object.entries(d.pads || {})) if (/Obelisk|Advanced_Guard_Tower/.test(k)) out.push({ what: k, team: /Obelisk|Nod/i.test(k) ? 'NOD' : 'GDI', at, r: DEFENCE_RANGE.big });
  for (const [x, y, only] of d.turrets || []) {
    if (only) { out.push({ what: only + ' turret', team: only, at: [x, y], r: DEFENCE_RANGE.small }); continue; }
    out.push({ what: 'GDI tower', team: 'GDI', at: [x, y], r: DEFENCE_RANGE.small }); out.push({ what: 'Nod turret', team: 'NOD', at: [-x, y], r: DEFENCE_RANGE.small });
  }
  return out;
}
export function emplacementsOf(d) {
  const out = [];
  for (const s of d.spawners || []) if (/Emplacement/i.test(s.preset || '')) { out.push({ s, at: s.at }); if (s.mirror !== false) out.push({ s, at: [-s.at[0], s.at[1]], twin: true }); }
  return out;
}
export function inDefenceRange(d, at) {
  return defencesOf(d).filter((f) => Math.hypot(f.at[0] - at[0], f.at[1] - at[1]) < f.r);
}
const ROCK_BASELINE = 0.01;   // origin height above ground of rock1 and rock2 in the design (confirmed in game)
// Stock origin gaps: median floor gap per model from the measured stock props. A model is used only with 3+ samples that agree within 1 m.
const STOCK_PROPS = (KIT_ROOT + '/updateforclaude/research/map-lessons/dataset-props-measured.jsonl');
export function stockOriginGaps(file = STOCK_PROPS) {
  const by = {};
  try { for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (!l) continue; let r; try { r = JSON.parse(l); } catch { continue; } const g = r.floorGapM; if (g == null || !r.model) continue; (by[r.model.toLowerCase()] ||= []).push(g); } } catch { return {}; }
  const out = {};
  for (const [k, a] of Object.entries(by)) { a.sort((x, y) => x - y); if (a.length >= 3 && a[a.length - 1] - a[0] <= 1.0) out[k] = a[a.length >> 1]; }
  return out;
}

export function loadDesignFile(nameOrPath) {
  const path = /[\\/]|\.json$/.test(nameOrPath) ? nameOrPath : `${KIT_ROOT}/tools/renegade-builder/designs/${nameOrPath}.design.json`;
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}

// Models: every design model except wrecks (wrecks use the desert wreck rules in build) and mounted items.
export function checkPlacement(d, norms = readNorms()) {
  const problems = [];
  const ground = groundSampler(d);
  for (const m of d.models || []) {
    if (/^VDX_/i.test(m.model || '')) continue;
    if (m.settled) continue;   // settle.mjs stood it on the drawn ground, which is truer than the height formula used here
    if (m.under !== undefined) continue;   // underground: object-ground-check.mjs tests it against its own floor
    const g = grounding({ ...m, model: m.model, r: m.r ?? 1.2 }, ground, norms);
    if (g.status === 'floating' || g.status === 'sunk' || g.status === 'uneven') {
      problems.push({ kind: g.status, what: m.model, at: m.at, z: m.z ?? null, float: +(g.float ?? 0).toFixed(2), dig: +(g.dig ?? 0).toFixed(2) });
    }
  }
  // No origin-height rule. The 7 Dec origin rule (rock origins at ground + 0.01 m) was reverted: it put the mesh bottoms
  // of dsp_rock3/dsp_rock4 about 1.8 m under the ground. Mesh-bottom grounding (above) is the rule that matches the measured offline13 build.
  for (const v of overlaps(d)) {
    problems.push({ kind: 'overlap', what: `${v.a.name} x ${v.b.name}`, at: v.a.at, other: v.b.at, dist: +v.dist.toFixed(1), need: +v.need.toFixed(1) });
  }
  for (const e of emplacementsOf(d)) for (const f of inDefenceRange(d, e.at))
    problems.push({ kind: 'in-defence-range', what: `${e.s.preset} x ${f.what}`, at: e.at, other: f.at, dist: +Math.hypot(f.at[0] - e.at[0], f.at[1] - e.at[1]).toFixed(1), need: f.r });
  // 13 Dec 2026 (the owner, Faultline in game): old-style path tunnels (terrain.tunnels, mesa-legacy template) have none of the
  // tunnel-network fixes - ramps too steep to climb, bare entrances, no texture blending. New maps must use the network generator.
  // A design may opt out only with allow_legacy_tunnels: true (old reference maps).
  {
    const n = d.terrain?.network?.tunnels || {};
    const netHas = [n.halls, n.ramps, n.caves?.halls, n.caves?.mouths].some((a) => a?.length);
    if (d.terrain?.tunnels?.length && !netHas && d.allow_legacy_tunnels !== true)
      problems.push({ kind: 'legacy-tunnels', what: `${d.terrain.tunnels.length} old-style path tunnel(s)`, at: d.terrain.tunnels[0].path?.[0] || [0, 0], fix: 'build from the recipe (network generator + theme), not the mesa-legacy template' });
  }
  // 13 Dec 2026 (the owner: "the base goes on flat. If it's not flat make the base texture flat for it to fit"): every building pad
  // must be flat to 0.3 m over its whole footprint (measured from the terrain generator, 2 m grid).
  {
    const hAt = flatHeight(d);
    if (hAt) for (const f of (d.terrain?.flat || []).filter((f) => f.key && !/^Emp_|_extra$/.test(f.key))) {
      let lo = Infinity, hi = -Infinity;
      const i = f.inset || 0;   // levelled place sites carry a 4 m edge margin that nothing stands on
      for (let x = f.min[0] + i; x <= f.max[0] - i; x += 2) for (let y = f.min[1] + i; y <= f.max[1] - i; y += 2) { const z = hAt(x, y); lo = Math.min(lo, z); hi = Math.max(hi, z); }
      if (hi - lo > 0.3) problems.push({ kind: 'base-not-flat', what: f.key, at: [(f.min[0] + f.max[0]) / 2, (f.min[1] + f.max[1]) / 2], dist: +(hi - lo).toFixed(2), need: 0.3 });
    }
  }
  // 13 Dec 2026 (Faultline crashed at load again): the forward GDI mini tower (-30,0) and its mirrored Nod turret (30,0) were 60 m
  // apart, inside the 70 m range, so they fired at each other at load (shooting the GDI tower crashed the game before).
  // A GDI defence and a Nod defence must be further apart than the bigger range + 10 m.
  for (const a of defenceTeams(d)) for (const b of defenceTeams(d)) if (a.team === 'GDI' && b.team === 'NOD') {
    const dist = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]), need = Math.max(a.r, b.r) + 10;
    if (dist < need) problems.push({ kind: 'defences-face-off', what: `${a.what} x ${b.what}`, at: a.at, other: b.at, dist: +dist.toFixed(1), need });
  }
  // the owner 12 Dec: placed guns are NEUTRAL unless they are a base defence. CnC_Spawner_Gun_Emplacement spawns a Nod-tagged gun
  // (the GDI tower shoots it); only the neutral rocket/cannon emplacement spawners may be used as map guns.
  for (const sp of d.spawners || []) if (/Gun_Emplacement|NOD_.*Emplacement|GDI_.*Emplacement/i.test(sp.preset || ''))
    problems.push({ kind: 'team-emplacement', what: sp.preset, at: sp.at, fix: 'use CnC_Spawner_Rocket_Emplacement or CnC_Spawner_Cannon_Emplacement (neutral)' });
  const pads = (d.terrain?.flat || []).filter((f) => !/^Emp_/.test(f.key) && !/_extra$/.test(f.key));
  for (let i = 0; i < pads.length; i++) for (let j = i + 1; j < pads.length; j++) {
    const a = pads[i], b = pads[j];
    const dx = Math.max(b.min[0] - a.max[0], a.min[0] - b.max[0], 0), dy = Math.max(b.min[1] - a.max[1], a.min[1] - b.max[1], 0);
    const gap = Math.hypot(dx, dy);
    if (gap < PAD_GAP) problems.push({ kind: 'pad-gap', what: `${a.key} x ${b.key}`, gap: +gap.toFixed(1), need: PAD_GAP });
  }
  return problems;
}

if (process.argv[1] && /check-object-placement\.mjs$/.test(process.argv[1])) {
  let d;
  try { d = loadDesignFile(process.argv[2]); } catch (e) { console.log('CANNOT READ DESIGN: ' + e.message); process.exit(2); }
  const problems = checkPlacement(d);
  console.log(problems.length ? `PLACEMENT PROBLEMS: ${problems.length}` : 'PLACEMENT PROBLEMS: none');
  for (const p of problems) console.log('  ' + JSON.stringify(p));
  const jo = process.argv.indexOf('--json');
  if (jo > 0) writeFileSync(process.argv[jo + 1], JSON.stringify(problems, null, 2));
  process.exit(problems.length ? 1 : 0);
}
