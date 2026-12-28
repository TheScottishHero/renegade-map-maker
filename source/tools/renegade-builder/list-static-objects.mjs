// list-static-objects.mjs (7 Dec 2026): lists the STATIC objects of a built level (rocks, pedestals, blocks, pines...) from the .lsd inside a mix.
// Record layout (probed on offline13 C&C_Peniswar.lsd): a length-prefixed ASCII name, then within ~40 bytes a row-major 3x4 transform
// (rows r0 r1 r2 tx | r3 r4 r5 ty | r6 r7 r8 tz). Rotation values lie in [-1,1]; positions within +-3000 m.
// Usage: node list-static-objects.mjs <mix> [--name DSP_ROCK] [--json out.json]
// Output: one record per object: name (as stored), model (part before the dot), at [x,y,z], rot (9 values), offset in the .lsd.
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { realName } from './tint-names.mjs';

// 25 Dec 2026: our own pieces have a hyphen in their name (gdi-tower, side-deck). They were missed here, so no check ever looked at them
// 27 Dec 2026 (the owner: the War Factory is missing): the game's own parts have # and ^ in their names (MGWEP_INT_N02.MGWEP#000, WEP#SHUNT). Every
// interior and the big factory doors were skipped, so pictures showed hollow buildings and no check looked at them
const NAME = /^[A-Za-z][A-Za-z0-9_#^-]{2,}(\.[A-Za-z0-9_#^-]+)?$/;

function readTransform(b, from, to) {
  for (let o = from; o + 48 <= to; o++) {
    const f = []; for (let i = 0; i < 12; i++) f.push(b.readFloatLE(o + i * 4));
    const rot = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => f[i]);
    const pos = [3, 7, 11].map((i) => f[i]);
    const rows = [rot.slice(0, 3), rot.slice(3, 6), rot.slice(6, 9)];
    const unit = rows.every((r) => Math.abs(Math.hypot(...r) - 1) < 0.02);
    if (unit && rot.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.001) && pos.every((v) => Number.isFinite(v) && Math.abs(v) < 3000) && pos.some((v) => Math.abs(v) > 0.01)) {
      return { at: pos.map((v) => +v.toFixed(2)), rot: rot.map((v) => +v.toFixed(3)), off: o };
    }
  }
  return null;
}

// Returns every static object record found in the .lsd buffer. Each name is matched once, at its first transform.
export function listStaticObjects(b) {
  const out = []; const seen = new Set();
  for (let q = 0; q < b.length - 4; q++) {
    const n = b[q];
    if (n < 4 || n > 40 || q + 1 + n > b.length) continue;
    const s = b.toString('latin1', q + 1, q + 1 + n).split(String.fromCharCode(0))[0];
    if (!NAME.test(s)) continue;
    const tr = readTransform(b, q + 1 + n, Math.min(b.length, q + 1 + n + 64));
    if (!tr) continue;
    const key = s + '@' + tr.at.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    const drawn = s.split('.')[0], model = realName(drawn);
    out.push({ name: model === drawn ? s : model + s.slice(drawn.length), model, ...(model !== drawn && { drawn }), at: tr.at, rot: tr.rot, offset: q });
  }
  return out;
}

if (process.argv[1] && /list-static-objects\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const mixPath = args[0];
  const m = readMix(mixPath);
  const lsd = m.entries.find((x) => /\.lsd$/i.test(x.name));
  if (!lsd) { console.log('NO .lsd IN MIX'); process.exit(2); }
  let objs = listStaticObjects(Buffer.from(lsd.data));
  const want = arg('--name');
  if (want) objs = objs.filter((o) => o.model.toUpperCase().startsWith(want.toUpperCase()));
  const counts = {}; for (const o of objs) counts[o.model] = (counts[o.model] || 0) + 1;
  console.log(`STATIC OBJECTS: ${objs.length}`);
  console.log(JSON.stringify(counts));
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(objs, null, 2));
}
