import { KIT_ROOT } from './kit-root.mjs';
// autofix.mjs (25 Nov 2026): the FIX LOOP. the owner: fixes must be logged so the AI is forced to look up the problem and create a fix from past experience, attempt it, review it and post fixed or not.
// Run by auto-runner.ps1 after every plan: node autofix.mjs <run tag>
// 1 VERIFY: pending fixes from earlier runs (fixes\state.json): a newer build of the same design rated ok = FIXED, else NOT FIXED (posted; retried up to 3 times; then left for Claude)
// 2 FIND: bad rows of this run (auto\<tag>\report.md), matched against fixbook.json (the fix book, seeded with the fixes of 25 Nov)
// 3 ATTEMPT: matched entries with an automatic action are applied (fix-wreck-spots, neutral-spawner) and a re-test plan is queued; every attempt is logged in fixes\log.md
// 4 LOOK UP: entries without an automatic fix, and unmatched problems, become a Hub board for the local AI ("read fixbook.md and the problem, list the closest past fixes and the first change to try"): this forces the lookup.
// Posts: every verdict is a Hub board whose title carries the result; the Hub feed shows it in MausBot.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
if (/^(?:mb-|snow-owner)[a-z0-9-]*$/.test(process.argv[2] || '') && !process.argv.includes('--legacy-report')) { await import('./autofix-map.mjs'); } else {
const R = (KIT_ROOT + '/'), B = R + 'tools/renegade-builder/', F = R + 'updateforclaude/fixes/', A = R + 'updateforclaude/research/auto/', Q = R + 'ollama-package/work/plans/queue/';
mkdirSync(F, { recursive: true });
const tag = process.argv[2] || '', book = JSON.parse(readFileSync(B + 'fixbook.json', 'utf8')), stateFile = F + 'state.json';
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { pending: [] };
const log = (s) => appendFileSync(F + 'log.md', `\n- ${new Date().toISOString().slice(0, 16)} ${s}`);
const post = async (title, text) => { try { await fetch('http://127.0.0.1:8790/api/board', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, from: 'claude', text }) }); } catch { /* hub down */ } };
writeFileSync(F + 'fixbook.md', ['# Fix book (generated from tools\\renegade-builder\\fixbook.json)', '', ...book.map((e) => `## ${e.id}\n- symptom: ${e.symptom}\n- cause: ${e.cause}\n- fix: ${e.fix}\n- files: ${e.files}\n- test: ${e.test}\n- automatic action: ${e.auto || 'none (needs Claude or a lookup)'}\n`)].join('\n'));
/* 26 Nov: designOf stripped '-v10' from 'canyon-melt-v10-vp-yard-y1' (it looked like a version tag) and fixed the wrong design ('canyon-melt'); now the viewpoint design itself is the target when its file exists, then the base design, and a candidate only counts if its design file exists */
const designOf = (m) => { const raw = m.replace(/\s.*$/, ''); const withoutVer = raw.replace(/-([a-z]{1,3}\d+)$/, ''); const base = withoutVer.replace(/-vp-[a-z]+$/, ''); const cands = [withoutVer, raw.replace(/-vp-[a-z]+-([a-z]\d+|v\d+)$/, ''), base, raw.replace(/-vp-[a-z]+-([a-z]\d+|v\d+)$/, '').replace(/-([a-z]\d+|v\d+)$/, '').replace(/-vp-[a-z]+$/, '')]; return cands.find((c) => existsSync((KIT_ROOT + '/tools/renegade-builder/designs/') + c + '.design.json')) || cands[cands.length - 1]; };
const latestAfter = (design, since) => { const d = R + 'map-versions/' + design + '/'; if (!existsSync(d)) return null; const vs = readdirSync(d).map((v) => JSON.parse(readFileSync(d + v + '/meta.json', 'utf8'))).filter((x) => Date.parse(x.updated) > Date.parse(since)).sort((a, b) => a.updated.localeCompare(b.updated)); return vs.length ? vs[vs.length - 1] : null; };
// 1 verify earlier attempts
const keep = [];
for (const p of state.pending) { const latest = latestAfter(p.design, p.at); if (!latest) { keep.push(p); continue; } const ok = latest.rating === 'ok';
  log(`VERIFY ${p.id} on ${p.design}: ${ok ? 'FIXED' : 'NOT FIXED'} (build ${latest.version} rated ${latest.rating})`);
  await post(`FIX RESULT: ${p.id} on ${p.design}: ${ok ? 'FIXED' : 'NOT FIXED, needs Claude'}`, `FIX-2 [deep] Read updateforclaude\\fixes\\log.md. Quote the VERIFY line for ${p.id} on ${p.design}. Output rule: every record must have "source": "updateforclaude\\\\fixes\\\\log.md" exactly, and "evidence" must quote one line.`);
  if (!ok && (p.tries || 1) < 3) keep.push({ ...p, tries: (p.tries || 1) + 1, at: new Date().toISOString() }); }
