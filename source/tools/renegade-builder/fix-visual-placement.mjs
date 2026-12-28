import { KIT_ROOT } from './kit-root.mjs';
// fix-visual-placement.mjs (27 Nov 2026, the owner: objects half in the ground / misplaced; check it on GDI and Nod): moves kit PROPS (design.props, e.g. BUNK, SANDBAG, HEDGHOG, FOOTBLCK) that stand on slopes, pits or rock
// to the nearest FLAT spot. Works on the GDI half (x < 0); the Nod twin (x > 0) is mirrored from it, so both sides are fixed the same. Flat = ground spread under 0.7 m inside the footprint radius,
// no drop over 3 m within radius + 4 m, rock texture share under 0.1, legal by the golden rule (modelProblems), 4 m from every other prop.
// Usage: node fix-visual-placement.mjs <design name> [more]    Backup: designs/<name>.design.json.bak-visplace. Then run check-visual-placement.mjs to see the numbers.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { loadDesign, modelProblems } from './check-models.mjs';
import { terrainMeshes, heightAt } from './terrain-field.mjs';
const RAD = { BUNK: 5, LRG: 4, MED: 3, BARR: 2.5, HEDGHOG: 2.5, FOOTBLCK: 2.5, SANDBAG: 2.5, LAMP: 1.2 };
for (const name of process.argv.slice(2)) {
  const d = loadDesign(name), file = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json', t = d.terrain || {};
  const rockTex = (t.layers && t.layers.rock) || 'l10_cliff1.tga', grid = new Map();
  const mixOf = (m, v) => { const mix = {}; mix[m.passes[0].texture] = 1; for (let k = 1; k < m.passes.length; k++) { const p = m.passes[k], a = p.alpha ? p.alpha[v] : 1; for (const tx in mix) mix[tx] *= 1 - a; mix[p.texture] = (mix[p.texture] || 0) + a; } return mix; };
  for (const m of terrainMeshes(d).filter((q) => /^PW_T\d/.test(q.name))) for (let v = 0; v < m.verts.length; v++) { const [x, y] = m.verts[v]; grid.set(Math.round(x / 2) + ',' + Math.round(y / 2), mixOf(m, v)[rockTex] || 0); }
  const rock = (x, y) => grid.get(Math.round(x / 2) + ',' + Math.round(y / 2)) ?? 0;
  const spread = (x, y, r) => { const hs = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7]].map(([a, b]) => heightAt(d, x + a, y + b)); return Math.max(...hs) - Math.min(...hs); };
  const drop = (x, y, r) => { const z0 = heightAt(d, x, y); let m = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m = Math.max(m, z0 - heightAt(d, x + a * (r + 4), y + b * (r + 4))); return m; };
  // 2 Dec (the owner photo: hedgehogs standing against a cliff wall): no ground rising over 2.5 m within radius + 6 m either
  const rise = (x, y, r) => { const z0 = heightAt(d, x, y); let m = 0; for (let a = 0; a < 360; a += 45) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); for (const q of [r + 2, r + 4, r + 6]) m = Math.max(m, heightAt(d, x + c * q, y + s * q) - z0); } return m; };
  // 2 Dec (s25 design-check: a moved barrier landed in the power plant): props keep 3 m + radius from every building pad (both halves)
  const pads = (d.terrain.flat || []).filter((f) => !/^Emp_/.test(f.key)).flatMap((f) => [f, { min: [-f.max[0], f.min[1]], max: [-f.min[0], f.max[1]] }]), inPad = (x, y, r) => pads.some((f) => x > f.min[0] - 3 - r && x < f.max[0] + 3 + r && y > f.min[1] - 3 - r && y < f.max[1] + 3 + r);
  const ok = (x, y, r) => !inPad(x, y, r) && spread(x, y, r) <= 0.7 && drop(x, y, r) <= 3 && rise(x, y, r) <= 2.5 && rock(x, y) < 0.1 && rock(x + r, y) < 0.2 && rock(x - r, y) < 0.2;
  // 2 Dec (the owner photo: buggy wreck on a concrete block, bunker beside it): props keep radius + 4 m from every vehicle wreck (a wreck is ~5 m long)
  const wrecks = (d.models || []).filter((m) => /^VDX_/i.test(m.model)), onWreck = (x, y, r) => wrecks.some((m) => Math.hypot(m.at[0] - x, m.at[1] - y) < r + 4);
  const props = d.props || []; let moved = 0, failed = 0, before = 0;
  for (const p of props.filter((q) => q.at[0] < 0)) { const r = RAD[p.group] ?? 2.5; /* 2 Dec (INF mouths moved): props on a tunnel ramp or its lids move too */ const onRamp = modelProblems(d, [{ model: "x", at: p.at }]).some((t) => /tunnel ramp/.test(t)); if (!onRamp && ok(p.at[0], p.at[1], r) && !onWreck(p.at[0], p.at[1], r)) continue; before++;
    let best = null; for (let rad = 2; rad <= 30 && !best; rad += 2) for (let a = 0; a < 360 && !best; a += 20) { const x = Math.round((p.at[0] + rad * Math.cos((a * Math.PI) / 180)) * 2) / 2, y = Math.round((p.at[1] + rad * Math.sin((a * Math.PI) / 180)) * 2) / 2;
      if (x > -6 || !ok(x, y, r)) continue; if (props.some((q) => q !== p && Math.hypot(q.at[0] - x, q.at[1] - y) < r + (RAD[q.group] ?? 2.5) + 0.5)) continue; /* 2 Dec s37 (the owner photo: objects inside objects): spacing by real radii, was a flat 4 m */ if (onWreck(x, y, r)) continue; if (modelProblems(d, [{ model: 'cht_barrel', at: [x, y] }]).length) continue; best = { x, y }; }
    // 2 Dec (the owner photo: hedgehog still in the cliff): a prop with no legal spot is removed, Nod twin too
    if (!best) { failed++; const tw0 = props.find((q) => q !== p && q.group === p.group && Math.abs(q.at[0] + p.at[0]) < 0.6 && Math.abs(q.at[1] - p.at[1]) < 0.6); p.drop = true; if (tw0) tw0.drop = true; console.log(`  removed ${p.group} at (${p.at})`); continue; } const old = p.at.slice(); p.at = [best.x, best.y]; const tw = props.find((q) => q !== p && q.group === p.group && Math.abs(q.at[0] + old[0]) < 0.6 && Math.abs(q.at[1] - old[1]) < 0.6); if (tw) tw.at = [-best.x, best.y]; moved++; }
  if (moved || failed) { const keepP = props.filter((q) => !q.drop); props.length = 0; props.push(...keepP); if (!existsSync(file + '.bak-visplace')) copyFileSync(file, file + '.bak-visplace'); const raw = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); raw.props = props; writeFileSync(file, JSON.stringify(raw, null, 2)); }
  console.log(`${name}: ${before} bad props on the GDI half, ${moved} moved (Nod twins mirrored), ${failed} without a flat legal spot`);
}
