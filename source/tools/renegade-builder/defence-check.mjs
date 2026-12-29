// defence-check.mjs (25 Dec 2026, the owner: "Nod have obelisk and 2 turrets, GDI have advanced guard tower and 2 gun turrets that are PC controlled").
// Counts what is really in the finished map, not what the design asked for. Usage: node defence-check.mjs <built mix>
import { readMix } from './mix-lib.mjs';
import { buildingRecords } from './small-base.mjs';
import { FIRST_NODE } from './silos.mjs';

const kids = (b, s, e) => { const out = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), size = raw & 0x7fffffff; if (p + 8 + size > e) break; out.push({ t: b.readUInt32LE(p), ds: p + 8, de: p + 8 + size, c: raw >>> 31 }); p += 8 + size; } return out; };
const field = (b, k, chunk, id) => {
  if (k.c) { for (const c of kids(b, k.ds, k.de)) { const v = field(b, c, chunk, id); if (v !== null) return v; } return null; }
  if (k.t === chunk) for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) if (b[q] === id && b[q + 1] === 4) return b.readInt32LE(q + 2);
  return null;
};
// 29 Dec: a silo is a building record too. A small base with two silos was taken for a full one, and a good map was turned away: silos are not counted
export const smallBase = (ldd) => buildingRecords(ldd).found.filter((r) => r.node < FIRST_NODE).length === 6;
export function defences(ldd) {
  let at = { ds: 0, de: ldd.length };
  for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) { at = kids(ldd, at.ds, at.de).find((x) => x.t === id); if (!at) throw new Error('no object list in the level data'); }
  const out = { GDI: { main: 0, guns: 0 }, Nod: { main: 0, guns: 0 } }, TEAM = 207011214;
  for (const r of kids(ldd, at.ds, at.de)) {
    if (r.t === 0x40110) out[field(ldd, r, TEAM, 1) === 1 ? 'GDI' : 'Nod'].guns++;
  }
  // the firing scripts are kept in a list of their own, one entry for each working thing
  const text = ldd.toString('latin1'), count = (w) => text.split(w).length - 1;
  out.GDI.main = count('M00_Advanced_Guard_Tower'); out.Nod.main = count('M00_Nod_Obelisk_CNC'); out.scripts = count('M00_Base_Defense');
  return out;
}
if (process.argv[1] && /defence-check\.mjs$/.test(process.argv[1])) {
  // 28 Dec: a map without the War Factory's building record has small bases (small-base.mjs): no main defence there, two guns each
  const m = readMix(process.argv[2]), ldd = Buffer.from(m.entries.find((e) => /\.ldd$/i.test(e.name)).data), small = smallBase(ldd), d = defences(ldd), bad = [];
  for (const [side, main] of [['GDI', 'Advanced Guard Tower'], ['Nod', 'Obelisk']]) {
    if (d[side].main !== (small ? 0 : 1)) bad.push(`${side} has ${d[side].main} working ${main}, not ${small ? 0 : 1}`);
    if (d[side].guns !== 2) bad.push(`${side} has ${d[side].guns} gun turrets, not 2`);
  }
  console.log(JSON.stringify(d)); for (const b of bad) console.log('FAIL ' + b);
  process.exit(bad.length ? 1 : 0);
}
