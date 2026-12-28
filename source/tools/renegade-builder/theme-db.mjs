import { KIT_ROOT } from './kit-root.mjs';
// theme-db.mjs (25 Nov 2026): build the THEME DATABASE: which textures, plants and props may be used in which map theme.
// Source: tools/game-data/catalog/tags-db.json (what each stock map uses) + theme-overrides.json (the owner's rules and reviewed corrections).
// Output: tools/game-data/catalog/theme-db.json and theme-db-summary.md.   Usage: node theme-db.mjs
// Rules: natural things (rock, sand, dirt, grass, snow, foliage, water, wood) are allowed only in themes that fit their own theme AND their colour AND were used by
//        stock maps (a palm tree is not allowed in a snow map). Universal materials (metal, concrete, glass, light, sign, tiberium, road) are allowed in every theme.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const db = JSON.parse(readFileSync(CAT + 'tags-db.json', 'utf8'));
const over = existsSync(CAT + 'theme-overrides.json') ? JSON.parse(readFileSync(CAT + 'theme-overrides.json', 'utf8').replace(/^\uFEFF/, '')) : { textures: {}, models: {} };
// chat bridge tags (texture-meta.json, made by merge-bridge-tags.mjs) if present
const bridgeMeta = existsSync(CAT + 'texture-meta.json') ? JSON.parse(readFileSync(CAT + 'texture-meta.json', 'utf8').replace(/^\uFEFF/, '')) : {};
const THEMES = ['desert', 'snow', 'green', 'city', 'industrial', 'volcanic'];
// colours that look right per theme (natural textures); unknown colour = no colour filter, flagged for review
const COLOUR = { desert: ['tan', 'orange', 'brown', 'dark brown', 'grey', 'light grey', 'dark red'], snow: ['white', 'light blue', 'grey', 'light grey', 'dark grey', 'black'], green: ['dark green', 'olive', 'dark olive', 'brown', 'dark brown', 'grey'], city: ['grey', 'dark grey', 'light grey', 'brown', 'dark brown', 'black'], industrial: ['grey', 'dark grey', 'black', 'dark brown', 'brown', 'dark red'], volcanic: ['black', 'dark red', 'dark grey', 'dark brown', 'orange'] };
const themeOf = (env) => { const e = env.toLowerCase(), t = new Set(); if (/snow|glacier/.test(e)) t.add('snow'); if (/desert|mesa|canyon/.test(e)) t.add('desert'); if (/green|tropical|jungle|coast|beach|island/.test(e)) t.add('green'); if (/city|urban|village/.test(e)) t.add('city'); if (/industrial/.test(e)) t.add('industrial'); if (/volcan/.test(e)) t.add('volcanic'); return t; };
const mapTheme = {}; for (const [k, v] of Object.entries(db.environments)) mapTheme[k] = [...themeOf(v)];
const norm = (m) => m.replace(/^C&C_/, '');
const themesUsed = (maps) => { const s = new Set(); for (const m of maps || []) for (const t of mapTheme[norm(m)] || []) s.add(t); return [...s]; };
const UNIVERSAL = new Set(['metal', 'concrete', 'glass', 'light', 'sign', 'tiberium', 'road']);
const out = { about: 'Theme database. allowed = themes where the item may be used. universal = true means any theme. See theme-db.mjs for the rules.', themes: THEMES, map_theme: mapTheme, textures: {}, models: {} };
const flags = [];
for (const [name, t] of Object.entries(db.textures)) {
  const used = themesUsed(t.maps), uni = UNIVERSAL.has(t.material), colourName = (t.colour && t.colour.name) || '', specific = THEMES.includes(t.theme);
  const okTheme = (th) => !colourName || (COLOUR[th] || []).includes(colourName);
  let allowed = uni ? THEMES : (specific ? [t.theme, ...used.filter((u) => u !== t.theme && okTheme(u))] : used.filter(okTheme));
  if (!uni && !allowed.length) allowed = specific ? [t.theme] : used;
  // 25 Nov: the chat bridge's "avoid" list vetoes a theme for natural textures (never the texture's own theme); every veto is logged in `why`
  let veto = []; const bm = bridgeMeta[name]; if (!uni && bm && bm.bridge && Array.isArray(bm.bridge.avoid)) { veto = allowed.filter((th) => bm.bridge.avoid.includes(th) && th !== t.theme); if (veto.length && veto.length < allowed.length) allowed = allowed.filter((th) => !veto.includes(th)); else veto = []; }
  const o = over.textures[name]; if (o && o.allowed) allowed = o.allowed;
  out.textures[name] = { material: t.material, role: t.role, colour: colourName, own_theme: t.theme, themes_used: used, universal: uni, allowed, why: (o ? 'override: ' + (o.why || '') : (uni ? 'universal material ' + t.material : `own theme ${t.theme}, colour ${colourName || 'unknown'}, used by stock maps of: ${used.join(', ') || 'none found'}`)) + (veto.length && !o ? `; chat bridge vetoed: ${veto.join(', ')}` : '') };
  if (!uni && allowed.length >= 3) flags.push(`texture ${name} (${t.material}, ${colourName || 'colour unknown'}) is allowed in ${allowed.length} themes: ${allowed.join(', ')}`);
  if (!uni && !colourName) flags.push(`texture ${name} (${t.material}) colour unknown, not filtered by colour`);
  if (!uni && !allowed.length) flags.push(`texture ${name} (${t.material}) has no allowed theme`);
}
for (const [name, m] of Object.entries(db.models)) {
  const envT = new Set(); for (const e of m.environments || []) for (const x of themeOf(e)) envT.add(x);
  const used = [...new Set([...themesUsed(m.maps), ...envT])], isPlant = /palm|tree|bush|grass|cactus|plant|joshua|fern|flower|shrub|weed|foliage|pine/i.test(name);
  let allowed = used; const o = over.models[name]; if (o && o.allowed) allowed = o.allowed;
  out.models[name] = { type: m.type, plant: isPlant, themes_used: used, allowed, why: o ? 'override: ' + (o.why || '') : 'used by stock maps of: ' + (used.join(', ') || 'none found') };
  if (isPlant && allowed.length >= 4) flags.push(`plant ${name} is allowed in ${allowed.length} themes (${allowed.join(', ')}): check whether it fits all`);
  if (isPlant && !allowed.length) flags.push(`plant ${name} has no allowed theme`);
}
// models that have an override but no stock-usage record (25 Nov): add them so the theme check can find them
for (const [name, o] of Object.entries(over.models)) if (!out.models[name] && o.allowed) out.models[name] = { type: 'object', plant: /palm|tree|bush|grass|cactus|plant|joshua|fern|flower|shrub|weed|foliage|pine/i.test(name), themes_used: [], allowed: o.allowed, why: 'override only (no stock usage data): ' + (o.why || '') };
writeFileSync(CAT + 'theme-db.json', JSON.stringify(out, null, 1));
const count = (obj, th) => Object.values(obj).filter((v) => v.allowed.includes(th)).length;
const L = ['# Theme database summary', '', `textures ${Object.keys(out.textures).length}, models ${Object.keys(out.models).length}`, '', '| theme | textures allowed | models allowed |', '|---|---|---|', ...THEMES.map((t) => `| ${t} | ${count(out.textures, t)} | ${count(out.models, t)} |`), '', '## Flags to review', ...flags.slice(0, 200).map((f) => '- ' + f), flags.length > 200 ? `- ... ${flags.length - 200} more` : ''];
writeFileSync(CAT + 'theme-db-summary.md', L.join('\n'));
console.log(L.slice(0, 12).join('\n')); console.log('flags:', flags.length);
