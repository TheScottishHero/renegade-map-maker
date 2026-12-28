// tags.mjs (8 Dec 2026, the owner: tag what the local AI builds so we can say use or don't use, and get rid of stuff).
// The tag is in landmarks/<name>.json (build mode: preset-library/<name>.json): by (who made it), made (date), status new | use | no.
//   new  only used when a job names it          use  random maps may pick it too          no  never used
//   node tags.mjs list [new|use|no]
//   node tags.mjs use <names...>
//   node tags.mjs no <names...> [--why "what is wrong with it"]       the reason is also taught to the designer
//   node tags.mjs say "use ai-a ai-b; no ai-c"                       the line the choosing page gives you
//   node tags.mjs page <file.html>                                   drawings with Use / Don't use buttons
//   node tags.mjs remove                                             move every "no" one into rejected/ (not deleted)
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// what the local AI made: every landmark saved from an idea, and every build mode layout (preset-library, kind "yard")
const from = (root, dir, keep) => (fs.existsSync(root + dir) ? fs.readdirSync(root + dir) : []).filter((f) => f.endsWith('.json'))
  .map((f) => ({ ...read(root + dir + '/' + f), name: f.slice(0, -5), dir })).filter(keep).map((p) => ({ ...p, status: p.status ?? 'new' }));
export const made = (root = HERE) => [...from(root, 'landmarks', (p) => p.idea), ...from(root, 'preset-library', (p) => p.kind === 'yard')];

// may a random map pick this landmark? An idea only once a person has said use
// nor a cave made for one map by map-task.mjs
export const atRandom = (p) => !p.byTask && (p.idea ? p.status === 'use' : p.status !== 'no');

export function mark(names, status, why = '', root = HERE) {
  if (!['new', 'use', 'no'].includes(status)) throw new Error('status is new, use or no');
  const where = new Map(made(root).map((p) => [p.name, p.dir])), unknown = names.filter((n) => !where.has(n));
  if (unknown.length || !names.length) throw new Error('not something the local AI made: ' + (unknown.join(', ') || '(nothing named)'));
  for (const name of names) {
    const file = root + where.get(name) + '/' + name + '.json';
    fs.writeFileSync(file, JSON.stringify({ ...read(file), status, ...(why ? { why } : {}) }, null, 1));
    if (status === 'no' && why) fs.appendFileSync(root + (where.get(name) === 'landmarks' ? 'jobs/02-idea.job.md' : 'jobs/03-layout.md'), '- the owner said no to ' + name.replace(/^ai-/, '').replace(/-/g, ' ') + ': ' + why.replace(/\s+/g, ' ').slice(0, 200) + '\n');
  }
  return names;
}

export function remove(root = HERE) {
  const no = made(root).filter((p) => p.status === 'no');
  fs.mkdirSync(root + 'rejected', { recursive: true });
  for (const { name, dir } of no) {
    for (const [where, to] of dir === 'landmarks' ? [['landmarks', '.landmark.json'], ['shapes', '.shape.json']] : [['preset-library', '.yard.json']]) {
      if (fs.existsSync(root + where + '/' + name + '.json')) fs.renameSync(root + where + '/' + name + '.json', root + 'rejected/' + name + to);
    }
  }
  return no.map((p) => p.name);
}

async function page(file) {
  const { picture } = await import('./idea.mjs');
  const clean = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // an idea has a drawing from its shape; a layout has its textured picture
  const shot = (p) => HERE + '../map-system/preset-views/' + p.name + '.png';
  const seen = (p) => (p.dir === 'landmarks' ? picture(read(HERE + 'shapes/' + p.name + '.json')).replace('width="560"', 'width="100%"') : '<img width="100%" src="data:image/png;base64,' + fs.readFileSync(shot(p)).toString('base64') + '">');
  const cards = made().filter((p) => fs.existsSync(p.dir === 'landmarks' ? HERE + 'shapes/' + p.name + '.json' : shot(p))).sort((a, b) => String(b.made ?? '').localeCompare(String(a.made ?? ''))).map((p) =>
    '<div class="c" data-n="' + p.name + '" data-s="' + p.status + '"><b>' + p.name + '</b><br><small>' + clean(p.use ?? p.asked) + '<br>' + clean((p.by ?? '') + ' ' + (p.made ?? '')) + '</small>'
    + seen(p) + '<button data-v="use">Use</button> <button data-v="no">Don\'t use</button></div>');
  fs.writeFileSync(file, '<!doctype html><meta charset="utf-8"><title>Choose</title><style>body{font-family:sans-serif;background:#ddd;margin:12px;padding-bottom:90px}#g{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}.c{background:#eee;padding:8px;border:3px solid #eee}.c[data-s=use]{border-color:#2a2}.c[data-s=no]{border-color:#c22;opacity:.55}button{padding:6px 10px}#o{position:fixed;left:0;right:0;bottom:0;background:#222;color:#fff;padding:10px;font-family:monospace;white-space:pre-wrap}</style>'
    + '<h3>Made by the local AI: ' + cards.length + ' (not pictures from inside the game)</h3><p>Press Use or Don\'t use, then copy the line at the bottom and send it to Claude.</p><div id="g">' + cards.join('') + '</div><div id="o">Nothing chosen yet</div>'
    + '<script>const picked={};document.querySelectorAll("button").forEach(b=>b.onclick=()=>{const c=b.closest(".c");c.dataset.s=b.dataset.v;picked[c.dataset.n]=b.dataset.v;const line=["use","no"].map(v=>{const n=Object.keys(picked).filter(k=>picked[k]===v);return n.length?v+" "+n.join(" "):""}).filter(Boolean).join("; ");document.getElementById("o").textContent=line})</script>');
  return cards.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, ...rest] = process.argv.slice(2);
  try {
    const i = rest.indexOf('--why'), why = i < 0 ? '' : rest.splice(i, 2)[1] ?? '';
    if (what === 'list') for (const p of made().filter((q) => !rest[0] || q.status === rest[0])) console.log(p.status.padEnd(4) + p.name + '  ' + (p.by ?? '') + ' ' + (p.made ?? ''));
    else if (what === 'use' || what === 'no' || what === 'new') console.log(what + ': ' + mark(rest, what, why).join(', '));
    else if (what === 'say') for (const part of rest.join(' ').split(';')) { const [status, ...names] = part.trim().split(/\s+/); if (status) console.log(status + ': ' + mark(names, status).join(', ')); }
    else if (what === 'page') console.log((await page(rest[0] ?? HERE + 'ideas/CHOOSE.html')) + ' on the page');
    else if (what === 'remove') console.log('moved to rejected/: ' + (remove().join(', ') || 'nothing marked no'));
    else console.log('usage: list|use|no|say|page|remove');
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
