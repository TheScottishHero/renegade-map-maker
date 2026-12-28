// score-maps.mjs (6 Dec 2026): score every saved map design with map-score.mjs, offline and read-only.
// Reads tools/renegade-builder/designs/mb-*-1.design.json. Writes tools/renegade-builder/out/map-scores.json.
// Known limit (codex-queue/later/03-emptiness.md): the current score rewards sparse maps, so compare densities with the scores.
// Usage: node tools/renegade-builder/score-maps.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreDesign, geometryFailures } from './map-score.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const designDir = join(here, 'designs');
const names = readdirSync(designDir).filter((f) => /^mb-.+-1\.design\.json$/.test(f));
const rows = [];
for (const f of names) {
  const name = f.replace(/^mb-/, '').replace(/-1\.design\.json$/, '');
  const d = JSON.parse(readFileSync(join(designDir, f), 'utf8'));
  try {
    const s = scoreDesign(d);
    rows.push({ name, score: s.score, pass: s.pass, fail: s.fail, parts: s.parts, emptyShare: s.measures?.emptyShare ?? null, models: d.models?.length ?? null });
  } catch (e) {
    rows.push({ name, error: String(e.message || e) });
  }
}
rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
mkdirSync(join(here, 'out'), { recursive: true });
const result = { at: new Date().toISOString(), count: rows.length, rows };
writeFileSync(join(here, 'out/map-scores.json'), JSON.stringify(result, null, 1));
console.log(JSON.stringify({ count: rows.length, top: rows.slice(0, 3).map((r) => [r.name, r.score]), errors: rows.filter((r) => r.error).length }));
