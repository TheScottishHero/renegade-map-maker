// guide.mjs (8 Dec 2026, the owner: "a job file and a resolve file; don't change the base scripts, follow them").
//   jobs/NN-name.job.md        the proven way to do the job: the model reads it before it starts
//   jobs/NN-name.resolve.json  "if you get this error, do this": looked up the moment a step fails
// The model never edits a script. The only thing it adds to is the resolve file, and only with what actually worked.
//   node guide.mjs list                   what is in every resolve file
//   node guide.mjs keep|bin 01 <number>   use a learned fix from now on, or delete it
//   node guide.mjs review                 what to decide: how often each fix was needed, and what got stuck
//   node guide.mjs done 01 <number> "where it went"   the fix is now in the base script: record it, clear it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const JOBS = fileURLToPath(new URL('jobs/', import.meta.url));
export const STUCK = 3;        // the same error this many times: stop, a person looks
export const TRUSTED = 2;      // a learned fix is used once it has worked this many times, or a person keeps it

// the same error with other numbers or names in it is still the same error
export const keyOf = (error) => String(error).replace(/ai-[a-z0-9-]+/g, 'NAME').replace(/-?\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().slice(0, 160);

// after a review: the fix is now part of the base script (and its test), so it leaves the resolve file
export function done(id, number, where, dir = JOBS) {
  if (!String(where ?? '').trim()) throw new Error('say where in the base script the fix went');
  const file = fs.readdirSync(dir).find((f) => f.startsWith(id + '-') && f.endsWith('.resolve.json'));
  const data = file && JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')), fix = data?.fixes[Number(number) - 1];
  if (!fix) throw new Error('no fix number ' + number + ' for job ' + id);
  data.fixes.splice(Number(number) - 1, 1);
  data.stuck = data.stuck.filter((s) => !(fix.when ? new RegExp(fix.when, 'i').test(s.example) : s.key === fix.key));
  fs.writeFileSync(path.join(dir, file), JSON.stringify(data, null, 1));
  fs.appendFileSync(path.join(dir, 'CONFIRMED.md'), '- ' + new Date().toISOString().slice(0, 10) + ' job ' + id + ': `' + (fix.when ?? fix.key) + '` (needed ' + (fix.used ?? 0) + ' times) -> ' + String(where).trim() + '\n');
  return fix;
}

export function guide(id, dir = JOBS) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  const find = (end) => files.find((f) => f.startsWith(id + '-') && f.endsWith(end));
  const jobFile = find('.job.md'), file = path.join(dir, find('.resolve.json') ?? id + '-job.resolve.json');
  const read = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { fixes: [], stuck: [] });
  const write = (data) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 1)); };
  const seen = new Map();
  let open = null;      // the error waiting to be put right
  return {
    job: jobFile ? fs.readFileSync(path.join(dir, jobFile), 'utf8') : '',
    file,
    // a step failed: what to tell the model, and whether to give up
    failed(error, what = '') {
      const key = keyOf(error), count = (seen.get(key) ?? 0) + 1;
      seen.set(key, count);
      open = { key, what };
      const now = read(), known = now.fixes.filter((f) => (f.when ? new RegExp(f.when, 'i').test(error) : f.key === key && (f.kept || f.worked >= TRUSTED))).slice(0, 2);
      if (known.length) { for (const f of known) f.used = (f.used ?? 0) + 1; write(now); }
      const hint = known.map((f) => 'KNOWN FIX: ' + f.do).join('\n');
      if (count < STUCK) return { hint, count, stuck: false };
      const data = read();
      if (!data.stuck.some((s) => s.key === key)) { data.stuck.push({ key, example: String(error).slice(0, 300), tried: what.slice(0, 300), date: new Date().toISOString().slice(0, 10) }); write(data); }
      return { hint, count, stuck: true };
    },
    // a step worked: if it put the last error right, remember what did it
    worked(what) {
      if (!open || !what || what === open.what) { open = null; return; }
      const data = read(), old = data.fixes.find((f) => f.key === open.key);
      if (old) old.worked = (old.worked ?? 0) + 1;
      else data.fixes.push({ key: open.key, do: 'This worked before: ' + what.slice(0, 300), worked: 1, learned: true });
      write(data);
      open = null;
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, number, where] = process.argv.slice(2);
  if (what === 'done') {
    try { console.log('cleared: ' + (done(id, number, where).when ?? 'learned fix') + ' (recorded in jobs/CONFIRMED.md)'); } catch (e) { console.log(e.message); process.exit(1); }
  }
  const all = fs.readdirSync(JOBS).filter((f) => f.endsWith('.resolve.json')).filter((f) => !id || what === 'done' || f.startsWith(id + '-'));
  for (const f of all) {
    const data = JSON.parse(fs.readFileSync(JOBS + f, 'utf8'));
    if (what === 'keep' || what === 'bin') {
      const i = Number(number) - 1;
      if (!data.fixes[i]) { console.log('no fix number ' + number); process.exit(1); }
      if (what === 'bin') data.fixes.splice(i, 1); else data.fixes[i].kept = true;
      fs.writeFileSync(JOBS + f, JSON.stringify(data, null, 1));
    }
    console.log(f);
    data.fixes.forEach((x, i) => console.log('  ' + (i + 1) + '. ' + (x.learned ? (x.kept || x.worked >= TRUSTED ? '[learned, in use] ' : '[learned, waiting] ') : '[written] ') + (x.when ?? x.key) + ' -> ' + x.do.slice(0, 140) + (what === 'review' ? ' (needed ' + (x.used ?? 0) + ' times)' : '')));
    for (const s of data.stuck) console.log('  STUCK ' + s.date + ': ' + s.example.slice(0, 160));
  }
}
