// map-breakdown.mjs (8 Dec 2026, the owner: "break down these maps using the ai and tools and rebuild them as our own so we can
// copy the style and learn to place things better"). Reads one map (.mix) and writes how its pieces are placed: for every
// kind of piece the usual size, spacing to its neighbours, distance to the open ground edge and height, plus the buildings'
// footprints and the gaps between them, and street-level pictures. We copy the measurements, not the other maker's models.
//   node map-breakdown.mjs <map.mix> <name>      -> styles/<name>/layout.json, LAYOUT.md, view-*.png
//   node map-breakdown.mjs stock                 -> the same for every game map in ../map-system/stock
//   node map-breakdown.mjs lessons               -> the short placing rules from every map read so far (for the local AI)
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { listMeshes } from './w3d-move.mjs';
import { meshes, renderSheet } from './house-view.mjs';
import { findTexture } from './texture-find.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const round = (n) => +n.toFixed(1);
const median = (a) => (a.length ? round([...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]) : null);
export const kindOf = (name) => name.toUpperCase().replace(/[0-9_+.]+$/, '');
// pieces that are the game's own working parts (bases, collision, visibility) teach nothing about placing
export const skipped = (kind) => /\^|VIS|COLL|^FLASH$|GLOW|^MAIN$|^WALL$/.test(kind);

// meshes [{ name, centre, size, min, max }] -> { kinds: {...}, buildings: {...} }
export function measure(list) {
  const kinds = {};
  for (const m of list) { const k = kindOf(m.name); if (!skipped(k)) (kinds[k] ??= []).push(m); }
  const out = {};
  for (const [k, l] of Object.entries(kinds)) {
    const near = l.length < 2 ? [] : l.map((a) => Math.min(...l.filter((b) => b !== a).map((b) => Math.hypot(a.centre[0] - b.centre[0], a.centre[1] - b.centre[1]))));
    out[k] = { count: l.length, wide: median(l.map((m) => Math.max(m.size[0], m.size[1]))), deep: median(l.map((m) => Math.min(m.size[0], m.size[1]))), high: median(l.map((m) => m.size[2])), apart: median(near) };
  }
  const b = Object.entries(kinds).filter(([k]) => /BLDG|BUILD|HOUSE/.test(k)).flatMap(([, l]) => l);
  // the gap from each building to its nearest neighbour, wall to wall
  const gap = (p, q) => Math.hypot(...[0, 1].map((a) => Math.max(0, Math.max(p.min[a], q.min[a]) - Math.min(p.max[a], q.max[a]))));
  const gaps = b.map((p) => Math.min(...b.filter((q) => q !== p).map((q) => gap(p, q)))).filter(Number.isFinite);
  const buildings = b.length ? { count: b.length, wide: median(b.map((m) => Math.max(m.size[0], m.size[1]))), deep: median(b.map((m) => Math.min(m.size[0], m.size[1]))), high: [round(Math.min(...b.map((m) => m.size[2]))), median(b.map((m) => m.size[2])), round(Math.max(...b.map((m) => m.size[2])))], gap: median(gaps) } : null;
  return { kinds: out, buildings };
}

// the short sentences the local AI is given
export function lessons(name, found) {
  const out = [], b = found.buildings, k = found.kinds;
  if (b) out.push(`${name}: ${b.count} buildings, usually ${b.wide} by ${b.deep} m and ${b.high[1]} m high (from ${b.high[0]} to ${b.high[2]} m, so the skyline is uneven), about ${b.gap} m between neighbours.`);
  for (const [kind, v] of Object.entries(k).sort((a, c) => c[1].count - a[1].count)) {
    if (v.count < 4 || /BLDG|BUILD|HOUSE/.test(kind)) continue;
    out.push(`${name}: ${kind.toLowerCase()} used ${v.count} times, ${v.wide} m wide, ${v.high} m high, about ${v.apart} m from the next one.`);
  }
  return out;
}

function pictures(entries, main, out) {
  const own = new Map(entries.map((e) => [e.name.toLowerCase(), e.data]));
  const texture = (n) => {
    const stem = n.replace(/\.(tga|dds)$/i, '').toLowerCase();
    const mine = own.get(stem + '.dds') ?? own.get(stem + '.tga');
    if (mine) return Buffer.from(mine);
    const f = findTexture(stem, 'M01__Data')?.file;
    return f ? fs.readFileSync(f) : null;
  };
  const drawn = meshes(main.data).filter((m) => !/VIS|COLL/i.test(m.name));
  const all = listMeshes(main.data).filter((m) => /^BLDG/i.test(m.name));
  const box = (a) => [Math.min(...all.map((m) => m.min[a])), Math.max(...all.map((m) => m.max[a]))];
  const [x0, x1] = box(0), [y0, y1] = box(1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const shots = { above: [[cx - 230, cy - 260, 190], [cx, cy, 0]], 'street-north': [[0, cy - 130, 14], [0, cy, 8]], 'street-east': [[cx - 150, -62, 12], [cx, -62, 8]], 'canal': [[-130, -50, 22], [0, 10, 0]] };
  for (const [name, [eye, look]] of Object.entries(shots)) renderSheet([{ meshes: drawn, eye, look }], texture, `${out}/view-${name}.png`, 1100, 700, [0], 1, 0);
}

// a .mix, or a folder holding a map's unpacked files
const read = (from) => (fs.statSync(from).isDirectory() ? fs.readdirSync(from).filter((n) => /.(w3d|dds|tga)$/i.test(n)).map((n) => ({ name: n, data: fs.readFileSync(from + '/' + n) })) : readMix(from).entries);

export function breakdown(mixFile, name, draw = true) {
  const entries = read(mixFile);
  const main = entries.filter((e) => /\.w3d$/i.test(e.name) && !/^(v_|m[gn])/i.test(e.name)).sort((a, b) => b.data.length - a.data.length)[0];
  if (!main) throw new Error('no ground model in ' + mixFile);
  const found = measure(listMeshes(main.data));
  const out = here('styles/' + name);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(out + '/layout.json', JSON.stringify({ map: name, ground: main.name, ...found }, null, 1) + '\n');
  fs.writeFileSync(out + '/LAYOUT.md', `# ${name}: how its pieces are placed\n\n` + lessons(name, found).map((l) => '- ' + l).join('\n') + '\n');
  if (draw) pictures(entries, main, out);
  return { out, ...found };
}

export function allLessons() {
  const root = here('styles/');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((n) => fs.existsSync(root + n + '/layout.json')).flatMap((n) => lessons(n, JSON.parse(fs.readFileSync(root + n + '/layout.json', 'utf8'))));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [a, b] = process.argv.slice(2);
  if (a === 'stock') {
    const root = here('../map-system/stock/');
    for (const n of fs.readdirSync(root)) {
      try { const r = breakdown(root + n, n.replace(/^C&C_/i, '').toLowerCase(), false); console.log(n, r.buildings ? r.buildings.count + ' buildings' : '', Object.keys(r.kinds).length + ' kinds'); } catch (e) { console.log(n, 'not read:', e.message); }
    }
  } else if (a === 'lessons') console.log(allLessons().join('\n'));
  else if (a && b) { const r = breakdown(a, b); console.log(r.out + '\n' + lessons(b, r).join('\n')); }
  else console.log('usage: node map-breakdown.mjs <map.mix> <name> | lessons');
}
