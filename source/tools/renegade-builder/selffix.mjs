// selffix.mjs (8 Dec 2026, the owner: let it try to correct itself, review the change, then apply it to the main script).
//   node selffix.mjs [how many=2]        the local AI tries to repair designs that stayed refused
//   node selffix.mjs reject <id> "why"   it passed but is wrong: write the lesson down so it is not offered again
//   node selffix.mjs apply <id>          after a person has read trainer/proposals/<id>.md: put that edit in the real script
// It only ever edits a COPY in tools/_sandbox. An edit is proposed only if the refused design then passes, nothing hangs
// in the air, and the existing tests still pass. The copy runs with no network, no writing and no other programs.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { QWEN } from '../local-ai/which-model.mjs';
import { expand } from './shape-expand.mjs';
import { problems, cutOff } from './shape-check.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SANDBOX = here('../_sandbox'), PROPOSALS = here('trainer/proposals');
export const EDITABLE = ['shape-expand.mjs', 'shape-repair.mjs'];
const TESTS = ['shape-check.test.mjs', 'shape-expand.test.mjs', 'shape-repair.test.mjs'];
const lf = (s) => s.replace(/\r\n/g, '\n');

export function parseEdit(text) {
  const m = /\{[\s\S]*\}/.exec(String(text ?? ''));
  try {
    const e = JSON.parse(m?.[0]);
    return EDITABLE.includes(e.file) && typeof e.old === 'string' && e.old.length > 10 && typeof e.new === 'string' ? e : null;
  } catch { return null; }
}

export function applyEdit(dir, edit) {
  const file = path.join(dir, edit.file), s = lf(fs.readFileSync(file, 'utf8')), old = lf(edit.old);
  if (s.split(old).length !== 2) return false;      // the text to replace must be there exactly once
  fs.writeFileSync(file, s.replace(old, () => lf(edit.new)));
  return true;
}

// refused designs that are still refused today, one for each kind of refusal
export function stillBroken(dir = here('trainer/refused')) {
  const seen = new Map();
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).sort().reverse() : []) {
    const run = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const { step } of run.tried) {
      if (!Array.isArray(step?.parts)) continue;
      const why = problems(expand(step));
      if (!why.length) continue;
      const kind = why[0].replace(/-?\d+(\.\d+)?/g, '#').slice(0, 60);
      if (!seen.has(kind)) seen.set(kind, { idea: run.idea, step, why });
    }
  }
  return [...seen.values()];
}

export function freshSandbox() {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
  fs.mkdirSync(SANDBOX);
  for (const f of fs.readdirSync(here('.'))) if (f.endsWith('.mjs') && !f.includes('.bak')) fs.copyFileSync(here(f), path.join(SANDBOX, f));
}

// run code from the copy with reading only
const locked = (args) => spawnSync(process.execPath, ['--permission', '--allow-fs-read=' + here('..'), ...args], { cwd: SANDBOX, encoding: 'utf8', timeout: 120000, windowsHide: true });

// every design kept from earlier runs: the refused ones and the saved ideas
const known = () => {
  const list = (dir) => (fs.existsSync(here(dir)) ? fs.readdirSync(here(dir)).map((f) => JSON.parse(fs.readFileSync(here(dir + '/' + f), 'utf8'))) : []);
  return [...list('trainer/refused').flatMap((r) => r.tried.map((t) => t.step)), ...list('shapes')].filter((d) => Array.isArray(d?.parts));
};

export function judge(step) {
  fs.writeFileSync(path.join(SANDBOX, 'case.json'), JSON.stringify(step));
  fs.writeFileSync(path.join(SANDBOX, 'case.mjs'), `import fs from 'node:fs';
import { expand } from './shape-expand.mjs';
import { problems } from './shape-check.mjs';
import { hanging } from './shape-repair.mjs';
const built = expand(JSON.parse(fs.readFileSync(new URL('case.json', import.meta.url), 'utf8')));
const why = problems(built);
if (!why.length && hanging(built.parts).length) why.push('a ramp starts or ends in mid air');
console.log(JSON.stringify(why));
`);
  const one = locked(['case.mjs']);
  if (one.status !== 0) return 'the script no longer runs: ' + String(one.stderr).split('\n').find((l) => /Error/.test(l));
  const why = JSON.parse(one.stdout);
  if (why.length) return 'the design is still refused: ' + why.join('; ');
  // 8 Dec (Codex review): every design that passes today must still pass with the edit
  const good = known().filter((d) => !problems(expand(d)).length);
  fs.writeFileSync(path.join(SANDBOX, 'corpus.json'), JSON.stringify(good));
  fs.writeFileSync(path.join(SANDBOX, 'corpus.mjs'), `import fs from 'node:fs';
import { expand } from './shape-expand.mjs';
import { problems } from './shape-check.mjs';
const all = JSON.parse(fs.readFileSync(new URL('corpus.json', import.meta.url), 'utf8'));
console.log(all.filter((d) => problems(expand(d)).length).length);
`);
  const all = locked(['corpus.mjs']);
  if (all.status !== 0 || Number(all.stdout) > 0) return 'it breaks ' + (Number(all.stdout) || 'some') + ' designs that pass today';
  for (const t of TESTS) {
    const r = locked([t]);
    if (r.status !== 0) return 'it broke a test in ' + t + ': ' + (String(r.stdout).split('\n').find((l) => /✖/.test(l)) ?? '').trim();
  }
  return null;
}

