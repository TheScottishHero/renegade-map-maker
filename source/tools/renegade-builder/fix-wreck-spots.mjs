import { KIT_ROOT } from './kit-root.mjs';
// fix-wreck-spots.mjs (25 Nov 2026): move every wreck (VDX_*) of a design to a FLAT spot so it rests on the ground (check-placement.mjs: float and tilt). the owner: blown up vehicles must sit correctly.
// For each wreck on the left half (x<0) it searches up to 16 m around its current spot and 8 headings for the lowest cost = float + 0.5 * tilt(rad) + 0.01 * distance, requiring float <= 0.35 m,
// tilt <= 12 degrees and the golden rule (modelProblems: routes, lanes, ramps, flight corridor, Tiberium, pads). The mirror twin (x>0, deg 180 - deg) and the fire beside it follow.
// Usage: node fix-wreck-spots.mjs <design name> [more names...]   (writes the design; copy kept once as <design>.design.json.bak-wrecks)
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { loadDesign, modelProblems } from './check-models.mjs';
import { heightAt } from './terrain-field.mjs';
const PTS = [[2.2, 0], [-2.2, 0], [0, 1.3], [0, -1.3], [2.2, 1.3], [2.2, -1.3], [-2.2, 1.3], [-2.2, -1.3]];
const fit = (d, x, y, deg) => { const r = (deg * Math.PI) / 180, F = [Math.cos(r), Math.sin(r)], Rr = [-F[1], F[0]], p = PTS.map(([f, q]) => [f, q, heightAt(d, x + F[0] * f + Rr[0] * q, y + F[1] * f + Rr[1] * q)]);
  const gf = (p[0][2] - p[1][2]) / 4.4, gr = (p[2][2] - p[3][2]) / 2.6, zc = p.reduce((a, v) => a + v[2], 0) / p.length; let lift = 0; for (const [f, q, gz] of p) lift = Math.max(lift, gz - (zc + gf * f + gr * q));
  let fl = 0; for (const [f, q, gz] of p) fl = Math.max(fl, zc + lift + 0.12 + gf * f + gr * q - gz); return { fl, tilt: Math.atan(Math.hypot(gf, gr)) }; };
for (const name of process.argv.slice(2)) { const d = loadDesign(name), file = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json'; let moved = 0, failed = 0; const ms = d.models || [];
  for (const m of ms.filter((q) => /^VDX_/i.test(q.model) && q.at[0] < 0)) { const cur = fit(d, m.at[0], m.at[1], m.deg ?? 0); let best = { cost: 1e9 };
    for (let r = 0; r <= 26; r += 2) for (let a = 0; a < (r ? 360 : 1); a += 20) for (let h = 0; h < 360; h += 45) { const x = Math.round((m.at[0] + r * Math.cos((a * Math.PI) / 180)) * 2) / 2, y = Math.round((m.at[1] + r * Math.sin((a * Math.PI) / 180)) * 2) / 2; if (x > -24 || x < -118 || Math.abs(y) > 128) continue;
      const f = fit(d, x, y, h); if (f.fl > 0.35 || f.tilt > 0.21) continue; const c = f.fl + 0.5 * f.tilt + 0.01 * r; if (c >= best.cost) continue; if (modelProblems(d, [{ model: m.model, at: [x, y] }, { model: 'cht_fire', at: [x + 1.2, y + 1.2] }]).length) continue; best = { cost: c, x, y, h, f }; }
    if (best.cost === 1e9) { failed++; console.log(`  no flat legal spot near (${m.at}) for ${m.model} (now float ${cur.fl.toFixed(2)}, tilt ${(cur.tilt * 57.3).toFixed(0)} deg)`); continue; }
    const old = m.at.slice(); const fire = ms.find((q) => /^cht_fire/i.test(q.model) && Math.hypot(q.at[0] - old[0], q.at[1] - old[1]) < 3);
    m.at = [best.x, best.y]; m.deg = best.h; if (fire) fire.at = [+(best.x + 1.2).toFixed(1), +(best.y + 1.2).toFixed(1)];
    const tw = ms.find((q) => q !== m && q.model === m.model && Math.abs(q.at[0] + old[0]) < 0.6 && Math.abs(q.at[1] - old[1]) < 0.6); if (tw) { tw.at = [-best.x, best.y]; tw.deg = (180 - best.h + 360) % 360; const tf = ms.find((q) => /^cht_fire/i.test(q.model) && Math.hypot(q.at[0] - -old[0], q.at[1] - old[1]) < 3); if (tf) tf.at = [-(fire ? fire.at[0] : best.x + 1.2), fire ? fire.at[1] : best.y + 1.2]; }
    moved++; }
  // small models (campfire logs): a flat spot with a ground spread under 0.5 m inside 1.2 m, within 12 m, golden rule legal; the mirror twin follows
  for (const m of ms.filter((q) => /^dsp_firelog/i.test(q.model) && q.at[0] < 0)) { const spread = (x, y) => { const hs = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([p, q2]) => heightAt(d, x + p, y + q2)); return Math.max(...hs) - Math.min(...hs); };
    if (spread(m.at[0], m.at[1]) <= 0.5) continue; let best = null; for (let r = 2; r <= 12; r += 2) for (let a = 0; a < 360; a += 30) { const x = Math.round((m.at[0] + r * Math.cos((a * Math.PI) / 180)) * 2) / 2, y = Math.round((m.at[1] + r * Math.sin((a * Math.PI) / 180)) * 2) / 2; if (x > -24 || x < -118 || Math.abs(y) > 128) continue; const sp = spread(x, y); if (sp > 0.5 || (best && sp + 0.02 * r >= best.c)) continue; if (modelProblems(d, [{ model: m.model, at: [x, y] }]).length) continue; best = { x, y, c: sp + 0.02 * r }; }
    if (!best) { failed++; continue; } const old = m.at.slice(); m.at = [best.x, best.y]; const tw = ms.find((q) => q !== m && q.model === m.model && Math.abs(q.at[0] + old[0]) < 0.6 && Math.abs(q.at[1] - old[1]) < 0.6); if (tw) tw.at = [-best.x, best.y]; moved++; }
  if (moved) { if (!existsSync(file + '.bak-wrecks')) copyFileSync(file, file + '.bak-wrecks'); const raw = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); raw.models = ms.map((q) => { const { _f, ...rest } = q; return rest; }); writeFileSync(file, JSON.stringify(raw, null, 1)); }
  console.log(`${name}: ${moved} wrecks moved to flat spots (plus mirror twins), ${failed} without a legal flat spot`); }
