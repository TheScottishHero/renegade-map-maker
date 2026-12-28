// check-map-rules.mjs (3 Dec 2026, the owner: "we locked some new things down like the towers etc, ensure that's in the local AI runbook"):
// the locked map rules as a pass/fail check. Rules in words: bible/core/MAP-DESIGN-RULES.md. Read-only.
// Usage: node check-map-rules.mjs <design>      (last line: RULES OK or RULES FAILED <n>)
import { readFileSync } from 'node:fs';
import { KIND } from './turrets.mjs';
import { layout } from './network-map.mjs';
import { tunnelReach } from './tunnel-reach.mjs';
import { sight } from './sight.mjs';
import { anchorShare, emptyShare, groundSampler } from './placement-quality.mjs';

export function checkRules(d) {
  const fail = [], note = [];
  const snow = d.npc_spawners?.find((s) => s.script === 'dp88_randomWeather')?.params.split(',').slice(10, 12).map(Number) ?? [0, 0];
  if (snow.some((n) => n > 0)) fail.push('falling snow is on (costs frame rate): run apply-weather.mjs <design> clear');
  if (!KIND.GDI.drop_scripts.includes('M00_Disable_Transition')) fail.push('GDI tower preset must leave M00_Disable_Transition off (crashes the game when shot)');
  const turrets = d.turrets ?? [];     // west half; each has a Nod twin
  if (turrets.length > 2) fail.push(`${turrets.length} mini towers per side: at most 2`);
  const cover = [...(d.models ?? []).filter((m) => /rock/i.test(m.model)), ...(d.props ?? [])];
  for (const [x, y] of turrets) for (const s of [1, -1]) {
    if (!cover.some((c) => Math.hypot(c.at[0] - s * x, c.at[1] - y) <= 9)) fail.push(`tower at (${s * x},${y}) has no cover within 9 m`);
  }
  if (d.tiberium && !(d.tiberium_mirror && d.tiberium[0] < 0)) fail.push('each side needs its own Tiberium field');
  const network = d.terrain?.network;
  const scenery = [...(d.models ?? []), ...(d.props ?? [])].filter(p => !/^cht_fire|e_19/i.test(p.model ?? ''));
  const anchors = anchorShare(scenery, groundSampler(d));
  const empty = emptyShare(d);
  note.push(`prop anchor share ${Math.round(anchors * 100)}%; empty ground ${Math.round(empty * 100)}%`);
  const measure = (d.mapRules?.community ?? []).filter(m => Number.isFinite(m.staticsPerHa));
  if (measure.length) {
    const target = Math.min(...measure.map(m => m.staticsPerHa));
    note.push(`community HD static density context ${target}/ha; includes terrain and visibility meshes, not a placed-prop threshold`);
  }
  const minGap = d.mapRules?.spacing?.minimumM;
  if (Number.isFinite(minGap)) {
    const points = [...(d.models ?? []), ...(d.props ?? [])].filter(p => p.at && !/^(cht_fire|e_19)/i.test(p.model ?? ''));
    let closest = Infinity;
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++)
      closest = Math.min(closest, Math.hypot(points[i].at[0] - points[j].at[0], points[i].at[1] - points[j].at[1]));
    note.push(`closest scenery centres ${Number.isFinite(closest) ? closest.toFixed(1) : 'n/a'} m; trial minimum ${minGap} m`);
    if (closest < minGap) fail.push(`scenery centres ${closest.toFixed(1)} m apart; trial minimum ${minGap} m`);
  }
  if (network?.tunnels) {
    const far = tunnelReach(d).worst;
    if (far > 60) fail.push(`a tunnel point is ${far} m from a way up: at most 60`);
    const open = layout(d).ramps.filter((r) => !r.cover).length;
    if (open) fail.push(`${open} stone ramp openings: every way down starts inside a mountain (cover: true)`);
    if ((network.slope ?? 0.62) > 0.62) fail.push('hill slopes steeper than infantry can walk: network.slope at most 0.62');
    for (const team of [/^GDI_/, /^(Nod_|Hand_of_Nod)/]) {
      const at = Object.entries(d.pads ?? {}).filter(([k]) => team.test(k)).map(([, p]) => p);
      const far = Math.max(0, ...at.flatMap((a) => at.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
      if (far > 150) fail.push(`base buildings ${Math.round(far)} m apart: keep each base within 150 m`);
    }
    note.push(`${sight(d)}% of the field in view`);
  }
  return { fail, note };
}

if (process.argv[1]?.endsWith('check-map-rules.mjs')) {
  const r = checkRules(JSON.parse(readFileSync(new URL(`./designs/${process.argv[2]}.design.json`, import.meta.url), 'utf8')));
  for (const f of r.fail) console.log('FAIL ' + f);
  for (const n of r.note) console.log('note ' + n);
  console.log(r.fail.length ? `RULES FAILED ${r.fail.length}` : 'RULES OK');
  process.exit(r.fail.length ? 1 : 0);
}
