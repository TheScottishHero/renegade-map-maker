// The chain for prop kits: facts (script) -> chat bridge judges against KIT-REVIEW-SPEC.md -> local AI checks each answer
// against the facts -> a flagged answer goes back to the bridge once with the reason. Text only goes to the bridge.
// These are AI opinions in kit-ai-reviews.jsonl; they never set the owner's keep/ignore.
// Run: node kit-chain.mjs [--batches 1]      Stop: file STOP in this folder.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { acquireLock, appendJournal, atomicWrite, isStopped, readJournal, waitWhileGame } from './pipeline-io.mjs';
import { parseArray, reviewBatch, reviewServices } from './review-chain.mjs';
import { currentResults, PC_MODEL } from './look.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), L = path.join(ROOT, 'updateforclaude/research/map-lessons');
const OUT = path.join(L, 'kit-ai-reviews.jsonl'), SIZE = 8;
const read = readJournal;
const stopped = () => isStopped(HERE);
const VERDICTS = ['keep', 'change', 'ignore'];

// plain facts about one kit, from the data only
export function facts(k, looks = {}, norms = {}) {
  const n = {}; for (const p of k.props) n[p.model] = (n[p.model] || 0) + 1;
  const parts = Object.entries(n).map(([m, c]) => { const s = norms[m]?.size ?? k.props.find((p) => p.model === m)?.size; return `${c} x ${m}${s ? ` (${s.w}x${s.l}x${s.h} m)` : ''}${looks[m] ? ` "${looks[m]}"` : ''}`; });
  const span = (key) => { const v = k.props.map((p) => p[key]).filter((x) => typeof x === 'number'); return v.length ? +(Math.max(...v) - Math.min(...v)).toFixed(1) : 0; };
  return `${k.id}: ${k.stock}; ${parts.join(' + ')}; spread ${span('x')} x ${span('y')} m, height difference ${span('z')} m; seen on ${k.mapsSeen} map(s), ${k.context?.where ?? 'unknown'}; themes of those maps: ${(k.themes || []).join(', ') || 'unknown'}`;
}
// keep only well-formed answers about the kits that were asked
export function parse(textIn, ids) {
  const seen = new Set();
  return parseArray(textIn).filter(a => a && ids.has(a.id) && !seen.has(a.id) && VERDICTS.includes(a.verdict)
    && Number.isInteger(a.score) && a.score >= 1 && a.score <= 5 && seen.add(a.id));
}
const ASK = '\nReply ONLY with a JSON array, one entry per kit, in this shape: {"id","verdict":"keep|change|ignore","score":1-5,"themes":[],"places":[],"change":"what to change, or empty","wrongIf":"where it looks wrong","note":"max 20 words"}.\n';

async function main() {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  const args = process.argv.slice(2), max = args.includes('--batches') ? +args[args.indexOf('--batches') + 1] : 1e9;
  const spec = fs.readFileSync(path.join(L, 'KIT-REVIEW-SPEC.md'), 'utf8');
  const kits = JSON.parse(fs.readFileSync(path.join(L, 'kits-trial/kits.json'), 'utf8')).kits;
  const looks = Object.fromEntries(currentResults('model', PC_MODEL).map((r) => [r.model, r.looksLike.slice(0, 80)]));
  let norms = {}; try { norms = JSON.parse(fs.readFileSync(path.join(L, 'model-norms.json'), 'utf8')); } catch {}
  const done = new Set(read(OUT).map((r) => r.id));
  // standard-model kits first, then the ones seen on most maps
  const todo = kits.filter((k) => !done.has(k.id)).sort((a, b) => (a.stock === 'STOCK' ? 0 : 1) - (b.stock === 'STOCK' ? 0 : 1) || b.mapsSeen - a.mapsSeen);
  const services = reviewServices({ root: ROOT, prefix: 'kitrev', stopped,
    examples: 'Examples include wrong size, count, setting or keep for a THEIRS kit.' });
  let attempted = 0, completed = 0;
  for (let batch = 0; batch < max && batch * SIZE < todo.length && !stopped(); batch++) {
    if (!await waitWhileGame({ stopped })) break;
    const set = todo.slice(batch * SIZE, (batch + 1) * SIZE);
    attempted += set.length;
    try {
      await reviewBatch({
        ...services, facts: new Map(set.map(k => [k.id, facts(k, looks, norms)])),
        instructions: spec + ASK, parse, key: 'id',
        save(answer, meta) { appendJournal(OUT, { ...answer, ...meta }); completed++; },
      });
    } catch (e) {
      console.log('batch', batch + 1, 'failed:', e.message);
      break;
    }
    console.log(new Date().toISOString(), 'batch', batch + 1, 'total', read(OUT).length, 'of', kits.length);
    if (batch + 1 < max && (batch + 1) * SIZE < todo.length) await new Promise(resolve => setTimeout(resolve, 5000));
  }
  report();
  console.log('WORK ' + JSON.stringify({ attempted, completed, failed: attempted - completed }));
}
function report() {
  const r = read(OUT), line = (a) => `- **${a.verdict} ${a.score}/5** ${a.id}: ${a.note}${a.change ? ` Change: ${a.change}` : ''}${a.checked.startsWith('STILL') ? ' (disputed)' : ''}\n  - ${a.facts.slice(a.facts.indexOf(':') + 2)}`;
  atomicWrite(path.join(L, 'KIT-AI-REVIEWS.md'), `# Kit reviews by the chat bridge\n\nAI opinions, not your sign-off and not play-tested. ${r.length} reviewed: ${VERDICTS.map((v) => `${r.filter((a) => a.verdict === v).length} ${v}`).join(', ')}, ${r.filter((a) => a.checked.startsWith('STILL')).length} disputed.\n\n${[...r].sort((a, b) => b.score - a.score).map(line).join('\n')}\n`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (stopped()) process.exit(0);
  const release = await acquireLock(OUT);
  if (!release) throw Error('kit reviews already have a writer');
  try { if (!stopped()) await main(); } finally { release(); }
}
