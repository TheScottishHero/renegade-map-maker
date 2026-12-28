// Usage: node check-ramp-intrusion.mjs <design name> <map.mix>
import { readMix } from './mix-lib.mjs';
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
import { loadGround } from './ground-height.mjs';

const [design, filename] = process.argv.slice(2);
if (!design || !filename) throw new Error('Expected a design name and map package');
const terrain = readMix(filename).entries.find(entry => /^c&c_peniswar\.w3d$/i.test(entry.name));
if (!terrain) throw new Error('Generated terrain entry missing');
const ground = loadGround(terrain.data, { meshFilter: name => /^PW_T\d+_/i.test(name) });
if (!ground.triangles) throw new Error('No generated terrain triangles to check');

const spacing = 0.25;
const tolerance = 0.025;
const results = [];
for (const tunnel of tunnelList(loadDesign(design))) {
  for (const end of ['start', 'finish']) {
    let tested = 0, intrusions = 0, worst = null;
    for (let depth = spacing; depth < tunnel.R; depth += spacing) {
      const s = end === 'start' ? depth : tunnel.L - depth;
      // Straight cross-sections are sampled. Mitres require a dedicated corner check.
      if (tunnel.seg.slice(1).some(segment => Math.abs(segment.s0 - s) < tunnel.W / 2)) continue;
      const { p, u } = tunnel.at(s);
      const floor = tunnel.prof(s) + 0.02;
      const across = Math.ceil((tunnel.W - 0.1) / spacing);
      for (let i = 0; i <= across; i++) {
        const offset = (tunnel.W - 0.1) * (i / across - 0.5);
        const x = p[0] - u[1] * offset, y = p[1] + u[0] * offset;
        const height = ground.height(x, y, 'top');
        tested++;
        if (height === null || height - floor <= tolerance) continue;
        intrusions++;
        if (!worst || height - floor > worst.metres) worst = { x, y, depth, offset, metres: height - floor };
      }
    }
    results.push({ tunnel: tunnel.name, end, tested, intrusions, worst });
  }
}
console.log(JSON.stringify({ design, filename, terrainTriangles: ground.triangles, spacing, tolerance, results }, null, 2));
if (!results.length || results.some(r => !r.tested || r.intrusions)) process.exitCode = 2;