const send = async (messages, thinking) => {
  const r = await fetch(QWEN.url + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(1200000),
    body: JSON.stringify({ model: QWEN.model, stream: false, temperature: 0.4, max_tokens: 8000, chat_template_kwargs: { enable_thinking: thinking }, messages }) });
  return (await r.json()).choices?.[0]?.message?.content ?? '';
};
// 8 Dec (the owner: slower is fine if better): think when asked; it can think its whole allowance away, so then ask plainly
const ask = async (messages, thinking = false) => (thinking && (await send(messages, true))) || send(messages, false);

// one top level function of a script, as written
export function functionText(source, name) {
  const lines = lf(source).split('\n');
  const at = lines.findIndex((l) => new RegExp('^(export )?(async )?function ' + name + '\\b|^(export )?const ' + name + ' =').test(l));
  if (at < 0) return null;
  if (!/[{(]$/.test(lines[at].trimEnd())) return lines[at];
  const end = lines.findIndex((l, i) => i > at && /^[})]/.test(l));
  return lines.slice(at, end + 1).join('\n');
}

// what the model cannot work out by reading: what is really there where it fails
export function facts(step) {
  const built = expand(step), why = problems(built), out = ['After expand() the design has ' + built.parts.length + ' boxes and ' + built.parts.filter((p) => p.up).length + ' ramps.'];
  const show = (p) => 'x ' + p.x.join('..') + ' y ' + p.y.join('..') + ' z ' + p.z.join('..') + (p.up ? ' ramp up ' + p.up : '') + (p.floor ? ' floor' : '') + (p.roof ? ' roof' : '');
  const spot = why[0]?.startsWith('nobody can walk') ? cutOff(built) : null;
  if (spot) {
    const near = built.parts.filter((p) => spot.x > p.x[0] - 1.5 && spot.x < p.x[1] + 1.5 && spot.y > p.y[0] - 1.5 && spot.y < p.y[1] + 1.5);
    out.push('The place nobody reaches is at x ' + spot.x + ', y ' + spot.y + ', height ' + +spot.z.toFixed(2) + '. Boxes at or within 1.5 m of it:', ...near.slice(0, 14).map(show));
    out.push('repair() gave up: none of its doorways or ramps opened more of the design without breaking a rule.');
  } else {
    const n = Number(/part (\d+)/.exec(why[0] ?? '')?.[1]);
    if (n) out.push('The refused box as built: ' + JSON.stringify(built.parts[n - 1]));
  }
  return out.join('\n');
}

// what has been tried before, so the same wrong change is not offered twice
const LESSONS = here('trainer/LESSONS.md');
export const lesson = (text, file = LESSONS) => fs.appendFileSync(file, '- ' + new Date().toISOString().slice(0, 10) + ' ' + text.replace(/\s+/g, ' ').slice(0, 300) + '\n');
const lessons = () => (fs.existsSync(LESSONS) ? fs.readFileSync(LESSONS, 'utf8').trim().split('\n').slice(-12).join('\n') : '');

const readJson = (text) => { try { return JSON.parse(/\{[\s\S]*\}/.exec(text)?.[0]); } catch { return null; } };