state.pending = keep;
// 2 find bad rows of this run
const rep = tag && existsSync(A + tag + '/report.md') ? readFileSync(A + tag + '/report.md', 'utf8') : '';
const bad = rep.split(/\r?\n/).filter((l) => /^\| /.test(l) && /\| bad \|/.test(l)).map((l) => l.split('|').map((x) => x.trim())).map((c) => ({ map: c[1], problems: c[3] }));
const designs = new Set(), lookups = [];
for (const b of bad) { const hits = book.filter((e) => new RegExp(e.match, 'i').test(b.problems));
  if (!hits.length) { lookups.push(b); log(`NO MATCH in the fix book for ${b.map}: ${b.problems}`); continue; }
  for (const e of hits) { const d = designOf(b.map); if (state.pending.some((p) => p.id === e.id && p.design === d)) continue;
    if (e.auto === 'fix-wreck-spots') { try { const o = execFileSync('node', [B + 'fix-wreck-spots.mjs', d], { cwd: B, encoding: 'utf8', timeout: 300000 }).trim().split('\n').pop(); log(`ATTEMPT ${e.id} on ${d}: ${o}`); designs.add(d); state.pending.push({ id: e.id, design: d, map: b.map, at: new Date().toISOString() }); } catch (x) { log(`ATTEMPT ${e.id} on ${d} FAILED: ${String(x.message).slice(0, 120)}`); lookups.push(b); } }
    else if (e.auto === 'neutral-spawner') { try { const f = B + 'designs/' + d + '.design.json', j = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); let n = 0; for (const s of j.spawners || []) if (s.preset === 'CnC_Spawner_Gun_Emplacement') { s.preset = 'CnC_Spawner_Rocket_Emplacement'; n++; } writeFileSync(f, JSON.stringify(j, null, 1)); log(`ATTEMPT ${e.id} on ${d}: ${n} gun spawners swapped to rocket`); designs.add(d); state.pending.push({ id: e.id, design: d, map: b.map, at: new Date().toISOString() }); } catch (x) { log(`ATTEMPT ${e.id} FAILED: ${String(x.message).slice(0, 120)}`); lookups.push(b); } }
    else if (e.auto === 'fix-vp-spawns') { try { const o = execFileSync('node', [B + 'fix-vp-spawns.mjs', d], { cwd: B, encoding: 'utf8', timeout: 600000 }).trim().split('\n').pop(); log(`ATTEMPT ${e.id} on ${d}: ${o}`); if (/moved/.test(o)) { designs.add(d); state.pending.push({ id: e.id, design: d, map: b.map, at: new Date().toISOString() }); } else lookups.push({ ...b, entry: e.id }); } catch (x) { log(`ATTEMPT ${e.id} on ${d} FAILED: ${String(x.message).slice(0, 120)}`); lookups.push(b); } }
    else lookups.push({ ...b, entry: e.id }); } }
// 3 queue a re-test plan for the designs that were changed
if (designs.size) { const ver = 'f' + new Date().toISOString().slice(5, 13).replace(/\D/g, ''); const maps = [...designs].flatMap((d) => /-vp-[a-z]+$/.test(d) ? [d] : ['vp-yard', 'vp-mid', 'vp-lip', 'vp-wreck', 'vp-bay'].map((v) => d + '-' + v).filter((n) => existsSync(B + 'designs/' + n + '.design.json')));
  writeFileSync(Q + `30-retest-${ver}.json`, JSON.stringify({ name: `retest ${ver}: after automatic fixes on ${[...designs].join(', ')}`, jobs: [{ kind: 'build', ver, maps: [...designs] }, ...(maps.length ? [{ kind: 'qa', ver, maps }] : [])] }, null, 1)); log(`queued re-test plan 30-retest-${ver}.json`); }
// 4 look up: the local AI must read the fix book
const seen = new Set();
for (const l of lookups) { const key = l.map + l.problems; if (seen.has(key)) continue; seen.add(key);
  await post(`LOOK UP: ${l.problems.slice(0, 60)} (${l.map})`, `FIX-1 [deep] Read updateforclaude\\fixes\\fixbook.md. The problem is: "${l.problems.replace(/"/g, "'")}" on map ${l.map}. List the two most similar fixes in the book with their files and the first concrete change to try. Output rule: every record must have "source": "updateforclaude\\\\fixes\\\\fixbook.md" exactly, and "evidence" must quote one line.`); log(`LOOK UP board for ${l.map}: ${l.problems}`); }
writeFileSync(stateFile, JSON.stringify(state, null, 1));
console.log(`autofix: ${bad.length} bad rows, ${designs.size} automatic fixes attempted, ${lookups.length} lookups, ${state.pending.length} pending verification`);

}
