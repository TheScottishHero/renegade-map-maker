// known-fixes.mjs (31 Dec 2026, the owner: "all the fixes we did from all versions need to be in local ai"): what was put right in every version, and what each fault
// taught us, found by a word. It reads CHANGELOG.md and guides/LESSONS.md themselves, so a new version is in it as soon as it is written down.
//   node source/tools/map-studio/known-fixes.mjs harvester stuck
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LITTLE = new Set('the and for with that this are was not does has have why how what when from into its can you map maps'.split(' ')), stem = (w) => w.replace(/(ing|ers|er|ed|es|s)$/, '');
const words = (t) => [...new Set(String(t ?? '').toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => !LITTLE.has(w)).map(stem);
export function entries(changes = read('CHANGELOG.md'), lessons = read('guides/LESSONS.md')) {
  const out = [], take = (text, from) => { let head = ''; for (const l of text.split('\n')) { const h = /^#+ (.*)/.exec(l); if (h) { head = h[1]; continue; } const t = l.replace(/^\s*(?:[-*]|\d+\.) /, '').trim(); if (/^\s*(?:[-*]|\d+\.) /.test(l)) out.push({ from: from(head), text: t }); else if (t && !/^[|`]/.test(t)) { if (l.startsWith('  ') && out.length) out.at(-1).text += ' ' + t; else out.push({ from: from(head), text: t }); } } };
  let v = ''; take(changes, (h) => { const m = /^\d+\.\d+\.\d+/.exec(h); if (m) v = m[0]; return 'version ' + v; }); take(lessons, (h) => 'lesson: ' + h); return out.filter((e) => e.text.length > 25);
}
export function knownFixes(about, most = 6, list = entries()) {
  const want = words(about); if (!want.length) return { ok: false, why: 'say in a few words what is wrong, for example: harvester stuck' };
  const sets = list.map((e) => new Set(words(e.text + ' ' + e.from))), rare = want.map((w) => Math.log(1 + list.length / (1 + sets.filter((s) => s.has(w)).length)));
  const hit = list.map((e, i) => ({ e, n: want.reduce((s, w, k) => s + (sets[i].has(w) ? rare[k] : 0), 0) })).filter((q) => q.n > 0).sort((a, b) => b.n - a.n).slice(0, most);
  return hit.length ? { ok: true, fixes: hit.map(({ e }) => ({ from: e.from, text: e.text.length > 420 ? e.text.slice(0, 417) + '...' : e.text })) } : { ok: true, fixes: [], why: 'nothing is written down about that: say so, and do not guess' };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) console.log(JSON.stringify(knownFixes(process.argv.slice(2).join(' ')), null, 1));
