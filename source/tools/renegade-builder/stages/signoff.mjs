import { map, J, D, DF, MB, ROOT, node, sh, chk, design, done, first, flags } from './_lib.mjs';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { signoff } from '../batch-evidence.mjs';
// signoff: the owner plays it and writes jobs/<map>/signoff.md.
const batch = signoff('all');
done({ checks: [
  chk('the owner signed (jobs/<map>/signoff.md)', existsSync(J + 'signoff.md')),
  chk('current batch sign-off', batch.pass, batch.reason, batch.pass ? '' : 'NOT SIGNED OFF')
] });
