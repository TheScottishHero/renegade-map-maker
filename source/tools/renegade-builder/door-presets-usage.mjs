import { KIT_ROOT } from './kit-root.mjs';
// door-presets-usage.mjs (26 Nov 2026): key-card door research. Which door / switch presets do the stock levels place as standalone objects (lvl-nodes csv), how often, in which maps, and does the model exist in the always archive?
// Writes updateforclaude/reports/door-presets-usage.md. Usage: node door-presets-usage.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
const C = (KIT_ROOT + '/tools/game-data/catalog/'), AL = (KIT_ROOT + '/tools/game-data/Archive/always/');
const names = new Map(); for (const l of readFileSync(C + 'presets-index.csv', 'utf8').split(/\r?\n/).slice(1)) { const m = l.match(/^[^,]*,(?:"([^"]*)"|([^,]*)),(\d+),/); if (m) names.set(+m[3], (m[1] || m[2]).trim()); }
const use = new Map();
for (const f of readdirSync(C + 'lvl-nodes').filter((x) => x.endsWith('.csv'))) { const map = f.replace('.csv', ''); for (const l of readFileSync(C + 'lvl-nodes/' + f, 'utf8').split(/\r?\n/).slice(1)) { const r = l.split(','); if (r.length < 10) continue; const pid = +r[5], n = names.get(pid) || ''; if (!/door|switch|lock|keypad|elev|lift/i.test(n + ' ' + r[3])) continue; const k = pid + '|' + n; const o = use.get(k) || { count: 0, maps: new Set(), ex: r[3] }; o.count++; o.maps.add(map); use.set(k, o); } }
const rows = [...use.entries()].sort((a, b) => b[1].count - a[1].count);
const out = ['# Door, switch, lock and lift presets placed in stock levels (script-made, 26 Nov)', '', 'Model check: a .w3d with a similar name in tools/game-data/Archive/always (usable without copying).', '', '| preset id | preset name | placed | maps | example instance | model in always |', '|---|---|---|---|---|---|',
  ...rows.slice(0, 60).map(([k, o]) => { const [pid, n] = k.split('|'); const model = n.toLowerCase().replace(/[^a-z0-9_]/g, ''); return `| ${pid} | ${n} | ${o.count} | ${[...o.maps].slice(0, 6).join(' ')} | ${o.ex.slice(0, 40)} | ${model && existsSync(AL + model + '.w3d') ? 'yes' : '?'} |`; }), ''];
writeFileSync((KIT_ROOT + '/updateforclaude/reports/door-presets-usage.md'), out.join('\n')); console.log(rows.length + ' door-like presets placed'); console.log(out.slice(6, 26).join('\n'));
