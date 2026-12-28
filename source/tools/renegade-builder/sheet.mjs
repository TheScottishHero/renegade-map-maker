import fs from 'node:fs';
import { picture } from './idea.mjs';
import { hanging } from './shape-repair.mjs';
const runs = fs.readdirSync('trainer/runs').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync('trainer/runs/' + f, 'utf8')));
const since = Number(process.argv[3] ?? 0);
let cards = [];
for (const r of runs.slice(since)) for (const [i, n] of r.saved.entries()) {
  const s = JSON.parse(fs.readFileSync('shapes/' + n + '.json', 'utf8'));
  cards.push('<div><b>' + n + '</b><br><small>' + r.ideas.filter((x) => x !== r.impossible)[i] + ' (' + r.name + ')</small><br>' + picture(s).replace('width="560"', 'width="100%"') + '</div>');
  console.log(n, 'parts', s.parts.length, 'props', s.props?.length ?? 0, 'repairs', s.repaired?.length ?? 0, 'hanging', hanging(s.parts).length);
}
fs.writeFileSync(process.argv[2], '<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;background:#ddd"><h3>Training run structures (drawings, not game pictures)</h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font-size:11px">' + cards.join('') + '</div>');
