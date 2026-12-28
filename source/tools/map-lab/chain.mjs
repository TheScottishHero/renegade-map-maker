// More chains of the same shape as kit-chain: script facts -> chat bridge -> local AI check -> one resend.
//  models: combine measurements, PC and Mac picture readings and suggested uses into one answer per model.
//  maps:   what each map does with its objects that we could copy.
// Text only to the bridge. AI opinions, unverified. Run: node chain.mjs [models|maps] [--batches 1]    Stop: file STOP.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { currentPictures, currentResults, PC_MODEL, MAC_MODEL } from './look.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), L = path.join(ROOT, 'updateforclaude/research/map-lessons');
const OLLAMA = 'http://localhost:11434/api/generate', CHECKER = 'qwen3:14b';
const rows = (f) => (fs.existsSync(path.join(L, f)) ? fs.readFileSync(path.join(L, f), 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }) : []);
const json = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(L, f), 'utf8')); } catch { return d; } };
const by = (list, key) => new Map(list.map((r) => [r[key], r]));

export const TASKS = {
  models: { out: 'model-dossiers.jsonl', size: 10, need: ['identity', 'category', 'use'],
    ask: 'Objects used on maps of a 2002 team shooter. Measurements and file names are reliable; the two picture readings are weak and often wrong. For each, decide what it most likely is. Reply ONLY with a JSON array of {"id","identity":"max 8 words","category":"barrier|barrel|crate|dummy|crystal|tree|rock|vehicle|light|sign|furniture|machinery|structure|other","use":"where a map maker should put it, max 15 words","avoid":"max 10 words","confidence":"high|medium|low"}.',
    items: () => {
      const pictures = currentPictures(), norms = json('model-norms.json', {});
      const pc = by(currentResults('model', PC_MODEL, pictures), 'model'), mac = by(currentResults('model', MAC_MODEL, pictures), 'model');
      const uses = by(rows('model-uses-bridge.jsonl').filter((r) => r.recognition_key && r.recognition_key === pc.get(r.model)?.result_key), 'model');
      return Object.entries(norms).sort((a, b) => b[1].placed - a[1].placed).map(([id, n]) => [id, `${id}: size ${n.size ? `${n.size.w}x${n.size.l}x${n.size.h} m` : 'unknown'}; placed ${n.placed} times on ${n.maps} map(s); where %: ${JSON.stringify(n.where)}; nearest wall m (middle): ${n.wallM.mid}; picture reading A: ${pc.get(id)?.looksLike?.slice(0, 90) ?? 'none'}; reading B: ${mac.get(id)?.looksLike?.slice(0, 90) ?? 'none'}; earlier suggested group: ${uses.get(id)?.group ?? 'none'}`]);
    } },
  maps: { out: 'map-ideas-bridge.jsonl', size: 4, need: ['ideas'],
    ask: 'Measurements of how maps of a 2002 team shooter place their objects, compared with our own trial map. Use only the numbers given. Reply ONLY with a JSON array of {"id","ideas":[up to 3 of {"do":"what our map maker should do, max 20 words","because":"the measurement that shows it, with the number"}],"weak":"what these numbers cannot tell, max 15 words"}.',
    items: () => {
      const maps = fs.readdirSync(L).filter((f) => f.endsWith('.json')).map((f) => json(f, {})).filter((d) => d.facts), ours = maps.find((d) => d.facts.map.startsWith('ours'))?.facts, themes = json('map-themes.json', {}), measures = by(json('map-measures.json', []), 'map');
      const slim = ({ buildings, packagedTextures512, ...f }) => f;
      return maps.filter((d) => !d.facts.map.startsWith('ours') && d.facts.props >= 10).map((d) => [d.facts.map, `${d.facts.map}: ${JSON.stringify(slim(d.facts))}; theme ${themes[d.facts.map]?.theme ?? 'unknown'}; ${JSON.stringify(measures.get(d.facts.map) ?? {})}; OURS: ${JSON.stringify(ours ? slim(ours) : {})}`.slice(0, 2600)]);
    } },
};
export function parse(text, ids, need) {
  let list; try { list = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)); } catch { return []; }
  const seen = new Set();
  return list.filter((a) => a && ids.has(a.id) && !seen.has(a.id) && need.every((k) => a[k] !== undefined && a[k] !== '') && seen.add(a.id));
}
function bridge(prompt) {
  const p = spawnSync(path.join(process.env.LOCALAPPDATA, 'ownerAI/venv/Scripts/python.exe'), [path.join(ROOT, 'ollama-package/bridge/bridge_node_job.py')], { input: JSON.stringify({ key: 'chain-' + Date.now(), prompt, url: 'http://localhost:18765', origin: 'the-pc', wait_s: 400 }), encoding: 'utf8', timeout: 450000, windowsHide: true });
  const j = JSON.parse(p.stdout.trim().split('\n').pop()); if (!j.ok) throw Error(j.error); return j.text;
}
async function check(fact, answer) {
  const res = await fetch(OLLAMA, { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: CHECKER, stream: false, think: false, keep_alive: '2m', options: { temperature: 0, num_predict: 250, num_ctx: 8192 }, format: { type: 'object', required: ['contradicts', 'reason'], properties: { contradicts: { type: 'boolean' }, reason: { type: 'string' } } },
    prompt: `FACTS: ${fact}\nANSWER: ${JSON.stringify(answer)}\nDoes the answer state something that clearly contradicts the numbers or names in FACTS (wrong number, wrong direction of a comparison, wrong size, indoors when the facts say outdoors)? Suggestions and opinions are not contradictions.` }) });
  if (!res.ok) throw Error('HTTP ' + res.status);
  return JSON.parse((await res.json()).response);
}
async function run(name, max) {
  const t = TASKS[name], file = path.join(L, t.out), done = new Set(rows(t.out).map((r) => r.id)), todo = t.items().filter(([id]) => !done.has(id));
  for (let i = 0, batch = 0, fails = 0; i < todo.length && batch < max && !fs.existsSync(path.join(HERE, 'STOP')); batch++) {
    const facts = new Map(todo.slice(i, i + t.size));
    const save = (a, checked) => fs.appendFileSync(file, JSON.stringify({ ...a, checked, source: 'chat bridge', verification: 'unverified' }) + '\n');
    try {
      const answers = parse(bridge(t.ask + '\n' + [...facts.values()].join('\n')), new Set(facts.keys()), t.need);
      if (!answers.length) throw Error('no usable answers');
      const flagged = [];
      for (const a of answers) { const c = await check(facts.get(a.id), a); if (c.contradicts) flagged.push({ a, reason: c.reason }); else save(a, 'ok'); }
      if (flagged.length) for (const a of parse(bridge(t.ask + '\nA checker says these answers may contradict the facts. Answer again, or keep your answer if the checker is wrong.\n' + flagged.map((f) => `${facts.get(f.a.id)}\nYour answer: ${JSON.stringify(f.a)}\nChecker: ${f.reason}`).join('\n')), new Set(flagged.map((f) => f.a.id)), t.need)) { const c = await check(facts.get(a.id), a); save(a, c.contradicts ? 'DISPUTED: ' + c.reason : 'ok after resend'); }
      console.log(new Date().toISOString(), name, 'batch', batch + 1, 'answers', answers.length, 'sent back', flagged.length, 'total', rows(t.out).length);
      i += t.size; fails = 0;
    } catch (e) {
      console.log(new Date().toISOString(), name, 'batch', batch + 1, 'failed:', String(e.message).slice(0, 160));
      if (++fails >= 3) { i += t.size; fails = 0; }
      await new Promise((r) => setTimeout(r, 15 * 60000));
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  const args = process.argv.slice(2), max = args.includes('--batches') ? +args[args.indexOf('--batches') + 1] : 1e9;
  for (const name of TASKS[args[0]] ? [args[0]] : Object.keys(TASKS)) await run(name, max);
}
