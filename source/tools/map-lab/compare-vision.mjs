// Which local vision model reads our pictures best? Same pictures, same question. The right category is taken from
// file names that say plainly what the thing is (crate, barrel, tree, crystal, rock, vehicle, light, chair, table).
// Run: node compare-vision.mjs <model> [<model> ...]    Writes map-lessons/VISION-COMPARE.md
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { CATEGORIES } from './look.mjs';
const L = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../updateforclaude/research/map-lessons'), PICS = path.join(L, 'looks');
export const NAMED = [[/crys/, 'crystal'], [/crate|palletbox|container/, 'crate or container'], [/barrel|drum/, 'barrel'], [/ptree|pine|bush/, 'tree or plant'], [/rock/, 'rock'], [/^vdx/, 'wreck or vehicle'], [/_lit|light/, 'light'], [/chair|table|desk/, 'furniture or equipment']];
export const truth = (name) => NAMED.find(([re]) => re.test(name))?.[1] ?? null;
export function sampleNames(manifests) {
  const per = {};
  return manifests.map((name) => name.replace(/^model-/, '').replace(/\.json$/, '')).filter(truth).sort()
    .filter((name) => (per[truth(name)] = (per[truth(name)] || 0) + 1) <= 5);
}
export function comparisonReport(rows, sampleSize, previous = '') {
  const historical = previous.match(/## Historical comparison[\s\S]*?(?=\n## |$)/)?.[0]
    ?? '## Historical comparison (superseded sample)\nPrior fixed 35-picture reading: gemma4:12b 22/35 (0 failures); qwen3-vl:8b 14/35 (1 failure).';
  return `# Local vision models on the same ${sampleSize} pictures\n\nCurrent eligible rendered manifests; category truth is limited to plainly named models. Category is not use accuracy. Small sample; guide, not proof.\n\n| model | right | failed requests | seconds per picture |\n|---|---:|---:|---:|\n${rows.map((r) => `| ${r.model} | ${r.right} of ${r.of} | ${r.failed} | ${r.seconds} |`).join('\n')}\n\n${rows.map((r) => `## ${r.model} mistakes\n${r.wrong.slice(0, 15).map((w) => '- ' + w).join('\n')}`).join('\n\n')}\n\n${historical}\n\n## Supersession\nThe prior table is retained as history, not directly comparable across sample sizes. Per-item journals remain unchanged. Owner labels, when present, take precedence.\n`;
}

async function main() {
  const manifests = fs.readdirSync(path.join(PICS, 'current')).filter((f) => f.startsWith('model-') && f.endsWith('.json'));
  const sample = sampleNames(manifests);
  const rows = [];
  for (const model of process.argv.slice(2)) {
    let right = 0, failed = 0; const wrong = [], start = Date.now();
    for (const name of sample) {
      try {
        const manifest = JSON.parse(fs.readFileSync(path.join(PICS, 'current', `model-${name}.json`), 'utf8'));
        const res = await fetch('http://localhost:11434/api/generate', { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, stream: false, think: false, keep_alive: '2m', options: { temperature: 0, num_predict: 800 }, images: [fs.readFileSync(path.join(PICS, 'versioned', manifest.image_hash + '.png')).toString('base64')],
          format: { type: 'object', required: ['looksLike', 'category'], properties: { looksLike: { type: 'string' }, category: { type: 'string', enum: CATEGORIES } } }, prompt: 'A single object from a war game, drawn on a grey background (grey is not part of it). Say in a few words what it is, then pick its category.' }) });
        if (!res.ok) throw Error('HTTP ' + res.status);
        const a = JSON.parse((await res.json()).response);
        if (a.category === truth(name)) right++; else wrong.push(`${name}: ${a.category} (${String(a.looksLike).slice(0, 50)})`);
      } catch (e) { failed++; wrong.push(`${name}: ERROR ${String(e.message).slice(0, 100)}`); }
    }
    rows.push({ model, right, of: sample.length, failed, seconds: Math.round((Date.now() - start) / 1000 / sample.length), wrong });
    console.log(model, `${right}/${sample.length}`, 'failed', failed, 's/picture', rows.at(-1).seconds);
  }
  const reportPath = path.join(L, 'VISION-COMPARE.md');
  fs.writeFileSync(reportPath, comparisonReport(rows, sample.length, fs.existsSync(reportPath) ? fs.readFileSync(reportPath, 'utf8') : ''), 'utf8');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