async function fix(broken, n) {
  const source = (f) => lf(fs.readFileSync(here(f), 'utf8'));
  const guideText = lf(fs.readFileSync(here('trainer/CODE-GUIDE.md'), 'utf8'));
  const problem = ['The refusal: ' + broken.why.join('; '), facts(broken.step), 'The design as written: ' + JSON.stringify(broken.step).slice(0, 10000)].join('\n');
  // first: understand it. No editing yet.
  const seen = await ask([{ role: 'user', content: [guideText, lessons() && 'Tried before:\n' + lessons(), 'A design is refused that the code should have put right by itself.', problem,
    'Do NOT write code yet. Say which one function is the cause and why. Reply with JSON only:',
    '{"file":"shape-expand.mjs or shape-repair.mjs","function":"its name","cause":"two sentences","change":"what to change, in words"}'].filter(Boolean).join('\n') }], true);
  const found = readJson(seen);
  const file = EDITABLE.includes(found?.file) ? found.file : broken.why[0].startsWith('nobody can walk') ? 'shape-repair.mjs' : 'shape-expand.mjs';
  const text = found?.function && /^\w+$/.test(found.function) ? functionText(source(file), found.function) : null;
  console.log('  it says: ' + (found ? file + ' ' + found.function + ': ' + found.cause : 'nothing readable'));
  // then: change only that
  const talk = [{ role: 'user', content: [guideText, problem, 'Your own reading: ' + (found?.cause ?? '') + ' Change: ' + (found?.change ?? ''),
    text ? 'The function ' + found.function + ' in ' + file + ':\n' + text : 'The module ' + file + ':\n' + source(file),
    'Make that ONE small change. Reply with JSON only:',
    '{"file":"' + file + '","old":"the exact lines to replace, copied from the code above","new":"the lines that replace them","reason":"one sentence"}'].join('\n') }];
  let last = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    const reply = await ask(talk), edit = parseEdit(reply);
    let wrong = 'the reply was not one JSON edit of an allowed file';
    if (edit) {
      freshSandbox();
      wrong = applyEdit(SANDBOX, edit) ? judge(broken.step) : '"old" is not in the file exactly once: copy it exactly';
    }
    console.log('  try ' + attempt + ': ' + (wrong ?? 'PASSES'));
    if (!wrong) {
      fs.mkdirSync(PROPOSALS, { recursive: true });
      const id = Date.now() + '-' + n;
      fs.writeFileSync(path.join(PROPOSALS, id + '.json'), JSON.stringify({ ...edit, refusal: broken.why, step: broken.step }, null, 1));
      fs.writeFileSync(path.join(PROPOSALS, id + '.md'), ['# ' + id + ' (' + edit.file + ')', 'Idea: ' + broken.idea, 'Was refused: ' + broken.why.join('; '), 'Its reading: ' + (found?.cause ?? ''), 'Its reason: ' + (edit.reason ?? ''), '', '## Take out', '```js', edit.old, '```', '## Put in', '```js', edit.new, '```'].join('\n') + '\n');
      return id;
    }
    last = (edit?.reason ?? 'no usable edit') + ' -> rejected: ' + wrong;
    talk.push({ role: 'assistant', content: reply.slice(0, 2000) }, { role: 'user', content: 'That did not work: ' + wrong + '\nSend a different JSON edit of the ORIGINAL code.' });
  }
  lesson('For "' + broken.why[0].slice(0, 80) + '" in ' + file + ': ' + last);
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, why] = process.argv.slice(2);
  if (what === 'reject') {
    const p = JSON.parse(fs.readFileSync(path.join(PROPOSALS, id + '.json'), 'utf8'));
    lesson('Reviewer rejected a change to ' + p.file + ' (' + (p.reason ?? '') + '): ' + (why ?? 'no reason given'));
    for (const end of ['.json', '.md']) fs.rmSync(path.join(PROPOSALS, id + end));
    console.log('rejected and written to trainer/LESSONS.md');
  } else if (what === 'apply') {
    const p = JSON.parse(fs.readFileSync(path.join(PROPOSALS, id + '.json'), 'utf8'));
    fs.copyFileSync(here(p.file), here(p.file.replace('.mjs', '.bak-selffix-' + id + '.mjs')));
    freshSandbox();
    if (!applyEdit(SANDBOX, p)) { console.log('the script has changed since: not applied'); process.exit(1); }
    const wrong = judge(p.step);
    if (wrong) { console.log('not applied: ' + wrong); process.exit(1); }
    applyEdit(here('.'), p);
    lesson('APPLIED to ' + p.file + ' for "' + p.refusal[0].slice(0, 60) + '": ' + (p.reason ?? ''));
    console.log('applied to ' + p.file + '. Add the FIX-LOG line and recipe.');
  } else {
    const list = stillBroken().slice(0, Number(what ?? 2));
    console.log(list.length + ' kinds of refusal still unfixed');
    let n = 0;
    for (const broken of list) {
      console.log('FIXING: ' + broken.why[0].slice(0, 120));
      const done = await fix(broken, ++n);
      console.log(done ? 'PROPOSED trainer/proposals/' + done + '.md' : 'no fix found: for Codex or a person');
    }
    fs.rmSync(SANDBOX, { recursive: true, force: true });
  }
}
