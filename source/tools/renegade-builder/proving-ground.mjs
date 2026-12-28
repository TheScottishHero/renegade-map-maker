// proving-ground.mjs (7 Dec 2026, the owner: "a test map with those sections we want to build and test"). One map holding several
// presets, with the loose scenery stripped to make room, and a report of what the map checks say about EACH section.
//   node proving-ground.mjs make <new design> <preset> [preset ...]     picks a base map with room, writes the design
//   node proving-ground.mjs build <design>                              builds it offline
//   node proving-ground.mjs report <design> [built mix]                 flags per section
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { applyPresets } from './apply-preset.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (name) => JSON.parse(fs.readFileSync(here('designs/' + name + '.design.json'), 'utf8').replace(/^﻿/, ''));

// the same map with nothing loose on it
export const strip = (d) => ({ ...d, props: [], models: [], extra_models: [], terrain: { ...d.terrain, scatter: [] } });

export const BASES = ['mb-desert-codex-placement-check-1', 'mb-e2e-route-2026-12-06e-1', 'mb-round-snow-single-1-1'];

export function make(name, presets, bases = BASES) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)) throw new Error('design name must be lower case letters, digits and dashes');
  if (fs.existsSync(here('designs/' + name + '.design.json'))) throw new Error('design ' + name + ' already exists (use a new name)');
  const why = [];
  for (const base of bases) {
    // alternate sides, trying west first and then east first
    for (const first of [0, 1]) {
      try {
        const requests = presets.map((preset, i) => ({ preset, side: (i + first) % 2 ? 'east' : 'west' }));
        const { design, placed } = applyPresets(strip(read(base)), strip(loadDesignFile(base)), requests);
        design.name = name;
        design.note = 'Test sections on ' + base + ' (scenery removed): ' + presets.join(', ');
        fs.writeFileSync(here('designs/' + name + '.design.json'), JSON.stringify(design, null, 1));
        return { base, placed };
      } catch (e) { why.push(base + ': ' + e.message); }
    }
  }
  throw new Error('no base map has room for all of them. ' + why.join(' | '));
}

export const builtMix = (design) => here('../map-system/out/' + design + '-r1/C&C_Peniswar.mix');

// builds offline into map-system/out; nothing is installed in the game
export function build(design) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(design) || !fs.existsSync(here('designs/' + design + '.design.json'))) throw new Error('no design called ' + design);
  if (fs.existsSync(builtMix(design))) throw new Error(design + ' is already built');
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', here('../../ollama-package/work/build-maps.ps1'), '-Version', 'r1', '-Names', design, '-Offline'], { cwd: here('.'), encoding: 'utf8', timeout: 840000, windowsHide: true });
  if (!fs.existsSync(builtMix(design))) throw new Error('the build made no map: ' + String(r.stdout).trim().split('\n').slice(-4).join(' | '));
  return builtMix(design);
}

// the first "x, y" a check line names, whatever its format
export const spotOf = (line) => {
  const m = line.match(/"at":\s*\[\s*(-?[\d.]+),\s*(-?[\d.]+)/) ?? line.match(/(?:\bat|@)\s*\(?\s*(-?[\d.]+),\s*(-?[\d.]+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

export const bySection = (sites, flags) => sites.map((s) => ({ ...s, flags: flags.filter((f) => f.spot && Math.hypot(f.spot[0] - s.c[0], f.spot[1] - s.c[1]) <= s.r) }));

export function report(designName, mix) {
  const sites = read(designName).terrain.clear_sites ?? [];
  const checks = [['check-object-placement.mjs', designName], ['audit-level-statics.mjs', mix, designName], ['check-snow-pines.mjs', mix], ['object-ground-check.mjs', mix, designName], ['rim-gap.mjs', mix]];
  const flags = checks.flatMap((argv) => String(spawnSync(process.execPath, argv, { cwd: here('.'), encoding: 'utf8', timeout: 600000 }).stdout)
    .split('\n').map((line) => ({ check: argv[0], line: line.trim(), spot: spotOf(line) })).filter((f) => f.spot));
  return { sections: bySection(sites, flags), elsewhere: flags.filter((f) => !sites.some((s) => Math.hypot(f.spot[0] - s.c[0], f.spot[1] - s.c[1]) <= s.r)).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, name, ...rest] = process.argv.slice(2);
  try {
    if (what === 'make' && rest.length) {
      const r = make(name, rest);
      console.log('base ' + r.base);
      for (const p of r.placed) console.log(`  ${p.preset} on the ${p.side}: centre ${p.c.join(',')}`);
    } else if (what === 'build') {
      console.log('built ' + build(name));
    } else if (what === 'report') {
      const r = report(name, rest[0] ?? builtMix(name));
      for (const s of r.sections) console.log(`${s.id}: ${s.flags.length ? s.flags.length + ' flags' : 'clean'}` + s.flags.slice(0, 5).map((f) => '\n    ' + f.check + ' ' + f.line.slice(0, 160)).join(''));
      console.log('flags outside the sections (the base map itself): ' + r.elsewhere);
    } else throw new Error('usage: make <new design> <preset...> | build <design> | report <design> [built mix]');
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
