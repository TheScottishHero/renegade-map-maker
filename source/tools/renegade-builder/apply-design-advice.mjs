import { KIT_ROOT } from './kit-root.mjs';
// apply-design-advice.mjs (25 Nov): turn the chat bridge's tactical layout (design-advice/<theme>.json) into a design, mirror the props, and prune whatever design-check rejects.
// Usage: node apply-design-advice.mjs <theme> <base-design-name> <advice.json> <out-design-name>
//   e.g.   node apply-design-advice.mjs snow snow-glacier-pass ..\..\updateforclaude\research\design-advice\snow.json snow-glacier-pass-b
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const B = (KIT_ROOT + '/tools/renegade-builder/');
const [theme, baseName, advicePath, outName] = process.argv.slice(2);
if (!outName) { console.error('usage: node apply-design-advice.mjs <theme> <base-design> <advice.json> <out-design>'); process.exit(1); }
const rd = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const kits = rd(B + 'theme-kits.json')[theme], base = rd(B + `designs/${baseName}.design.json`), adv = rd(advicePath);
const areas = (adv.areas || []).filter((a) => a && (a.mounds || a.rocks || a.props));
const mir = (p) => ({ ...p, at: [-p.at[0], p.at[1]], yaw: ((180 - (p.yaw || 0)) % 360 + 360) % 360 });
const inside = (x, y) => x <= -4 && x >= -118 && Math.abs(y) <= 118;   // west half only, inside the allowed region
const build = (keep) => { const d = JSON.parse(JSON.stringify(base)); d.name = outName; d.terrain.mounds = [...base.terrain.mounds]; d.terrain.rocks = [...base.terrain.rocks];
  d.props = (base.props || []).filter((p) => p.group === 'BARR' || p.group === 'LAMP');   // keep the base-edge barricades only, drop our own battle props
  const notes = [];
  keep.forEach((a, i) => { for (const m of a.mounds || []) if (inside(...m.c)) d.terrain.mounds.push(m); for (const r of a.rocks || []) if (inside(...r.c)) d.terrain.rocks.push(r);
    for (const p of a.props || []) { const k = kits[p.kit]; if (!k || !inside(...p.at)) continue; const pr = { ...k, at: p.at.map((v) => +v.toFixed(1)), yaw: Math.round(p.yaw || 0) }; d.props.push(pr, mir(pr)); }
    notes.push(`${a.name} (${a.purpose})`); });
  d.note += ` Layout advice from the chat bridge (25 Nov): ${notes.join('; ')}.`; return d; };
const check = (d) => { writeFileSync(B + `designs/${outName}.design.json`, JSON.stringify(d, null, 1)); try { return { ok: true, out: execFileSync('node', [B + 'design-check.mjs', `designs/${outName}.design.json`], { cwd: B, encoding: 'utf8' }) }; } catch (e) { return { ok: false, out: (e.stdout || '') + '' }; } };
let keep = [...areas], pruned = [];
for (let round = 0; round < 40; round++) { const d = build(keep), r = check(d); if (r.ok) { console.log(`design ${outName}: PASS after ${round} prune rounds; areas ${keep.length}/${areas.length}; props ${d.props.length}; mounds ${d.terrain.mounds.length}; rocks ${d.terrain.rocks.length}`); if (pruned.length) console.log('pruned:', pruned.join(' | ')); process.exit(0); }
  const errs = r.out.split(/\r?\n/).filter((l) => /^ERROR/.test(l)); const propErr = [...errs.join('\n').matchAll(/prop (\S+) at \((-?[\d.]+),(-?[\d.]+)\)/g)];
  if (propErr.length) { const bad = new Set(propErr.map((m) => `${Math.abs(+m[2])},${+m[3]}`)); keep = keep.map((a) => ({ ...a, props: (a.props || []).filter((p) => { const k = `${Math.abs(+p.at[0].toFixed(1))},${+p.at[1].toFixed(1)}`; if (bad.has(k)) { pruned.push(`${a.name}: ${p.kit} at ${p.at}`); return false; } return true; }) })); }
  else { const last = keep.pop(); pruned.push(`AREA dropped (terrain error): ${last ? last.name : '?'} <- ${errs[0]}`); if (!last) break; } }
console.log('could not reach a passing design; last errors:'); process.exit(2);