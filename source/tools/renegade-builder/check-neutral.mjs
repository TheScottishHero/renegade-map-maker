import { KIT_ROOT } from './kit-root.mjs';
// check-neutral.mjs (25 Nov 2026): the owner's colour rule: RED things (tunnels, bunkers, cannons, gun emplacements) belong to Nod, GOLD things to GDI; where possible use NEUTRAL ones, and anything
// placed for both teams (tunnels, cover, emplacement spawners, wrecks of either team) must be neutral so base defences do not shoot it and nobody "owns" it.
// Checks a design: (1) emplacement spawners whose pool is team tagged (CnC_NOD_Gun_Emplacement), (2) tunnel style textures that are red or gold, (3) models and props with team names
// (nod / gdi / hnd / mgbar...) outside the bases, (4) layers textures that are red or gold. Wrecks (VDX_NOD_*, VDX_GDI_*) are allowed on purpose (destroyed vehicles of either team).
// Usage: node check-neutral.mjs <design name>   exit 0 = clean, 4 = problems (printed).
import { readFileSync } from 'node:fs';
import { loadDesign } from './check-models.mjs';
const d = loadDesign(process.argv[2]); const CAT = (KIT_ROOT + '/tools/game-data/catalog/'); const bad = [];
const spawnDefs = new Map(readFileSync(CAT + 'spawner-defs.csv', 'utf8').trim().split('\n').slice(1).map((l) => { const m = l.match(/^([^,]+),.*,"([^"]*)"$/); return m ? [m[1], m[2]] : null; }).filter(Boolean));
for (const s of d.spawners || []) { const pool = spawnDefs.get(s.preset) || ''; if (/NOD_|GDI_/i.test(pool) && /Emplacement/i.test(s.preset)) bad.push(`spawner ${s.preset} at ${s.at} spawns ${pool} (team tagged: the enemy base defences will shoot it); use CnC_Spawner_Rocket_Emplacement or CnC_Spawner_Cannon_Emplacement (neutral)`); }
let tags = {}; try { tags = JSON.parse(readFileSync(CAT + 'tags-db.json', 'utf8').replace(/^\uFEFF/, '')).textures; } catch {}
const teamColour = (tex) => { const t = tags[tex] || tags[tex.toLowerCase()]; const c = t && t.colour && t.colour.name || ''; return /red|gold|yellow/.test(c) ? c : null; };
const L = (d.terrain && d.terrain.layers) || {}; for (const [k, v] of Object.entries(L)) { const c = v && teamColour(v); if (c && k !== 'tib') bad.push(`terrain layer ${k} = ${v} is ${c} (team colour)`); }
try { const tf = readFileSync((KIT_ROOT + '/tools/renegade-builder/tunnel-free.mjs'), 'utf8'); for (const m of tf.matchAll(/(floor|wall|roof): '([\w\-]+\.tga)'/g)) { const c = teamColour(m[2]); if (c) bad.push(`tunnel ${m[1]} texture ${m[2]} is ${c} (team colour)`); } } catch {}
const bases = Object.values(d.pads || {}), nearBase = (p) => bases.some((b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < 70);
for (const m of [...(d.models || []), ...(d.props || []).filter((p) => p.model)]) { if (/^VDX_|^cht_fire|^e_19|^dsp_|^palm|^cactus|^joshua|^bush/i.test(m.model)) continue; if (/nod|gdi|hnd|mgbar|mnhnd|obelisk|guard/i.test(m.model) && !nearBase(m.at)) bad.push(`model ${m.model} at ${m.at} has a team name outside the bases`); }
console.log(process.argv[2] + ': ' + (bad.length ? bad.length + ' neutrality problems' : 'neutral OK')); for (const b of bad) console.log('  - ' + b); process.exit(bad.length ? 4 : 0);
