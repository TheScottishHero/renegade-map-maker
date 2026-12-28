import { existsSync, readFileSync } from 'node:fs';
import { D, J, chk, design, done } from './_lib.mjs';
import { tunnelList } from '../tunnel-free.mjs';
import { auditTunnelGeometry } from '../tunnel-geometry-checks.mjs';

const d = design();
if (!tunnelList(d).length) {
  done({ checks: [chk('no tunnels declared', true, 0)] });
  process.exit(0);
}
const meta = J + 'build.json';
const mix = existsSync(meta) ? JSON.parse(readFileSync(meta, 'utf8')).mix : null;
if (!mix || !existsSync(mix)) {
  done({ checks: [chk('build required for tunnel geometry checks', false)] });
  process.exit(2);
}

const result = auditTunnelGeometry(d, D, mix);
done(result);
if (result.checks.some(check => !check.pass)) process.exitCode = 2;
