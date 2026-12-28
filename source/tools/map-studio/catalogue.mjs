// catalogue.mjs: makes AI/presets/places.json. Every kind of place in three sizes, and every cave mouth with what suits it inside.
// Each entry is laid on the real base map and kept only if it fits and its roads and slopes pass. node catalogue.mjs
import fs from 'node:fs';
import { KINDS, SITES, addLandmark, landmarkProblems } from '../renegade-builder/landmarks.mjs';
import { shape } from '../renegade-builder/base-shape.mjs';
import { made } from '../renegade-builder/entrance-lab.mjs';
import { INSIDE } from '../renegade-builder/map-task.mjs';
import { baseDesign } from './compose.mjs';

const SUITS = { timber: ['mine', 'stores'], concrete: ['checkpoint', 'stores'], steel: ['laboratory', 'checkpoint'], bare: ['mine', 'stores'] };
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const base = shape(baseDesign()).design, places = {}, refused = [];
const corners = ['north', 'north middle', 'south', 'south middle'];
function offer(name, p) {
  const fits = (KINDS[p.kind].sites ?? corners).filter((site) => { try { return !landmarkProblems(addLandmark(base, { ...p, site })).length; } catch { return false; } });
  if (!fits.length) return refused.push(name);
  places[name] = { ...p, site: fits[0], sites: fits, status: 'fits (checked by code, not yet seen in game)' };
}
for (const [kind, k] of Object.entries(KINDS)) {
  if (/^shape /.test(kind) || kind === 'open cave') continue;
  const names = Object.keys(k.numbers);
  const sizes = names.length ? { small: 0.2, usual: null, grand: 0.85 } : { usual: null };
  for (const [size, at] of Object.entries(sizes)) {
    const numbers = Object.fromEntries(names.map((n) => { const [lo, hi, usual] = k.numbers[n]; const v = at === null ? usual : lo + (hi - lo) * at; return [n, Number.isInteger(lo) && Number.isInteger(hi) && Number.isInteger(usual) ? Math.round(v) : +v.toFixed(1)]; }));
    offer(slug(kind) + '-' + size, { title: kind + ' (' + size + ')', kind, use: k.for, numbers });
  }
}
for (const f of made()) for (const inside of SUITS[f.style] ?? []) {
  offer('cave-' + f.id + '-' + inside, { title: f.wish + ', with ' + inside + ' inside', kind: 'open cave', use: INSIDE[inside].says + ', behind ' + f.wish, numbers: {}, front: f.id, ...INSIDE[inside].preset });
}
fs.writeFileSync(new URL('../../../presets/places.json', import.meta.url), JSON.stringify({ _about: 'Places the studio can put on a map, made by source/tools/map-studio/catalogue.mjs. Do not edit by hand: run it again.', places }, null, 1) + '\n');
console.log(JSON.stringify({ places: Object.keys(places).length, refused }));
