// trainer-note.mjs (8 Dec 2026, the owner: if it has questions, we fill that gap in). The builder's "ask" and "cannot" steps
// land here. A person (or Claude) reads trainer/questions.md and writes the answer into jobs/01-build.job.md.
//   node trainer-note.mjs question|cannot "words"
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const [kind, words] = process.argv.slice(2);
if (!['question', 'cannot'].includes(kind) || !words) { console.log('usage: question|cannot "words"'); process.exit(1); }
const dir = fileURLToPath(new URL('trainer/', import.meta.url));
fs.mkdirSync(dir, { recursive: true });
fs.appendFileSync(dir + 'questions.md', '- ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' ' + kind.toUpperCase() + ': ' + words.replace(/\s+/g, ' ') + '\n');
console.log(kind === 'question' ? 'Written down. Nobody can answer now: choose the best you can with what the tools list, or use cannot.' : 'Written down. Leave that one out and carry on with the rest.');
