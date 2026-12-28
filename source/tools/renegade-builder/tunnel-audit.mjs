import { KIT_ROOT } from './kit-root.mjs';
// tunnel-audit.mjs (25 Nov 2026): research R3. For each main design list every tunnel (name, style, size_class, w, h, depth) and say whether the style fits the map theme.
// Theme table (bible/core/MISSION-DEEP-DIVE.md, ENVIRONMENT-RULES.md): city/industrial -> concrete, metal; desert/volcanic -> cave, stone; snow/green -> stone (cave ok for green/jungle).
// Writes updateforclaude/reports/tunnel-theme-audit.md. Usage: node tunnel-audit.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/renegade-builder/designs/');
const THEME = { 'canyon-melt-v10': 'volcanic', 'snow-glacier-pass': 'snow', 'city-downtown': 'city', 'desert-mesa-run': 'desert', 'grass-rolling-hills-b': 'green', 'frozen-gauntlet': 'snow', 'tank-graveyard': 'industrial', 'jungle-run': 'green' };
const FIT = { city: ['concrete', 'metal'], industrial: ['concrete', 'metal'], desert: ['cave', 'stone'], volcanic: ['cave', 'stone'], snow: ['stone'], green: ['stone', 'cave'] };
const rows = ['| design | theme | tunnel | style | size_class | w x h | depth | fits |', '|---|---|---|---|---|---|---|---|']; let bad = 0;
for (const [n, th] of Object.entries(THEME)) { const f = D + n + '.design.json'; if (!existsSync(f)) { rows.push(`| ${n} | ${th} | MISSING | | | | | |`); continue; }
  const d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  for (const t of (d.terrain && d.terrain.tunnels) || []) { const ok = FIT[th].includes(t.style); if (!ok) bad++; rows.push(`| ${n} | ${th} | ${t.name} | ${t.style} | ${t.size_class || ''} | ${t.w} x ${t.h} | ${t.depth} | ${ok ? 'yes' : 'NO'} |`); } }
writeFileSync((KIT_ROOT + '/updateforclaude/reports/tunnel-theme-audit.md'), ['# Tunnel theme audit (script, 25 Nov)', '', `Style outside the theme table: ${bad}.`, '', ...rows, ''].join('\n')); console.log(`${bad} style mismatches`); console.log(rows.join('\n'));
