// Proposed destination: tools/renegade-builder/check-levels.mjs.
// Usage: node check-levels.mjs path/to/design.json
// Review copy: node check-levels.mjs path/to/design.json --preview
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { levelSpec, plateauDistance, routeFrame } from './levels.mjs';

const preview = process.argv.includes('--preview');
let builder = new URL('./', import.meta.url);
if (preview) {
  builder = new URL('../../../../tools/renegade-builder/', import.meta.url);
  const patch = readFileSync(new URL('./multi-level-terrain.patch', import.meta.url), 'utf8');
  const { registerHooks } = await import('node:module');
  registerHooks({ resolve(specifier, context, next) {
    if (specifier === './levels.mjs' && context.parentURL?.startsWith(builder.href)) {
      return next(new URL('./levels.mjs', import.meta.url).href, context);
    }
    return next(specifier, context);
  }, load(url, context, next) {
    const name = ['terrain-field.mjs', 'design-gen.mjs'].find((n) => url === new URL(n, builder).href);
    if (!name) return next(url, context);
    const section = patch.split('diff --git ').find((part) => part.startsWith('a/tools/renegade-builder/' + name));
    let source = readFileSync(fileURLToPath(url), 'utf8').replace(/\r\n/g, '\n');
    for (const hunk of section.split(/^@@ .* @@\n/m).slice(1)) {
      const lines = hunk.split('\n').filter((line) => /^[ +\-]/.test(line));
      const before = lines.filter((line) => line[0] !== '+').map((line) => line.slice(1)).join('\n');
      const after = lines.filter((line) => line[0] !== '-').map((line) => line.slice(1)).join('\n');
      if (!source.includes(before)) throw new Error(`Patch context missing in ${name}`);
      source = source.replace(before, () => after);
    }
    return { format: 'module', shortCircuit: true, source };
  } });
}

const { heightAt, terrainMeshes } = await import(new URL('terrain-field.mjs', builder));
const { generateDesign } = await import(new URL('design-gen.mjs', builder));
const { scatterProps } = await import(new URL('prop-scatter.mjs', builder));
const LIMIT = { tank: 20, infantry: 40 };
const WIDTH = { tank: 12, infantry: 2 };
const EPS = 1e-6;
const xy = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const angle = (rise, run) => Math.atan2(Math.abs(rise), run) * 180 / Math.PI;

// Clip each projected collision face to the route rectangle. Area catches omitted
// collision faces, including terrain deliberately removed over tunnel cuts.
function clip(poly, axis, bound, sign) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = sign * (a[axis] - bound), db = sign * (b[axis] - bound);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const f = da / (da - db);
      out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
    }
  }
  return out;
}

function stripArea(poly, lo, hi, half) {
  for (const [axis, bound, sign] of [[0, lo, 1], [0, hi, -1], [1, -half, 1], [1, half, -1]]) {
    poly = clip(poly, axis, bound, sign);
  }
  return Math.abs(poly.reduce((sum, a, i) => {
    const b = poly[(i + 1) % poly.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0)) / 2;
}

function faceSlope([a, b, c]) {
  const u = b.map((v, i) => v - a[i]), v = c.map((z, i) => z - a[i]);
  return angle(Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2]),
    Math.abs(u[0] * v[1] - u[1] * v[0]));
}

