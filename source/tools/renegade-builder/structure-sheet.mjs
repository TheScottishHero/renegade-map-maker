// structure-sheet.mjs (27 Dec 2026): a picture of every ready-made structure, and one page to look through them by place and surroundings.
//   node structure-sheet.mjs [out folder] [part/of]     pictures (several can run side by side: 1/6 ... 6/6)
//   node structure-sheet.mjs [out folder] page          the page, from the pictures that are there
// The pictures show the game's own textures, so they stay on this computer and are not part of the package.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
import { ALL, LIB, layout } from '../map-studio/structures.mjs';
import { basePiece } from './base-pieces.mjs'; import { meshes, renderSheet } from './house-view.mjs'; import { scene } from './preset-view.mjs'; import { isReal, realSize } from './real-pieces.mjs'; import { sizeOf } from '../map-studio/fit-out.mjs';

const out = process.argv[2] ?? fileURLToPath(new URL('../../../output/structures/', import.meta.url)), job = process.argv[3] ?? '1/1', names = Object.keys(ALL), file = (n) => path.join(out, n.replace(/\W+/g, '-').toLowerCase());
const GROUND = { snow: 'l02_snow.tga', desert: 'l10_sandsmth.tga', grass: 'cc_grass1.tga', city: 'l02_road01.tga', town: 'l05_cbble01.tga', village: 'cc_grass1.tga' };
const turned = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
export function draw(name, to) {
  const L = layout(name), all = []; let top = 1.5, texture = null;
  for (const q of L.items) {
    const a = q.deg * Math.PI / 180; let list;
    if (isReal(q.model)) { const b = basePiece(q.model, q.model), { lo, hi } = realSize(q.model); list = meshes(Buffer.from(b.data ?? b)); top = Math.max(top, hi[2]); const v = list.flatMap((m) => m.v), low = Math.min(...v.map((p) => p[2])); list = list.map((m) => ({ ...m, v: m.v.map((p) => [p[0], p[1], p[2] - low + lo[2]]) })); }
    else { const s = scene({ props: [{ model: q.model, offset: [0, 0], deg: 0, up: 0 }] }); texture ??= s.texture; list = s.out; const z = sizeOf(q.model); top = Math.max(top, z.hi[2] - z.lo[2]); }
    list = list.map((m) => ({ ...m, v: m.v.map((p) => turned(p, a)) })); const v = list.flatMap((m) => m.v), mid = [0, 1].map((k) => (Math.min(...v.map((p) => p[k])) + Math.max(...v.map((p) => p[k]))) / 2);
    for (const m of list) all.push({ ...m, v: m.v.map((p) => [p[0] - mid[0] + q.x, p[1] - mid[1] + q.y, p[2]]) });
  }
  const y = L.deep / 2;   // the ground in small tiles: one that reaches behind the eye is not drawn
  for (let gx = -36; gx < 36; gx += 4) for (let gy = -20; gy < 60; gy += 4) all.push({ name: 'G', v: [[gx, gy, 0], [gx + 4, gy, 0], [gx + 4, gy + 4, 0], [gx, gy + 4, 0]], t: [[0, 1, 2], [0, 2, 3]], names: [], layers: [{ texture: GROUND[ALL[name].looks[0]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] }], light: [1, 2, 3, 4].map(() => [0.7, 0.68, 0.64]), ground: true });
  const far = Math.max(L.wide * 0.8, L.deep * 0.9, Math.min(top, 12) * 1.15, 4) + 2.2;
  renderSheet([{ meshes: all, eye: [-far * 0.45, -far * 0.95, Math.min(top, 9) * 0.5 + far * 0.3], look: [0, y, Math.min(top, 11) * 0.36] }], texture ?? (() => null), to, 640, 400, [0], 1, 0);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(out, { recursive: true });
  if (job !== 'page') { const [k, of] = job.split('/').map(Number); names.forEach((n, i) => { if (i % of === k - 1) draw(n, file(n) + '.png'); }); }
  else {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), LOOK = { snow: 'Snow', desert: 'Desert', grass: 'Green valley', city: 'City', town: 'Old town', village: 'Village' };
    const PLACE = { road: 'Roadside', ramp: 'Ramp', bridge: 'Bridge', mouth: 'Tunnel mouth', field: 'Tiberium field', end: 'Map end', tunnel: 'In a tunnel', cavern: 'In a cave', base: 'Base yard' };
    const pic = (n) => { const f = file(n); if (fs.existsSync(f + '.png')) spawnSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '62', f + '.png', '--out', f + '.jpg']); return fs.existsSync(f + '.jpg') ? 'data:image/jpeg;base64,' + fs.readFileSync(f + '.jpg').toString('base64') : ''; };
    const cards = names.map((n) => { const S = ALL[n], L = layout(n); return `<article data-at="${S.at.join(' ')}" data-look="${S.looks.join(' ')}"><img alt="${esc(n)}" src="${pic(n)}"><h2>${esc(n)}</h2><p>${esc(S.says)}</p><dl><dt>Found</dt><dd>${esc(S.found)}</dd><dt>Place</dt><dd>${S.at.map((a) => PLACE[a]).join(', ')}</dd><dt>Ground</dt><dd>${S.looks.length === 6 ? 'any' : S.looks.map((l) => LOOK[l]).join(', ')}</dd><dt>Size</dt><dd>${Math.ceil(L.wide)} x ${Math.ceil(L.deep)} m</dd>${S.next_to?.length ? `<dt>Beside</dt><dd>${esc(S.next_to.join(', '))}</dd>` : ''}</dl></article>`; }).join('\n');
    const picker = (id, label, o) => `<label>${label} <select id="${id}"><option value="">all</option>${Object.entries(o).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>`;
    fs.writeFileSync(path.join(out, 'structures.html'), `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Renegade structures</title><style>
:root{--bg:#f4f2ec;--ink:#23261f;--dim:#6a6d60;--card:#fffefa;--line:#dcd8cb}@media(prefers-color-scheme:dark){:root{--bg:#191b17;--ink:#e9e7dd;--dim:#a2a595;--card:#23261f;--line:#383c32}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif}header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 16px;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;z-index:1}h1{font-size:20px;margin:0}select{font:inherit;padding:6px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:4px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:16px;padding:16px}article{background:var(--card);border:1px solid var(--line);border-radius:6px;overflow:hidden}article[hidden]{display:none}img{width:100%;aspect-ratio:8/5;object-fit:cover;display:block}h2{font-size:17px;margin:12px 14px 2px}h2::first-letter{text-transform:uppercase}p{margin:0 14px 8px}dl{margin:0 14px 14px;display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:14px}dt{color:var(--dim)}dd{margin:0}</style>
<header><h1>Renegade structures</h1>${picker('at', 'Place', PLACE)}${picker('look', 'Ground', LOOK)}<span id="n"></span></header><main>${cards}</main>
<script>const s=['at','look'].map(i=>document.getElementById(i)),go=()=>{let n=0;for(const a of document.querySelectorAll('article')){a.hidden=!s.every(q=>!q.value||a.dataset[q.id].split(' ').includes(q.value));if(!a.hidden)n++}document.getElementById('n').textContent=n+' shown'};s.forEach(q=>q.onchange=go);go()</script></html>`);
    console.log('page with ' + names.length + ' structures: ' + path.join(out, 'structures.html'));
  }
}
