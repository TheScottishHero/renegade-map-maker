// finalise-tags.mjs: builds texture-tags-final.jsonl from the verifier output with a confidence level per tag.
// high = confirmed by the local AI; medium = corrected by it; low = concrete or metal (the pair both checks confuse), or unverified.
import fs from 'node:fs';
import path from 'node:path';
const base = 'downloads/to-learn/learnings-out/breakdown';
const rows = fs.readFileSync(path.join(base, 'texture-tags-verified.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const out = rows.map((r) => {
  let confidence = r.status === 'confirmed' ? 'high' : r.status === 'corrected' ? 'medium' : 'low';
  if (r.material === 'concrete' || r.material === 'metal') confidence = 'low';
  return { texture: r.texture, material: r.material, theme: r.theme, status: r.status, confidence };
});
fs.writeFileSync(path.join(base, 'texture-tags-final.jsonl'), out.map((r) => JSON.stringify(r)).join('\n') + '\n');
const c = {}; for (const r of out) c[r.confidence] = (c[r.confidence] ?? 0) + 1;
console.log(c, 'total', out.length);
