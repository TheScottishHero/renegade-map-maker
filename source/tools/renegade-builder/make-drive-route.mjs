// make-drive-route.mjs (25 Nov 2026): turn a tunnel path from a design into a step script for game-drive.ps1 (walk the tunnel without getting stuck, with pictures).
// The player must start standing at the tunnel mouth FACING ALONG the first segment (a viewpoint map spawns you near it: use `turn` first to face it).
// Per segment: `walkto <seconds>` (stops early and logs STUCK if the view stops changing), a picture, then a `turn` of the path's corner angle (+ = right).
// Usage: node make-drive-route.mjs <design name> <tunnel name, e.g. INF or VEH> [speed m/s, default 5.5] [mirrored: yes|no] > route.txt
import { loadDesign } from './check-models.mjs';
const [name, tn, sp, mir] = process.argv.slice(2); if (!name || !tn) { console.error('usage: node make-drive-route.mjs <design> <tunnel> [speed] [mirrored yes|no]'); process.exit(1); }
const d = loadDesign(name), tu = (d.terrain.tunnels || []).find((t) => (t.name || '') === tn); if (!tu) { console.error('no tunnel named ' + tn + '; have: ' + (d.terrain.tunnels || []).map((t) => t.name).join(', ')); process.exit(1); }
const speed = +(sp || 5.5), P = tu.path.map(([x, y]) => (mir === 'yes' ? [-x, y] : [x, y]));
const out = [`# route along tunnel ${tn}${mir === 'yes' ? ' (mirrored)' : ''} of ${name}: ${P.length - 1} segments, speed ${speed} m/s (calibrate with walkto along a straight tunnel)`, 'say start of tunnel route', 'shot route-start'];
let heading = null;
for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (heading !== null) { let dh = (h - heading) * 180 / Math.PI; while (dh > 180) dh -= 360; while (dh < -180) dh += 360; out.push(`turn ${(-dh).toFixed(0)}   # corner: ${dh > 0 ? 'left' : 'right'} ${Math.abs(dh).toFixed(0)} degrees`, 'wait 1'); }
  out.push(`say segment ${k + 1}: ${len.toFixed(0)} m from (${a}) to (${b})`, `walkto ${(len / speed + 2).toFixed(1)}`, `shot seg${k + 1}-end`); heading = h; }
out.push('say route finished', 'shot route-end');
console.log(out.join('\n'));
