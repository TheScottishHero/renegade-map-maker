// seat-props.mjs (7 Dec 2026): lower every design prop that rim-gap.mjs finds hanging, by its gap plus 5 cm. Rebuild afterwards.
// Pines are not touched: peniswar-build.mjs seats them. Usage: node seat-props.mjs <design name> <built mix>
import fs from 'node:fs';
import { checkRims } from './rim-gap.mjs';

export function seat(design, flags) {
  const changed = [], missed = [];
  for (const f of flags.filter((x) => !/^PINE/i.test(x.model))) {
    const m = design.models.find((q) => q.model.toUpperCase() === f.model && Math.hypot(q.at[0] - f.at[0], q.at[1] - f.at[1]) < 1);
    if (!m || m.z === undefined) { missed.push(f); continue; }
    m.z = +(m.z - f.gap - 0.05).toFixed(3);
    changed.push({ model: m.model, at: m.at, z: m.z, loweredBy: +(f.gap + 0.05).toFixed(2) });
  }
  return { changed, missed };
}

if (process.argv[1] && /seat-props\.mjs$/.test(process.argv[1])) {
  const [name, mix] = process.argv.slice(2);
  if (!name || !mix) { console.log('USAGE: node seat-props.mjs <design name> <built mix>'); process.exit(2); }
  const file = new URL('designs/' + name + '.design.json', import.meta.url), text = fs.readFileSync(file, 'utf8');
  const d = JSON.parse(text.replace(/^﻿/, ''));
  const r = seat(d, checkRims(mix).flags);
  if (r.changed.length) fs.writeFileSync(file, JSON.stringify(d, null, 1));
  console.log(`SEATED ${r.changed.length} props`); for (const c of r.changed) console.log('  ' + JSON.stringify(c));
  if (r.missed.length) console.log('NOT IN DESIGN (needs a person): ' + JSON.stringify(r.missed));
}
