// Check any generated terrain surface inside the volume above the exported tunnel floor.
// Usage: node check-tunnel-floor-volume.mjs <design-name> <map.mix> [--strict]
import { existsSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadGround } from './ground-height.mjs';
import { readMix } from './mix-lib.mjs';
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';

const EPS = 1e-8;
const TOLERANCE = 0.025;
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

function clip(points, distance) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const da = distance(a), db = distance(b);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return result;
}

function area(points) {
  if (points.length < 3) return 0;
  let doubled = 0;
  for (let i = 1; i + 1 < points.length; i++) doubled += cross(points[0], points[i], points[i + 1]);
  return Math.abs(doubled) / 2;
}

export function projectedOverlapArea(subject, boundary) {
  const winding = Math.sign(cross(...boundary));
  if (!winding) return 0;
  for (let i = 0; i < 3; i++) {
    subject = clip(subject, p => winding * cross(boundary[i], boundary[(i + 1) % 3], p));
  }
  return area(subject);
}

export function floorOverlap(terrain, floor, clearance) {
  const [a, b, c] = floor;
  const winding = cross(a, b, c);
  if (Math.abs(winding) <= EPS) throw new Error('Degenerate projected tunnel floor triangle');
  const dz = p => {
    const wa = cross(b, c, p) / winding, wb = cross(c, a, p) / winding;
    return p[2] - (wa * a[2] + wb * b[2] + (1 - wa - wb) * c[2]);
  };
  let polygon = terrain;
  for (let i = 0; i < 3; i++) {
    const start = floor[i], end = floor[(i + 1) % 3];
    polygon = clip(polygon, p => Math.sign(winding) * cross(start, end, p));
  }
  if (area(polygon) <= EPS) return null;
  polygon = clip(polygon, p => dz(p) - TOLERANCE);
  polygon = clip(polygon, p => clearance - TOLERANCE - dz(p));
  const overlap = area(polygon);
  if (overlap <= EPS || !polygon.some(p => dz(p) > TOLERANCE + EPS)) return null;
  const point = polygon.reduce((high, current) => dz(current) > dz(high) ? current : high);
  return { area: overlap, aboveFloor: dz(point), point };
}

function measure(design, filename) {
  const entry = readMix(filename).entries.find(e => /^c&c_.*\.w3d$/i.test(e.name));
  if (!entry) throw new Error('Generated terrain entry missing');
  const floors = new Map(), terrain = [];
  loadGround(Buffer.from(entry.data), {
    meshFilter: name => /^PW_T(?:\d+_|UN\d+_FLR$)/i.test(name),
    onTriangle(name, points) {
      const match = /^PW_TUN(\d+)_FLR$/i.exec(name);
      if (match) {
        const key = Number(match[1]);
        if (!floors.has(key)) floors.set(key, []);
        floors.get(key).push(points);
      } else {
        const min = [0, 1].map(i => Math.min(...points.map(p => p[i])));
        const max = [0, 1].map(i => Math.max(...points.map(p => p[i])));
        terrain.push({ name, points, min, max });
      }
    },
  });
  if (!terrain.length || !floors.size) throw new Error('Terrain tiles or generated tunnel floors missing');
  const tunnels = tunnelList(loadDesign(design));
  if (floors.size !== tunnels.length) throw new Error('Package tunnel floor count differs from the named design');
  const results = tunnels.map(tunnel => {
    const triangles = floors.get(tunnel.i);
    if (!triangles?.length) throw new Error('Missing floor for tunnel ' + tunnel.name);
    let pairs = 0, overlappingPairs = 0, overlapArea = 0, worst = null;
    for (const floor of triangles) {
      const min = [0, 1].map(i => Math.min(...floor.map(p => p[i])));
      const max = [0, 1].map(i => Math.max(...floor.map(p => p[i])));
      for (const cell of terrain) {
        if (cell.min[0] > max[0] || cell.max[0] < min[0] || cell.min[1] > max[1] || cell.max[1] < min[1]) continue;
        pairs++;
        const hit = floorOverlap(cell.points, floor, tunnel.H);
        if (!hit) continue;
        overlappingPairs++;
        overlapArea += hit.area;
        if (!worst || hit.aboveFloor > worst.aboveFloor) worst = { mesh: cell.name, ...hit };
      }
    }
    return { tunnel: tunnel.name, floorTriangles: triangles.length, checkedPairs: pairs, overlappingPairs, overlapArea, worst };
  });
  return { design, filename, tolerance: TOLERANCE, terrainTriangles: terrain.length, results };
}

if (process.argv[1] && existsSync(process.argv[1]) && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  const [design, filename, mode] = process.argv.slice(2);
  if (!design || !filename || (mode && mode !== '--strict')) throw new Error('Expected <design-name> <map.mix> [--strict]');
  const report = measure(design, filename);
  console.log(JSON.stringify(report, null, 2));
  if (mode === '--strict' && report.results.some(result => result.overlappingPairs)) process.exitCode = 2;
}
