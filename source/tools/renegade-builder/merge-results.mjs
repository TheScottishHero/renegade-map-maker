// merge-results.mjs: builds one summary from the map records in learnings-out/results (no inventory needed).
// Plain code, no AI. Run: node merge-results.mjs
import fs from 'node:fs';
import path from 'node:path';
const out = 'downloads/to-learn/learnings-out';
const dir = path.join(out, 'results');
const done = [], partial = [], failed = new Map();
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (r.status === 'done') done.push(r);
  else if (r.archive || r.staticLevels || r.presetDefinitions) partial.push(r);
  else { const why = (r.error ?? 'unknown').split(':')[0].slice(0, 80); failed.set(why, (failed.get(why) ?? 0) + 1); }
}
const presets = done.flatMap((r) => (r.presets ?? []).map((p) => ({ map: r.path, kind: p.kind, score: p.benchmark?.value ?? null })));
const kinds = new Map();
for (const p of presets) kinds.set(p.kind, (kinds.get(p.kind) ?? 0) + 1);
const topKinds = [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 25);
const themes = new Map();
for (const r of done) { const t = r.theme?.guess ?? 'unknown'; themes.set(t, (themes.get(t) ?? 0) + 1); }
const lines = [
  '# Community map learnings (merged from results, local)', '',
  `Measured maps: ${done.length}. Partial (archive and gameplay data only): ${partial.length}. Failed: ${[...failed.values()].reduce((a, b) => a + b, 0)}. Candidate presets: ${presets.length}.`, '',
  '## Failure reasons', ...[...failed].sort((a, b) => b[1] - a[1]).map(([w, n]) => `- ${n} x ${w}`), '',
  '## Map themes (tentative)', ...[...themes].sort((a, b) => b[1] - a[1]).map(([t, n]) => `- ${t}: ${n}`), '',
  '## Most common preset kinds', ...topKinds.map(([k, n]) => `- ${k}: ${n} maps`), '',
];
fs.writeFileSync(path.join(out, 'LEARNINGS-merged.md'), lines.join('\n'));
console.log(`measured ${done.length}, failed ${[...failed.values()].reduce((a, b) => a + b, 0)}, presets ${presets.length}`);
