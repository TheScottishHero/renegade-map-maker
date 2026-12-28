// try-seed.mjs <work folder> <seed> <shape>: one layout of a brief, in its own process so several can run at once
import fs from 'node:fs';
import path from 'node:path';
import { compose } from './compose.mjs';
const [work, seed, shape] = process.argv.slice(2), file = path.join(work, 'seed-' + seed + '.json');
try { fs.writeFileSync(file, JSON.stringify(compose(JSON.parse(fs.readFileSync(path.join(work, 'brief.json'), 'utf8')), Number(seed), shape))); }
catch (e) { fs.writeFileSync(file, JSON.stringify({ seed: Number(seed), error: e.message })); }