function check(d) {
  if (!d.terrain) return { errors: [], rows: [] };
  const { plateaus, ramps, overlooks, bridges } = levelSpec(d);
  if (!(plateaus.length || ramps.length || overlooks.length || bridges.length)) return { errors: [], rows: [] };
  const errors = [], rows = [], g = d.terrain.cell ?? 4, mirror = d.terrain.mirror;
  const byId = new Map();
  const allowed = ([x, y]) => Math.abs(x) <= d.extent.x - 10 && Math.abs(y) <= d.extent.y - 10 && (!mirror || x <= 0);
  for (const p of plateaus) {
    if (!p.id || p.id === 'ground' || byId.has(p.id) || !Number.isFinite(p.z) ||
        (p.access !== undefined && !Object.hasOwn(LIMIT, p.access))) throw new Error('Invalid plateau id, height or access');
    byId.set(p.id, p);
    const corners = p.rect ?? (xy(p.c) && Number.isFinite(p.r) && p.r > 0
      ? [[p.c[0] - p.r, p.c[1] - p.r], [p.c[0] + p.r, p.c[1] + p.r]] : []);
    if (corners.length !== 2 || !corners.every(xy) ||
        !corners[0].every((v, i) => corners[1][i] > v)) throw new Error(`${p.id}: invalid flat top`);
    const bank = p.bank ?? 3 * g;
    if (!Number.isFinite(bank) || bank <= 0 ||
        !allowed(corners[0].map((v) => v - bank)) || !allowed(corners[1].map((v) => v + bank))) {
      throw new Error(`${p.id}: invalid bank or feature reaches the map rim or mirror seam`);
    }
  }
  const ids = new Set();
  for (const r of [...ramps, ...overlooks, ...bridges]) {
    if (!r.id || ids.has(r.id) || !xy(r.from) || !xy(r.to) ||
        Math.hypot(r.to[0] - r.from[0], r.to[1] - r.from[1]) < g ||
        !Number.isFinite(r.w) || r.w <= 0) throw new Error(`${r.id}: invalid id, span or width`);
    ids.add(r.id);
    const bank = ramps.includes(r) ? r.bank ?? 3 * g : 0;
    if (!Number.isFinite(bank) || (ramps.includes(r) && bank <= 0)) throw new Error(`${r.id}: invalid bank`);
    const f = routeFrame(r.from, r.to);
    for (const s of [-bank, f.length + bank]) for (const v of [-r.w / 2 - bank, r.w / 2 + bank]) {
      if (!allowed(f.at(s, v))) throw new Error(`${r.id}: span reaches map rim or mirror seam`);
    }
  }
  for (const r of ramps) {
    if (!Object.hasOwn(LIMIT, r.access) || !Number.isFinite(r.z0) || !Number.isFinite(r.z1) ||
        !byId.has(r.end) || r.start === r.end || r.z0 === r.z1) throw new Error(`${r.id}: invalid or level ramp connection`);
  }
  const faces = terrainMeshes(d).filter((m) => /^PW_T\d/.test(m.name) && m.solid !== false)
    .flatMap((m) => m.tris.map((tri) => tri.map((i) => m.verts[i])));
  const props = [...(d.models ?? []), ...(d.props ?? []), ...(d.terrain.scatter ? scatterProps(d) : [])];
  const connected = new Set(['ground']);
  let changed = true;
  const good = [];
  for (const r of ramps) {
    const previous = errors.length;
    const cap = LIMIT[r.access], f = routeFrame(r.from, r.to), half = r.w / 2;
    if (r.w < WIDTH[r.access]) errors.push(`${r.id}: clear width ${r.w} m below ${WIDTH[r.access]} m`);
    const designAngle = angle(r.z1 - r.z0, f.length);
    if (designAngle >= cap) errors.push(`${r.id}: design slope ${designAngle.toFixed(2)}° reaches/exceeds ${cap}°`);
    for (const side of mirror ? [1, -1] : [1]) {
      const world = (s, v) => { const [x, y] = f.at(s, v); return [x * side, y]; };
      const positions = Array.from({ length: 5 }, (_, i) => i * f.length / 4);
      const profile = positions.map((s) => heightAt(d, ...world(s, 0)));
      let area = 0, maxFace = 0;
      for (const face of faces) {
        const footprint = face.map(([x, y]) => f.local(x * side, y));
        const a = stripArea(footprint, -g, f.length + g, half);
        if (a <= EPS) continue;
        area += a;
        maxFace = Math.max(maxFace, faceSlope(face));
      }
      if (Math.abs(area - (f.length + 2 * g) * r.w) > 0.01) errors.push(`${r.id} side ${side}: collision coverage mismatch`);
      if (maxFace >= cap) errors.push(`${r.id} side ${side}: collision face ${maxFace.toFixed(2)}° reaches/exceeds ${cap}°`);
      for (const [s, z, p] of [[-g, r.z0, byId.get(r.start)], [f.length + g, r.z1, byId.get(r.end)]]) {
        const n = Math.ceil(r.w / (g / 2));
        for (let i = 0; i <= n; i++) {
          const q = world(s, i * r.w / n - half);
          if (Math.abs(heightAt(d, ...q) - z) > 0.1 || (p && plateauDistance(p, q[0] * side, q[1]) > EPS)) {
            errors.push(`${r.id} side ${side}: landing at (${q.join(', ')}) does not join its declared level`);
            break;
          }
        }
      }
      for (const p of props) {
        if (!xy(p.at)) continue;
        const [s, v] = f.local(p.at[0] * side, p.at[1]);
        if (s >= -g - 7 && s <= f.length + g + 7 && Math.abs(v) < half + 7) {
          errors.push(`${r.id} side ${side}: route keep-out contains ${p.model ?? p.group ?? 'prop'} at (${p.at.join(', ')})`);
        }
      }
      rows.push(`${r.id} side ${side}: ${r.w} m wide, ${f.length.toFixed(2)} m run, heightAt [${profile.map((z, i) => `${positions[i].toFixed(1)} m:${z.toFixed(2)}`).join(', ')}], nominal ${designAngle.toFixed(2)}°, max collision face ${maxFace.toFixed(2)}°`);
    }
    if (errors.length === previous) good.push(r);
  }
  // Check infantry and tank reachability separately. A foot-only approach must not
  // satisfy access to a later tank shelf, even if that shelf's last ramp is wide.
  for (const access of ['tank', 'infantry']) {
    connected.clear();
    connected.add('ground');
    changed = true;
    while (changed) {
      changed = false;
      for (const r of good) {
        if (access === 'tank' && (r.access !== 'tank' ||
          [r.start, r.end].some((id) => byId.get(id)?.access === 'infantry'))) continue;
        if (connected.has(r.start) === connected.has(r.end)) continue;
        connected.add(r.start);
        connected.add(r.end);
        changed = true;
      }
    }
    for (const p of plateaus) if ((p.access ?? 'tank') === access && !connected.has(p.id)) {
      errors.push(`${p.id}: no valid ${access} ramp chain from ground`);
    }
  }
  for (const o of overlooks) {
    if (!Number.isFinite(o.z) || !Number.isFinite(o.h) || o.h <= 0) throw new Error(`${o.id}: invalid lip height`);
    const lip = routeFrame(o.from, o.to);
    for (const s of [0, lip.length / 2, lip.length]) for (const v of [-o.w / 2, o.w / 2]) {
      if (Math.abs(heightAt(d, ...lip.at(s, v)) - o.z) > 0.1) {
        errors.push(`${o.id}: lip not seated at station ${s} m`);
      }
    }
    for (const r of ramps) {
      const f = routeFrame(r.from, r.to);
      const footprint = [lip.at(0, -o.w / 2), lip.at(lip.length, -o.w / 2),
        lip.at(lip.length, o.w / 2), lip.at(0, o.w / 2)].map(([x, y]) => f.local(x, y));
      if (stripArea(footprint, -g, f.length + g, r.w / 2) > EPS) errors.push(`${o.id}: lip overlaps ${r.id}`);
    }
  }
  for (const b of bridges) {
    if (!Number.isFinite(b.z) || !Number.isFinite(b.thickness) || b.thickness <= 0 || b.w < WIDTH.tank) {
      throw new Error(`${b.id}: invalid deck elevation, thickness or width`);
    }
    const f = routeFrame(b.from, b.to), n = Math.ceil(b.w / (g / 2));
    for (const s of [0, f.length]) for (let i = 0; i <= n; i++) {
      if (Math.abs(heightAt(d, ...f.at(s, i * b.w / n - b.w / 2)) - b.z) > 0.1) {
        errors.push(`${b.id}: deck end at station ${s} m is not flush across the width`);
        break;
      }
    }
  }
  for (const [name, v] of Object.entries(d.viewpoints ?? {})) {
    for (const [team, key] of [['gdi', 'gz'], ['nod', 'nz']]) {
      if (!xy(v[team]) || Math.abs(heightAt(d, ...v[team]) + 1 - v[key]) > 0.1 || !Number.isFinite(v[key])) {
        errors.push(`${name}: invalid ${team} floor + 1 spawn`);
      }
    }
  }
  return { errors, rows };
}

try {
  const input = process.argv[2] === '-' ? 0 : process.argv[2];
  const d = JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
  const { errors, rows } = check(d);
  for (const row of rows) console.log(row);
  for (const error of errors) console.error('ERROR ' + error);
  if (!errors.length && process.argv.includes('--build-in-memory')) {
    const { data, stats } = generateDesign(d);
    console.log(`W3D: ${stats.meshes} meshes, ${stats.tris} triangles, ${data.length} bytes`);
  }
  console.log(`LEVELS: ${errors.length} error(s)`);
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error('LEVELS ERROR ' + error.message);
  process.exitCode = 1;
}
