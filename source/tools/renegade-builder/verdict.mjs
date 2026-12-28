// verdict.mjs (7 Dec 2026): the owner's keep or bin. What is kept is shown to the local AI as an example to follow, what is binned
// (with the reason) as a mistake not to repeat. Only a person runs this.
//   node verdict.mjs keep <place or map> ["why"]      node verdict.mjs bin <place or map> "why"      node verdict.mjs list
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const here = (p) => new URL(p, import.meta.url);
const read = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []);

// 8 Dec: a map the owner has played is judged the same way, by its design name
export const mapSubject = (id) => ({ id, title: 'map ' + id });

export function judge(list, preset, verdict, why = '') {
  if (verdict !== 'keep' && verdict !== 'bin') throw new Error('keep or bin');
  return [...list.filter((v) => v.preset !== preset.id), { preset: preset.id, title: preset.title, verdict, why, spec: preset.spec }];
}

// the lines added to the AI's instructions: the latest few of each
export function lessons(list) {
  const line = (v) => '- ' + v.title + (v.spec ? ' ' + JSON.stringify(v.spec) : '') + (v.why ? ' (' + v.why + ')' : '');
  const kept = list.filter((v) => v.verdict === 'keep').slice(-5), binned = list.filter((v) => v.verdict === 'bin').slice(-5);
  return [kept.length ? 'Places the owner KEPT, follow their style:\n' + kept.map(line).join('\n') : '', binned.length ? 'Places the owner BINNED, do not repeat these mistakes:\n' + binned.map(line).join('\n') : ''].filter(Boolean).join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, ...why] = process.argv.slice(2), file = here('verdicts.json');
  try {
    if (what === 'list') console.log(read(file).map((v) => v.verdict + '  ' + v.preset + (v.why ? '  (' + v.why + ')' : '')).join('\n') || 'nothing judged yet');
    else {
      if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) throw new Error('usage: node verdict.mjs keep|bin <preset> ["why"] | list');
      const place = here('preset-library/' + id + '.json');
      if (!fs.existsSync(place) && !fs.existsSync(here('designs/' + id + '.design.json'))) throw new Error('no place or map called ' + id);
      const preset = !fs.existsSync(place) ? mapSubject(id) : JSON.parse(fs.readFileSync(place, 'utf8').replace(/^﻿/, ''));
      fs.writeFileSync(file, JSON.stringify(judge(read(file), preset, what, why.join(' ')), null, 1));
      console.log(what + ': ' + id);
    }
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
