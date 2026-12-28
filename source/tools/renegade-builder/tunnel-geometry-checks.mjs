import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tunnelList } from './tunnel-free.mjs';

const builder = fileURLToPath(new URL('./', import.meta.url));
const chk = (name, pass, value, line) => ({
  name, pass: !!pass, value: value ?? null, line: String(line || '').slice(0, 300)
});

function node(script, ...args) {
  try {
    return execFileSync(process.execPath, [builder + script, ...args.map(String)], {
      cwd: builder, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024, windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    return String(error.stdout || '') + String(error.stderr || '') || error.message;
  }
}

export function auditTunnelGeometry(d, D, mix) {
  const tunnels = tunnelList(d);
  
  const checks = [];
  const { x, y } = d.extent;
  function zero(name, output, pattern) {
    const count = +(output.match(pattern)?.[1] ?? -1);
    checks.push(chk(name, count === 0, count, output.split('\n')[0]));
  }
  zero('no surface holes on 1 m grid', node('find-gaps.mjs', mix, -x, x, -y, y, '1'), /columns with NO surface: (\d+)/);
  zero('no lid steps over 0.25 m', node('find-flush.mjs', D, '0.25'), /(\d+) with a step over/);
  const lidEdges = node('check-lid-edges.mjs', D, mix, '0.10');
  zero('no exported lid-edge steps over 0.10 m', lidEdges, /(\d+) off by more than/);
  zero('no unsupported lid edges', lidEdges, /lid-edge unsupported samples: (\d+)/);
  zero('no barrier or frame proximity gaps of 0.01 m or more', node('find-cracks.mjs', mix, '^PW_TUN.*_(RAIL|FRM)$', '0.01'), /CRACKS (\d+)/);
  const raw = node('find-cracks.mjs', mix, '^PW_TUN', '0.01');
  const exported = node('check-tunnel-export.mjs', D, mix);
  let geometry;
  try { geometry = JSON.parse(exported); } catch {}
  const match = geometry?.faces > 0 && geometry.missing === 0 && geometry.unexpected === 0;
  checks.push(chk('all exported tunnel faces present and unchanged', match, geometry?.faces,
    geometry ? `${geometry.meshes} meshes, ${geometry.missing} missing, ${geometry.unexpected} unexpected. ${JSON.stringify(geometry.examples)}` : exported));
  checks.push(chk('portal barriers have no open or nonmanifold edges above grade',
    geometry?.invalidBarrierEdges === 0 && (!tunnels.some(tunnel => tunnel.portal_barrier) || geometry.barrierEdges > 0),
    geometry?.invalidBarrierEdges, `${geometry?.barrierEdges ?? 0} edges checked`));
  
  const leaks = node('find-tunnel-leaks.mjs', D, mix, 'front', '--strict');
  const shell = [...leaks.matchAll(/leaks: sides (\d+), floor (\d+), roof (\d+)/g)];
  const decks = [...leaks.matchAll(/(\d+) gaps, (\d+) missing and (\d+) unexpected faces/g)];
  const sum = matches => matches.reduce((count, m) => count + Number(m[1]) + Number(m[2]) + Number(m[3]), 0);
  const examples = pattern => leaks.split('\n').find(line => pattern.test(line));
  checks.push(chk('no wall, floor or roof leaks', shell.length === tunnels.length && !sum(shell), sum(shell),
    examples(/^\s+(side|down|up):/)));
  checks.push(chk('no covered ramp gaps or missing faces', decks.length === tunnels.length && !sum(decks), sum(decks),
    examples(/^\s+deck:/)));
  
  function noOverlap(name, output, key) {
    let result = [];
    try { result = JSON.parse(output).results; } catch {}
    const count = result.reduce((n, row) => n + row[key], 0);
    const failures = result.filter(row => row[key] > 0).map(row => `${row.mesh ?? row.tunnel ?? row.name}: ${row[key]}`);
    checks.push(chk(name, result.length > 0 && count === 0, result.length ? count : null,
      result.length ? failures.join(', ') : output));
  }
  noOverlap('no terrain intrusion at tunnel floors', node('check-tunnel-floor-volume.mjs', D, mix, '--strict'), 'overlappingPairs');
  noOverlap('no overlapping tunnel surface triangles', node('check-tunnel-surface-overlap.mjs', mix, '--strict'), 'pairs');
  
  const walk = node('find-walk-blocks.mjs', D, mix);
  const walkable = (walk.match(/walkable along the whole path/g) ?? []).length;
  checks.push(chk('all ramps walkable', walkable === tunnels.length && !/BLOCKED/.test(walk), `${walkable}/${tunnels.length}`,
    walk.split('\n').find(line => /BLOCKED/.test(line))));
  const plugs = node('find-tunnel-plugs.mjs', D, mix);
  const clear = (plugs.match(/clear \(no terrain inside the covered tube\)/g) ?? []).length;
  checks.push(chk('no terrain plugs in covered tunnels', clear === tunnels.length && !/PLUGGED/.test(plugs),
    `${clear}/${tunnels.length}`, plugs.split('\n')[0]));
  return { checks, proximity: raw.split('\n')[0] };
}
