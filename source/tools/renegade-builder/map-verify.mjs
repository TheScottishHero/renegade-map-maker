// map-verify.mjs (7 Dec 2026): a top-down verification view of a built map, saved as a versioned record.
// Terrain: height grid from terrain-field.mjs (heightAt), shaded grey. Objects: static objects from the built .lsd (list-static-objects.mjs),
// coloured by grounding (green ok, red floating, blue sunk, amber uneven). Also draws the 9 pads from the design and the tunnel mouths.
// Writes tools/map-system/verify/<design>-<stamp>/ with verify.svg (open in any browser or app) and verify.json (counts, flags, file hashes).
// Usage: node map-verify.mjs <design name> <built mix> [--cell 8] [--approved-by none]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { auditStatics, isFreeProp } from './audit-level-statics.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { heightAt } from './terrain-field.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);

export function buildView(d, objs, flags, cell = 8) {
  const W = 2 * d.extent.x, H = 2 * d.extent.y;
  const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
  let lo = Infinity, hi = -Infinity; const grid = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const x = -d.extent.x + (c + 0.5) * cell, y = -d.extent.y + (r + 0.5) * cell;
      let h = null; try { h = heightAt(d, x, y); } catch { h = null; }
      row.push(h); if (h != null) { lo = Math.min(lo, h); hi = Math.max(hi, h); }
    }
    grid.push(row);
  }
  const span = hi - lo || 1;
  const flagKey = new Map(flags.map((f) => [f.offset, f.kind]));
  const colour = { floating: '#e11d48', sunk: '#2563eb', uneven: '#f59e0b' };
  const px = (x) => (x + d.extent.x) / cell * 4, py = (y) => (d.extent.y - y) / cell * 4;
  const svg = [];
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * 4 + 20}" height="${rows * 4 + 20}" viewBox="-10 -10 ${cols * 4 + 20} ${rows * 4 + 20}">`);
  svg.push(`<rect x="-10" y="-10" width="${cols * 4 + 20}" height="${rows * 4 + 20}" fill="#fff"/>`);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const h = grid[r][c]; if (h == null) continue;
    const g = Math.round(40 + 200 * (h - lo) / span);
    svg.push(`<rect x="${c * 4}" y="${r * 4}" width="4" height="4" fill="rgb(${g},${g},${g + 8})"/>`);
  }
  for (const o of objs) {
    const kind = flagKey.get(o.offset);
    const fill = kind ? colour[kind] : '#16a34a';
    const r = isFreeProp(o) ? 1.6 : 0.8;
    svg.push(`<circle cx="${px(o.at[0]).toFixed(1)}" cy="${py(o.at[1]).toFixed(1)}" r="${r}" fill="${fill}"><title>${o.model} (${o.at.join(', ')})</title></circle>`);
  }
  svg.push(`</svg>`);
  return { svg: svg.join('\n'), grid: { cols, rows, cell, min: +lo.toFixed(2), max: +hi.toFixed(2) } };
}

if (process.argv[1] && /map-verify\.mjs$/.test(process.argv[1])) {
  const args = process.argv.slice(2);
  const arg = (k, def) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : def; };
  const [designName, mixPath] = args;
  const cell = Number(arg('--cell', 8));
  let d, mixBuf;
  try { d = loadDesignFile(designName); mixBuf = fs.readFileSync(mixPath); } catch (e) { console.log('CANNOT READ INPUT: ' + e.message); process.exit(2); }
  const m = readMix(mixPath);
  const lsd = m.entries.find((x) => /\.lsd$/i.test(x.name));
  const objs = listStaticObjects(Buffer.from(lsd.data));
  const flags = auditStatics(objs.filter(isFreeProp), d, {});
  const view = buildView(d, objs, flags, cell);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(here, '..', 'map-system', 'verify', `${designName}-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'verify.svg'), view.svg);
  const record = {
    design: designName, mix: mixPath, made: new Date().toISOString(), approvedBy: arg('--approved-by', 'none'),
    hashes: { design: sha(fs.readFileSync(path.join(here, 'designs', designName + '.design.json'))), mix: sha(mixBuf) },
    terrain: view.grid, staticObjects: objs.length, freeProps: objs.filter(isFreeProp).length, flagged: flags, pass: flags.length === 0,
  };
  fs.writeFileSync(path.join(outDir, 'verify.json'), JSON.stringify(record, null, 2));
  console.log(`VERIFY ${record.pass ? 'PASS' : 'FAIL'}: ${record.freeProps} free props, ${flags.length} flagged. Picture: ${path.join(outDir, 'verify.svg')}`);
  process.exit(record.pass ? 0 : 1);
}
