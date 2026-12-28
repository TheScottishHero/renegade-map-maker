// ai-ideas.mjs (7 Dec 2026): the places in PLACE-IDEAS.md that can be tried now, for the local AI.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function ready(text, words = []) {
  let group = '';
  return text.split('\n').flatMap((line) => {
    if (line.startsWith('## ')) group = line.slice(3).trim();
    const m = /^\|(\d+)\|([^|]+)\|([^|]+)\|ready\|/.exec(line);
    return m ? [m[1] + '. ' + m[2] + ' (' + group + '): ' + m[3]] : [];
  }).filter((row) => !words.length || words.some((w) => row.toLowerCase().includes(w.toLowerCase())));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(ready(readFileSync(new URL('PLACE-IDEAS.md', import.meta.url), 'utf8'), process.argv.slice(2)).join('\n') || 'none match');
