// fix-tags-local.mjs: applies the local AI's corrections from SPOTCHECK.md to texture-tags-local.jsonl.
// Only a correction from the fixed material list is applied; anything else is left as it was and listed.
import fs from 'node:fs';
import path from 'node:path';
const base = 'downloads/to-learn/learnings-out/breakdown';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const check = fs.readFileSync(path.join(base, 'SPOTCHECK.md'), 'utf8').split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| texture'));
const fixes = new Map(), left = [];
for (const line of check) {
  const [, tex, , , answer] = line.split('|').map((s) => s.trim());
  if (/^no\b/i.test(answer)) {
    const m = answer.toLowerCase().match(/,\s*([a-z]+)/);
    if (m && MATERIALS.includes(m[1])) fixes.set(tex, m[1]); else left.push(tex);
  }
}
const file = path.join(base, 'texture-tags-local.jsonl');
const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
let changed = 0;
for (const r of rows) if (fixes.has(r.texture) && r.material !== fixes.get(r.texture)) { r.material = fixes.get(r.texture); r.source = 'local-ai-corrected'; changed++; }
fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
console.log('corrected', changed, 'left for review', left.length, left.join(', '));
