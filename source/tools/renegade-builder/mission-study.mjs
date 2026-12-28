// mission-study.mjs (25 Dec 2026, the owner: "real fixtures and textures, not just random things. We have the m0 maps to look at to see how they do it").
// Measures how the campaign maps furnish a space: which objects stand together, how close, and how many per 100 m2. Only counts and
// distances are kept, never a layout. Writes AI/presets/mission-study.json.   Usage: node mission-study.mjs
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
const DIR = new URL('../../InstallDisk/Data/', import.meta.url), all = {}, pair = {}, dens = {};
const PROP = /^(dsp|o)_/i, SKIP = /rock|bush|tree|_lt$|tib$|arrow|elev/i;
let objects = 0; const used = [];
for (const f of fs.readdirSync(DIR).filter((n) => /^M\d+\.mix$/i.test(n)).sort()) {
  const m = readMix(new URL(f, DIR)), lsd = m.entries.filter((e) => /\.lsd$/i.test(e.name)); if (!lsd.length) continue;
  const list = lsd.flatMap((e) => listStaticObjects(Buffer.from(e.data))).filter((o) => PROP.test(o.model) && !SKIP.test(o.model)); used.push(f + ' ' + list.length); objects += list.length;
  const cells = new Map(); for (const o of list) { o.k = o.model.toLowerCase(); const c = Math.floor(o.at[0] / 8) + ',' + Math.floor(o.at[1] / 8); (cells.get(c) ?? cells.set(c, []).get(c)).push(o); }
  for (const o of list) {
    const a = (all[o.k] ??= { n: 0, missions: new Set() }); a.n++; a.missions.add(f.slice(0, 3)); const [cx, cy] = [Math.floor(o.at[0] / 8), Math.floor(o.at[1] / 8)], seen = new Map(); let near = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cells.get((cx + i) + ',' + (cy + j)) ?? []) { if (q === o || Math.abs(q.at[2] - o.at[2]) > 2.5) continue; const r = Math.hypot(q.at[0] - o.at[0], q.at[1] - o.at[1]); if (r <= 5.64) near++; if (r <= 4 && (!seen.has(q.k) || r < seen.get(q.k))) seen.set(q.k, r); }
    (dens[o.k] ??= []).push(near + 1); for (const [k, r] of seen) ((pair[o.k] ??= {})[k] ??= []).push(r);
  }
}
const mid = (v) => v.sort((a, b) => a - b)[v.length >> 1];
const out = Object.fromEntries(Object.entries(all).filter(([, a]) => a.n >= 4).sort((a, b) => b[1].n - a[1].n).map(([k, a]) => [k, { count: a.n, missions: a.missions.size, per100m2: mid(dens[k]), with: Object.fromEntries(Object.entries(pair[k] ?? {}).map(([q, r]) => [q, { share: +(r.length / a.n).toFixed(2), metres: +mid(r).toFixed(1) }]).filter(([, v]) => v.share >= 0.15).sort((x, y) => y[1].share - x[1].share).slice(0, 7)) }]));
fs.writeFileSync(new URL('../../../presets/mission-study.json', import.meta.url), JSON.stringify({ _about: 'How the campaign maps furnish a space. share = how often the two stand within 4 m, metres = the usual distance, per100m2 = the usual number of things around one. Measured, not copied.', maps: used, objects, things: out }, null, 1));
console.log(used.join(' | '), objects); for (const [k, v] of Object.entries(out).slice(0, 45)) console.log(k, v.count, v.missions, 'd' + v.per100m2, Object.entries(v.with).map(([q, r]) => q + ' ' + r.share + '@' + r.metres).join(', '));
