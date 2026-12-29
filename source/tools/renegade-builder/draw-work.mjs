// draw-work.mjs (28 Dec 2026, the owner: "fps drop on this map around tunnels and water"): what a finished map asks of the graphics card, every placed object
// counted as often as it stands there. A layer is one triangle painted once: ground with three pictures is three layers.
//   node draw-work.mjs <map.mix> [more.mix ...]        exit 0 within the limits, 1 over
// The limits are what our own maps can do after lighter-ground.mjs, not a promise about frames in a second: only playing shows those.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { KIT_ROOT } from './kit-root.mjs'; import { readMix } from './mix-lib.mjs'; import { readStatics } from './lsd-statics-survey.mjs';
export const LIMIT = { layers: 480000, meshes: 4600, water: 6500 };
// the count in words, for the result of every build (29 Dec, the owner: "can we do this as part of the build of the map")
export function loadOf(w) {
  const percent = Math.round(Math.max(...Object.entries(LIMIT).map(([k, v]) => (w[k] ?? 0) / v)) * 100);
  return { percent, says: percent > 100 ? 'too full' : percent > 85 ? 'nearly full' : percent > 60 ? 'well filled' : 'light', placed: w.objects, pieces: w.meshes, triangles: w.triangles, layers: w.layers, water: w.water };
}
export const countIn = (text) => { const m = /DRAW WORK .*?(\{.*\})/.exec(text ?? ''); try { return m ? loadOf(JSON.parse(m[1])) : null; } catch { return null; } };
const IN = new Set([0x23, 0x24, 0x25, 0x26, 0x30, 0x31, 0x38, 0x48]), DIRS = ['always', 'Always2', 'always3'].map((d) => KIT_ROOT + '/tools/game-data/Archive/' + d + '/');
export function meshesOf(b) {   // [{ name, tris, passes, water }] of one model file
  const out = [], walk = (s, e, f) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), l = b.readUInt32LE(p + 4) & 0x7fffffff; if (p + 8 + l > e) break; f(t, p + 8, p + 8 + l); p += 8 + l; } };
  walk(0, b.length, (t, s, e) => { if (t !== 0) return; const m = { name: '', tris: 0, passes: 0, water: false, attr: 0 }; let light = 0;
    const inner = (u, a, z) => { if (u >= 0x23 && u <= 0x26) { if (light && light !== u) return; light = u; } if (u === 0x1f) { m.attr = b.readUInt32LE(a + 4); m.name = b.toString('latin1', a + 8, a + 24).split('\0')[0]; } if (u === 0x20) m.tris = (z - a) / 32; if (u === 0x38) m.passes++; if (u === 0x32 && /water|foam/i.test(b.toString('latin1', a, z))) m.water = true; if (IN.has(u)) walk(a, z, inner); };
    walk(s, e, inner); if (!(m.attr & 0x1000)) out.push({ ...m, passes: Math.max(1, m.passes) }); });
  return out;
}
export function drawWork(file) {
  const e = readMix(file).entries, own = new Map(e.filter((x) => /\.w3d$/i.test(x.name)).map((x) => [x.name.toLowerCase().replace(/\.w3d$/, ''), x.data])), kept = new Map(), out = { objects: 0, meshes: 0, triangles: 0, layers: 0, water: 0, unknown: 0 };
  const look = (model) => { if (!kept.has(model)) { let b = own.get(model); if (!b) for (const d of DIRS) if (fs.existsSync(d + model + '.w3d')) { b = fs.readFileSync(d + model + '.w3d'); break; } const list = b ? meshesOf(b) : null; kept.set(model, list && { list, by: new Map(list.map((m) => [m.name.toLowerCase(), m])) }); } return kept.get(model); };
  for (const s of readStatics(e.find((x) => /\.lsd$/i.test(x.name)).data)) {
    const [model, mesh] = s.name.toLowerCase().split('.'), M = look(model); out.objects++; const list = !M ? null : mesh ? [M.by.get(mesh)].filter(Boolean) : M.list; if (!list?.length) { out.unknown++; continue; }
    for (const m of list) { out.meshes++; out.triangles += m.tris; out.layers += m.tris * m.passes; if (m.water) out.water += m.tris * m.passes; }
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  let bad = 0; for (const f of process.argv.slice(2)) { const w = drawWork(f), over = Object.entries(LIMIT).filter(([k, v]) => w[k] > v).map(([k, v]) => k + ' ' + w[k] + ' of at most ' + v); if (over.length) bad++; console.log('DRAW WORK ' + (over.length ? 'FAIL too heavy: ' + over.join(', ') : 'PASS') + ' ' + path.basename(f) + ' ' + JSON.stringify(w)); }
  process.exitCode = bad ? 1 : 0;
}
