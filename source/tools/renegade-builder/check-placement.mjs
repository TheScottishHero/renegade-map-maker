// check-placement.mjs (25 Nov 2026): do placed MODELS sit on the ground? the owner: blown up vehicles must sit on the map correctly, objects planted not just placed, no gaps.
// For each wreck (VDX_*) it repeats the build's plane fit (peniswar-build.mjs: tilt to the ground under a 4.4 x 2.6 m footprint, lift 0.12 m) and measures, at the 8 footprint points, the gap between
// the wreck's underside plane and the real ground: FLOAT = plane above ground (a visible gap under that corner), DIG = ground above the plane (the body is inside the hill). Ordinary models use the transformed underside footprint where available.
// Limits: float over 0.6 m or dig over 0.3 m on a wreck = problem; spread over 1.4 m on another model = problem. Prints the worst few with the position. Exit 7 when any problem.
// Usage: node check-placement.mjs <design name>
import { grounding, groundSampler } from './placement-quality.mjs';
import { readModelNorms } from '../map-lab/metrics.mjs';
import { loadDesign } from './check-models.mjs';
import { heightAt } from './terrain-field.mjs';
const d = loadDesign(process.argv[2]), bad = []; let nW = 0, nO = 0;
const norms = readModelNorms(), ground = groundSampler(d);
for (const m of [...(d.models ?? []), ...(d.props ?? []).filter(p => p.model)]) { const c = m.at, gh = (x, y) => heightAt(d, x, y);
  if (/^VDX_/i.test(m.model) && m.z === undefined) { nW++; const r = ((m.deg ?? (m.yaw || 0) * 90) * Math.PI) / 180, F = [Math.cos(r), Math.sin(r)], Rr = [-F[1], F[0]], pts = [[2.2, 0], [-2.2, 0], [0, 1.3], [0, -1.3], [2.2, 1.3], [2.2, -1.3], [-2.2, 1.3], [-2.2, -1.3]].map(([f, q]) => [f, q, gh(c[0] + F[0] * f + Rr[0] * q, c[1] + F[1] * f + Rr[1] * q)]);
    const gf = (pts[0][2] - pts[1][2]) / 4.4, gr = (pts[2][2] - pts[3][2]) / 2.6, zc = pts.reduce((a, p) => a + p[2], 0) / pts.length; let lift = 0; for (const [f, q, gz] of pts) lift = Math.max(lift, gz - (zc + gf * f + gr * q));
    let fl = 0, dg = 0; for (const [f, q, gz] of pts) { const plane = zc + lift + 0.12 + gf * f + gr * q; fl = Math.max(fl, plane - gz); dg = Math.max(dg, gz - plane); }
    const tilt = (Math.atan(Math.hypot(gf, gr)) * 180) / Math.PI; if (fl > 0.6 || dg > 0.3) bad.push({ model: m.model, at: c, float: fl, dig: dg, tilt }); m._f = { fl, dg, tilt }; }
  else if (!/^(cht_fire|e_19)/i.test(m.model)) {
    nO++;
    const result = grounding(m, ground, norms);
    if (result.status === 'floating' || result.status === 'sunk' || result.status === 'uneven') bad.push({ model: m.model, at: c, ...result });
  }
}
const wr = (d.models || []).filter((m) => m._f); const worst = wr.length ? wr.reduce((a, m) => (m._f.fl > a.fl ? m._f : a), { fl: 0 }) : null;
console.log(`${process.argv[2]}: ${nW} wrecks (worst float ${worst ? worst.fl.toFixed(2) : 0} m, steepest tilt ${wr.length ? Math.max(...wr.map((m) => m._f.tilt)).toFixed(0) : 0} deg), ${nO} other models: ${bad.length} placement problems`);
for (const b of bad.slice(0, 8)) console.log(`   ${b.model} at (${b.at.map((v) => v.toFixed(0))}): ${b.status ? b.status + ' (float ' + b.float.toFixed(2) + ' m, dig ' + b.dig.toFixed(2) + ' m, usual origin gap ' + (b.usualGap ?? 'unknown') + ')' : 'float ' + b.float.toFixed(2) + ' m, dig ' + b.dig.toFixed(2) + ' m, tilt ' + b.tilt.toFixed(0) + ' deg'}`);
process.exit(bad.length ? 7 : 0);
