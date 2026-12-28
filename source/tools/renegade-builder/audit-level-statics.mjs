import { KIT_ROOT } from './kit-root.mjs';
// audit-level-statics.mjs (7 Dec 2026): checks every STATIC object in a built level against the ground under it.
// Uses list-static-objects.mjs to read the level's .lsd, and grounding() from placement-quality.mjs (the same rule the design checker uses).
// Flags floating (underside over 1.4 m above ground), sunk (under 1.4 m below) and uneven objects.
// Usage: node audit-level-statics.mjs <built mix> <design name> [--json out.json] [--model DSP_ROCK]
// Exit: 0 clean, 1 flagged objects found, 2 cannot read input.
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { groundSampler, grounding } from './placement-quality.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { underEntry, allUnder, missionPiece } from './under-props.mjs';
import { loadMissionModels, missionObjects } from './mission-models.mjs';
import { fileURLToPath } from 'node:url';

// Building parts (stock base kits: MG*, MN*, MP*, REF_*, SHUNT, C_PENISWAR) sit relative to their building, so a ground test on them is not meaningful.
const BUILDING_PART = /^(MG|MN|MP|WEP#|REF_|SHUNT|C_PENISWAR|PWS[0-9A-F]{8}$|DR_[123]$)/i;   // PWS = mission pieces, checked by mission-footing.mjs
// 7 Dec: pines are checked by their trunk on the built terrain (check-snow-pines.mjs). Their mesh-bottom norm comes from two stock maps and is wrong.
export function isFreeProp(o) { return !BUILDING_PART.test(o.model) && !/^PINE_SNO$/i.test(o.model); }

export function cityMissionCheck(objects, expected) {
  const matched = new Set(), missing = [];
  for (const instance of expected) {
    const translation = [3, 7, 11].map((index) => instance.transform[index]);
    const found = objects.find((object) => !matched.has(object) &&
      object.name.toLowerCase() === instance.name.toLowerCase() &&
      Math.hypot(...object.at.map((value, axis) => value - translation[axis])) < 0.03);
    if (found) matched.add(found);
    else missing.push({ kind: 'missing', model: instance.name, at: translation, float: 0, dig: 0 });
  }
  return { matched, missing };
}

export function auditStatics(objs, d, norms = {}, { all = false } = {}) {
  const ground = groundSampler(d);
  const flags = [];
  for (const o of objs) {
    if (!all && !isFreeProp(o)) continue;
    if (missionPiece(d, o.model)) continue;
    const u = underEntry(allUnder(d), o.model, o.at);
    if (u && Math.abs(o.at[2] - u.z) < 0.25) continue;   // some models sit their origin 0.15 m under their feet   // underground and where the design put it (object-ground-check.mjs tests the floor)
    const g = grounding({ model: o.model, at: [o.at[0], o.at[1]], z: o.at[2], sink: 0, r: 1.2 }, ground, norms)   // built origin already includes the sink;
    if (g.status === 'floating' || g.status === 'sunk' || g.status === 'uneven') {
      flags.push({ kind: g.status, name: o.name, model: o.model, at: o.at, float: +(g.float ?? 0).toFixed(2), dig: +(g.dig ?? 0).toFixed(2), offset: o.offset });
    }
  }
  return flags;
}

if (process.argv[1] && /audit-level-statics\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  let m, d;
  try { m = readMix(args[0]); d = loadDesignFile(args[1]); } catch (e) { console.log('CANNOT READ INPUT: ' + e.message); process.exit(2); }
  const lsd = m.entries.find((x) => /\.lsd$/i.test(x.name));
  if (!lsd) { console.log('NO .lsd IN MIX'); process.exit(2); }
  let objs = listStaticObjects(Buffer.from(lsd.data));
  if (arg('--model')) objs = objs.filter((o) => o.model.toUpperCase().startsWith(arg('--model').toUpperCase()));
  let norms = {};
  try { norms = JSON.parse(fs.readFileSync((KIT_ROOT + '/updateforclaude/research/map-lessons/model-norms.json'), 'utf8')); } catch { /* grounding falls back to defaults */ }
  const all = args.includes('--all');
  const checked = all ? objs : objs.filter(isFreeProp);
  const expected = d.cityPlan ? missionObjects(loadMissionModels(d.extra_models,
    fileURLToPath(new URL('../game-data', import.meta.url))).placements) : [];
  const { matched, missing } = cityMissionCheck(objs, expected);
  // mission-footing checks the world footprint; the stored transform is relative to donor geometry.
  const flags = [...auditStatics(objs.filter((obj) => !matched.has(obj)), d, norms, { all }), ...missing];
  console.log(`STATIC OBJECTS CHECKED: ${checked.length} of ${objs.length} (free props only unless --all); FLAGGED: ${flags.length}`);
  for (const f of flags) console.log(`  ${f.kind.toUpperCase()} ${f.model} at ${f.at.join(', ')} (float ${f.float}, dig ${f.dig})`);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ checked: checked.length, flagged: flags }, null, 2));
  process.exit(flags.length ? 1 : 0);
}
