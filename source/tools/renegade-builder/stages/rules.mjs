import { D, node, chk, done } from './_lib.mjs';
// rules (3 Dec, the owner: what we sign off goes into the master scripts): the signed-off map rules, from check-map-rules.mjs.
const o = node('check-map-rules.mjs', D), lines = o.split('FAIL ').slice(1).map((l) => l.split('RULES ')[0].trim());
done({ checks: [chk('signed-off map rules', o.includes('RULES OK'), lines.length, lines.join(' / ') || 'RULES OK')] });
