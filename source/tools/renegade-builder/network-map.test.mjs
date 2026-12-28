import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout, networkMeshes , domeRadius } from './network-map.mjs';

const d = JSON.parse(readFileSync(new URL('./designs/mb-frost.design.json', import.meta.url), 'utf8'));
const meshes = networkMeshes(d), L = layout(d);
const key = (p) => p.map((v) => v.toFixed(3)).join(',');

test('one closed surface: every edge is met by another face, except the map border', () => {
  const edges = new Map();
  // m.decor: standalone cave-dress props (crystals, lamp glass, pipes, rubble fans) with open rims by
  // design - the same class as dsp props, which this rule has never counted. Every terrain group stays
  // fully checked; see the decor-exclusion regression test below.
  for (const m of meshes.filter((m) => !m.name.startsWith('PW_TIBFIELD') && !m.decor)) for (const t of m.tris) for (let k = 0; k < 3; k++) {
    const e = [m.verts[t[k]], m.verts[t[(k + 1) % 3]]], [a, b] = e.map(key), id = a < b ? a + '|' + b : b + '|' + a;
    const x = edges.get(id) ?? edges.set(id, { net: 0, n: 0, e }).get(id);
    x.net += a < b ? 1 : -1; x.n++;
  }
  const border = ([a, b]) => [0, 1].some((ax) => [-1, 1].some((s) => { const lim = s * (ax ? d.extent.y : d.extent.x); return a[ax] === lim && b[ax] === lim; }));
  const open = [...edges.values()].filter((x) => (x.n % 2 || x.net !== 0) && !border(x.e));
  assert.deepEqual(open.slice(0, 4).map((x) => [x.n, x.net, x.e]), []);
});

test('the decor exclusion covers only standalone cave-dress props, never terrain', () => {
  // CD/CL/CP are open-rim decals and props by design; every other group must keep its decor flag off so a
  // real terrain hole can never hide behind the exclusion.
  const DECOR = /^(?:CD|CL|CP)$/;
  for (const m of meshes) {
    const g = m.name.match(/^PW_([A-Z]+)\d/)[1];
    assert.equal(!!m.decor, DECOR.test(g), `${m.name} decor flag`);
  }
  // and the edge rule still catches a genuine terrain hole: drop one triangle from a cave wall mesh
  const wall = meshes.find((m) => m.name.startsWith('PW_CW') && !m.decor);
  assert.ok(wall, 'no cave wall mesh to test with');
  const broken = meshes.map((m) => (m === wall ? { ...m, tris: m.tris.slice(1) } : m));
  const edges = new Map();
  for (const m of broken.filter((m) => !m.name.startsWith('PW_TIBFIELD') && !m.decor)) for (const t of m.tris) for (let k = 0; k < 3; k++) {
    const e = [m.verts[t[k]], m.verts[t[(k + 1) % 3]]], [a, b] = e.map(key), id = a < b ? a + '|' + b : b + '|' + a;
    const x = edges.get(id) ?? edges.set(id, { net: 0, n: 0, e }).get(id);
    x.net += a < b ? 1 : -1; x.n++;
  }
  const border = ([a, b]) => [0, 1].some((ax) => [-1, 1].some((s) => { const lim = s * (ax ? d.extent.y : d.extent.x); return a[ax] === lim && b[ax] === lim; }));
  const open = [...edges.values()].filter((x) => (x.n % 2 || x.net !== 0) && !border(x.e));
  assert.ok(open.length > 0, 'a removed wall triangle went unnoticed');
});

// walk the cells: you can step between two if their floors meet at the shared edge and there is room overhead
function reach(from, height) {
  const { xs, ys } = L, at = (v, list) => list.findIndex((x, i) => v >= x && v < list[i + 1]);
  const cell = new Map(), get = (i, j) => { const id = i + ',' + j; if (!cell.has(id)) cell.set(id, L.cell(xs[i], ys[j], xs[i + 1], ys[j + 1])); return cell.get(id); };
  const seen = new Set(), todo = [[at(from[0], xs), at(from[1], ys), 0]];
  const hit = new Set();
  while (todo.length) {
    const [i, j, k] = todo.pop(), id = `${i},${j},${k}`;
    if (seen.has(id)) continue;
    seen.add(id); hit.add(`${i},${j}`);
    const c = get(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= xs.length - 1 || b >= ys.length - 1) continue;
      const q = get(a, b);
      const pts = di ? [[xs[i + (di > 0)], ys[j]], [xs[i + (di > 0)], ys[j + 1]]] : [[xs[i], ys[j + (dj > 0)]], [xs[i + 1], ys[j + (dj > 0)]]];
      q.air.forEach(([lo, hi], n) => {
        const below = c.kind !== 'ramp' && c.air.length > 1 ? k === 0 : false;
        const level = pts.every((p) => Math.abs(lo(...p) - c.air[k][0](...p)) < 0.3);
        const room = pts.every((p) => Math.min(hi(...p), c.air[k][1](...p)) - Math.max(lo(...p), c.air[k][0](...p)) >= height);
        if (level && room && (below || c.kind === 'ramp' || q.kind === 'ramp' || c.kind === 'cave' || q.kind === 'cave' || n === q.air.length - 1)) todo.push([a, b, n]);
      });
    }
  }
  return (x, y) => hit.has(`${at(x, xs)},${at(y, ys)}`);
}

test('on foot, one entrance leads to every other, on both sides, through the loop', () => {
  const foot = reach([-206, 120], 2);
  for (const r of L.ramps) {
    const x = (r.min[0] + r.max[0]) / 2, y = (r.min[1] + r.max[1]) / 2;
    assert.ok(foot(x, y), `no way to the ${r.kind} ramp at ${x},${y}`);
  }
});

test('a tank gets through the tank tunnel: 12 m wide and 6 m high all the way', () => {
  for (const s of [-1, 1]) for (let x = 84.5; x <= 206; x += 1) for (const y of [24.5, 30, 35.5]) {
    const c = L.cell(s * x - 0.1, y - 0.1, s * x + 0.1, y + 0.1);
    const [lo, hi] = c.air[0];
    assert.ok(c.kind === 'ramp' || (lo(0, 0) === -9 && hi(0, 0) - lo(0, 0) >= 6), `blocked at ${s * x},${y}`);
  }
});

test('the ground is built one way everywhere, snow underneath, so no piece can show as a different block', () => {
  // FGC is the bare face of a cliff, plain cave rock by design (ground-joins.mjs checks that it meets the ground without a line)
  for (const m of meshes) if (m.name.startsWith('PW_FG') && !m.name.startsWith('PW_FGC')) {
    assert.deepEqual(m.passes.map((p) => p.texture), ['l02_snow.tga', 'l05_snwmnt01.tga', 'l01-harddirt.tga', 'l05_gravel.tga']);
    assert.ok(m.verts.length < 4000);
  }
});

test('lookouts stand high and their way up is walkable', () => {
  for (const look of L.N.lookouts) {
    assert.ok(L.height(...look.c) >= look.h - 0.5, `low at ${look.c}`);
    for (const [wx, wy] of look.ways) {
      let last = L.height(wx, wy);
      for (let t = 0.02; t <= 1; t += 0.02) {
        const h = L.height(wx + (look.c[0] - wx) * t, wy + (look.c[1] - wy) * t), run = Math.hypot(look.c[0] - wx, look.c[1] - wy) * 0.02;
        assert.ok((h - last) / run < 0.85, `too steep on the way to ${look.c}: ${((h - last) / run).toFixed(2)}`);
        last = h;
      }
    }
  }
});

test('buildings and Tiberium fields sit on level ground', () => {
  for (const f of d.terrain.flat) for (const s of [1, -1]) {
    const x = (f.min[0] + f.max[0]) / 2, y = (f.min[1] + f.max[1]) / 2;
    assert.ok(Math.abs(L.height(s * Math.abs(x), y)) < 0.05, `${f.key} on a slope`);
  }
});

test('each Tiberium field has its own green patch just above the ground, wide enough for the crystals', () => {
  const patches = meshes.filter((m) => m.name.startsWith('PW_TIBFIELD'));
  assert.deepEqual(patches.map((m) => m.verts[0].slice(0, 2)), [[-244, -44], [244, -44]]);
  for (const m of patches) {
    assert.deepEqual(m.passes.map((p) => p.texture), ['l02_snow.tga', 'l03_tibgrnd.tga']);
    const green = m.passes[1].alpha;
    assert.ok(green[0] === 1 && green.slice(-48).every((a) => a === 0), 'green must be solid in the middle and gone at the rim');
    assert.ok(m.verts.every((v) => Math.abs(v[2] - 0.1) < 1e-6));
    assert.ok(m.verts.slice(-48).every((v) => Math.hypot(v[0] - m.verts[0][0], v[1] - m.verts[0][1]) >= 13 * 1.3), 'fade ring too narrow');
  }
});

test('independent Nod field gets its own green ground and level pad away from the mirror spot', () => {
  const custom = { ...d, tiberium: [-244, -44, 0], tiberium_nod: [286, 72, 0], tiberium_radius: 13,
    terrain: { ...d.terrain, flat: d.terrain.flat.filter((f) => f.key !== 'tib') } };
  const customLayout = layout(custom), customMeshes = networkMeshes(custom);
  const patches = customMeshes.filter((m) => m.name.startsWith('PW_TIBFIELD'));
  assert.deepEqual(patches.map((m) => m.verts[0].slice(0, 2)), [[-244, -44], [286, 72]]);
  for (const [x, y] of [[-244, -44], [286, 72]]) {
    assert.ok(Math.abs(customLayout.height(x, y)) < 0.05, `field at ${x},${y} is not level`);
    assert.ok(patches.some((m) => m.verts[0][0] === x && m.verts[0][1] === y && m.passes.some((p) => p.texture === 'l03_tibgrnd.tga')));
  }
});

test('no straight underground stretch is longer than 90 m', () => {
  const inHall = (x, y) => L.halls.some((h) => x > h.min[0] && x < h.max[0] && y > h.min[1] && y < h.max[1]);
  for (const axis of [0, 1]) {
    const [along, across] = axis ? [d.extent.y, d.extent.x] : [d.extent.x, d.extent.y];
    for (let b = -across + 1; b < across; b += 2) {
      let run = 0;
      for (let a = -along + 0.5; a < along; a += 1) {
        run = inHall(...(axis ? [b, a] : [a, b])) ? run + 1 : 0;
        assert.ok(run <= 90, `straight run along ${axis ? 'y' : 'x'} at ${b}, reaching ${a}`);
      }
    }
  }
});

test('from anywhere underground it is at most 60 m to a way up', async () => {
  const { tunnelReach } = await import('./tunnel-reach.mjs');
  const r = tunnelReach(d);
  assert.ok(r.worst <= 60, `${r.worst} m at ${r.at}`);
});

test('no ramp opens under a prop, model, spawner or pickup', () => {
  const things = [...d.props.map((p) => [p.group, p.at]), ...d.models.map((p) => [p.model, p.at]), ...d.spawners.flatMap((p) => [p.at, ...(p.points ?? [])].map((at) => [p.preset, at])),
    ...d.pickups.map((at) => ['pickup', at]), ...(d.turrets ?? []).map((at) => ['tower', at])];
  const hit = things.flatMap(([name, [x, y]]) => L.ramps.filter((r) => [x, -x].some((a) => a > r.min[0] - 1.5 && a < r.max[0] + 1.5 && y > r.min[1] - 1.5 && y < r.max[1] + 1.5)).map(() => `${name} at ${x},${y}`));
  assert.deepEqual([...new Set(hit)], []);
});

test('every gun emplacement stands on high ground that has a way up', () => {
  const guns = d.spawners.filter((s) => /Emplacement/.test(s.preset));
  assert.ok(guns.length >= 4);
  for (const g of guns) {
    const look = L.N.lookouts.find((l) => Math.hypot(g.at[0] - l.c[0], g.at[1] - l.c[1]) <= l.r - 2);
    assert.ok(look && look.ways.length && L.height(...g.at) >= 6, `${g.preset} at ${g.at} is not on a lookout`);
  }
});

test('a walk-in cave: level from mouth to mouth, at least 8 m wide and 5 m high, with mountain over it', () => {
  assert.ok(L.caves.length >= 2, 'no cave');
  for (const h of L.caves) assert.ok(Math.min(h.max[0] - h.min[0], h.max[1] - h.min[1]) >= 8, 'narrow cave at ' + h.min);
  for (const h of L.caves) for (let x = h.min[0] + 1; x < h.max[0]; x += 3) for (let y = h.min[1] + 1; y < h.max[1]; y += 3) {
    const c = L.cell(x - 0.1, y - 0.1, x + 0.1, y + 0.1), cave = c.air.find(([lo]) => lo(x, y) === 0);
    assert.ok(c.kind === 'cave' && cave && cave[1](x, y) >= 5, 'no cave room at ' + [x, y]);
    assert.ok(c.air.at(-1)[0](x, y) >= 5.6, 'thin roof at ' + [x, y]);
  }
  for (const s of [1, -1]) {
    const mid = (m) => [s * (m.min[0] + m.max[0]) / 2, (m.min[1] + m.max[1]) / 2];
    const [a, b] = L.mouths.filter((m) => m.min[0] < 0).map((m) => mid(m));
    for (const p of [a, b]) assert.ok(Math.abs(L.height(...p)) < 0.3, 'ground not level outside the mouth at ' + p);
    assert.ok(reach(a, 2)(...b), 'cannot walk from mouth ' + a + ' to ' + b);
  }
});

test('each cave mouth can be walked to from the open field and from the base', () => {
  const step = 2, ok = (x, y, px, py) => Math.abs(x) < d.extent.x && Math.abs(y) < d.extent.y && Math.abs(L.height(x, y) - L.height(px, py)) / step < 0.85;
  const seen = new Set(), todo = [[-250, 0]];
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const q = [x + a, y + b], id = q.join(',');
      if (!seen.has(id) && ok(...q, x, y)) { seen.add(id); todo.push(q); }
    }
  }
  const near = ([x, y]) => seen.has(`${Math.round(x / step) * step},${Math.round(y / step) * step}`);
  for (const m of L.mouths.filter((m) => m.min[0] < 0)) assert.ok(near([(m.min[0] + m.max[0]) / 2, (m.min[1] + m.max[1]) / 2]), 'cut off: mouth at ' + m.min);
});

const rd = (r, x, y) => Math.hypot(Math.max(r.min[0] - x, 0, x - r.max[0]), Math.max(r.min[1] - y, 0, y - r.max[1]));
test('a cave is not an exposed block: snow banks up against its sides and slopes away to flat ground', () => {
  const low = [];
  for (const h of L.caves) for (let x = h.min[0] - 2; x <= h.max[0] + 2; x += 2) for (let y = h.min[1] - 2; y <= h.max[1] + 2; y += 2) {
    const out = Math.min(...L.caves.map((c) => rd(c, x, y)));
    if (out >= 1 && out <= 2 && L.mouths.every((m) => rd(m, x, y) > 8) && L.height(x, y) < 5.5) low.push([x, y, L.height(x, y)]);
  }
  assert.deepEqual(low.slice(0, 5), []);
});

test('side tunnels have their own floor and walls, not the ones the underground tunnels use', () => {
  const used = (group) => new Set(meshes.filter((m) => m.name.startsWith(group)).map((m) => m.passes[0].texture));
  assert.deepEqual([...used('PW_CF')], ['l03_wetdrt.tga']);
  assert.deepEqual([...used('PW_CW')], ['l01-cavetx.tga']);
});

test('no rock face above a cave opening: from the ceiling up the hill is snow', () => {
  for (const m of meshes.filter((m) => m.name.startsWith('PW_CW'))) for (const t of m.tris) { const [x, y, z] = [0, 1, 2].map((k) => (m.verts[t[0]][k] + m.verts[t[1]][k] + m.verts[t[2]][k]) / 3); if (L.mouths.some((q) => x > q.min[0] - 6 && x < q.max[0] + 6 && y > q.min[1] - 6 && y < q.max[1] + 6)) assert.ok(z <= 5.5, 'cave rock face centred at height ' + z); }
});

test('the roof does not stick out over a cave opening: snow stands right beside it', () => {
  for (const m of L.mouths) {
    const west = L.caves.find((c) => Math.abs(c.max[0] - m.min[0]) < 0.01 || Math.abs(c.min[0] - m.max[0]) < 0.01);
    const x = Math.abs(west.max[0] - m.min[0]) < 0.01 ? m.min[0] - 1 : m.max[0] + 1;
    for (const y of [m.min[1] - 4, m.max[1] + 4]) assert.ok(L.height(x, y) >= 5, `open flank at ${x},${y}: ${L.height(x, y)}`);
  }
});

test('small snow hills have a doorway at the ramp top and no flat porch', () => {
  assert.ok(L.entrances.length >= 2);
  for (const e of L.entrances) {
    const mid = (e.r.min[1-e.a] + e.r.max[1-e.a])/2;
    const P = t => e.a ? [mid, e.plane + e.s*t] : [e.plane + e.s*t, mid];
    assert.equal(e.plane, e.s > 0 ? e.r.min[e.a] : e.r.max[e.a]);
    assert.ok(L.height(...P(-0.5)) < 0.3, 'approach is not flat');
    assert.ok(L.height(...P(0.5)) >= e.h - 0.1, 'missing snow roof');
    const [x,y]=P(0.5), c=L.cell(x-.01,y-.01,x+.01,y+.01);
    assert.equal(c.kind, 'ramp');
    assert.ok(c.air[0][0](x,y) < 0, 'ramp must descend at the doorway');
    assert.equal(e.h, e.r.kind === 'tank' ? 9 : 6.5);
    const slope = 9/(e.r.max[e.a]-e.r.min[e.a]);
    assert.ok(slope <= (e.r.kind === 'tank' ? 0.25 : 0.62));
    if(e.r.kind === 'foot') assert.ok(Math.atan(slope)*180/Math.PI >= 30);
  }
  assert.ok(meshes.some(m=>m.name.startsWith('PW_CM')));
});

// Check actual exterior triangles, including rock on terrain meshes. Underground
// walls/ceilings are deliberately excluded by testing the outward air interval.
test('no exterior vertical rock face extends more than 3 m from a doorway', () => {
  const bad=[];
  const distance=(e,x,y)=>Math.hypot(((e.a ? y : x)-e.plane), Math.max(0,e.r.min[1-e.a]-(e.a ? x:y),(e.a ? x:y)-e.r.max[1-e.a]));
  for(const m of meshes) for(const t of m.tris) {
    const [a,b,c]=t.map(i=>m.verts[i]), u=b.map((v,k)=>v-a[k]), v=c.map((v,k)=>v-a[k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], len=Math.hypot(...n);
    if(Math.abs(n[2])/len > .01) continue;
    if(!m.passes.some(p=>/cavetx|stone|snwmnt/.test(p.texture) && t.some(i=>(p.alpha?.[i]??1)>.05))) continue;
    for(const p of [a,b,c]) {
      if(p[2]<=.05 || Math.min(d.extent.x-Math.abs(p[0]),d.extent.y-Math.abs(p[1]))<48) continue;
      const x=p[0]+n[0]/len*.02,y=p[1]+n[1]/len*.02;
      const cell=L.cell(x-.001,y-.001,x+.001,y+.001);
      if(cell.air.at(-1)[0](x,y)>p[2]+.05) continue;
      const byDown=L.entrances.some(e=>distance(e,...p)<=3.01);
      const byCave=L.mouths.some(q=>rd(q,...p)<=3.01);
      if(!byDown&&!byCave) bad.push([m.name,p]);
    }
  }
  assert.deepEqual(bad.slice(0,6),[]);
});

test('the field is level outside the retained cliffs, rocks, caves and gun lookouts', () => {
  assert.equal(L.N.ridges.length,2);
  assert.equal(L.N.lookouts.length,4);
  assert.deepEqual(L.N.tracks,[]);
  for(let x=-300;x<=300;x+=4) for(let y=-170;y<=170;y+=4) {
    if(Math.min(d.extent.x-Math.abs(x),d.extent.y-Math.abs(y))<48) continue;
    if(L.N.ridges.some(r=>r.path.some(p=>Math.hypot(-Math.abs(x)-p[0],y-p[1])<100))) continue;
    if(L.N.lookouts.some(l=>Math.hypot(-Math.abs(x)-l.c[0],y-l.c[1])<l.r+l.h/.62+12)) continue;
    if(L.N.rocks.some(k=>Math.hypot(-Math.abs(x)-k.c[0],y-k.c[1])<domeRadius(k)+2)) continue;
    if(L.humps.some(c=>rd(c,x,y)<22)) continue;
    if(L.entrances.some(e=>rd(e.r,x,y)<e.fall+1)) continue;   // 7 Dec: the entrance hill covers the whole ramp (roof-cover.mjs)
    assert.equal(L.height(x,y),0, 'raised field at '+[x,y]);
  }
  assert.ok(d.models.length<=250);
  assert.ok(d.models.filter(m=>m.model==='pine_sno').length>=100);
});

test('a covered entrance has a roof over the way down, no stone trench, and can be walked', () => {
  const covered = L.ramps.filter((r) => r.cover);
  assert.ok(covered.length >= 2, 'no covered entrance');
  assert.equal(covered.length, L.ramps.length, 'a ramp is still open to the sky');
  for (const e of L.entrances) {
    const r = e.r, mid = (r.min[1 - e.a] + r.max[1 - e.a]) / 2, len = r.max[e.a] - r.min[e.a];
    const P = (along) => { const v = (e.s > 0 ? r.min[e.a] : r.max[e.a]) + e.s * along; return e.a ? [mid, v] : [v, mid]; };
    for (let t = 0.5; t < len; t += 2) {
      const [x, y] = P(t), c = L.cell(x - 0.1, y - 0.1, x + 0.1, y + 0.1);
      assert.equal(c.air.length, 2, 'open to the sky at ' + [x, y]);
      const [[floor, ceil], [roof]] = c.air;
      assert.ok(ceil(x, y) - floor(x, y) >= 4, 'low at ' + [x, y]);
      assert.ok(roof(x, y) >= ceil(x, y) + 0.5, 'thin roof at ' + [x, y]);
    }
    assert.ok(reach(P(-11), 2)(...P(len + 1)), 'cannot walk down from ' + P(-11));
  }
});

test('every hillside can be walked: no ground steeper than 42 degrees away from the border, boulders and entrance mountains', () => {
  const steep = [];
  for (const m of meshes.filter((m) => m.name.startsWith('PW_FG'))) for (const t of m.tris) {
    const [a, b, c] = t.map((i) => m.verts[i]), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n);
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3;
    if (Math.abs(n[2]) / len > Math.cos(42 * Math.PI / 180) || Math.min(d.extent.x - Math.abs(x), d.extent.y - Math.abs(y)) < 48 || Math.min(a[2], b[2], c[2]) < -0.01) continue;
    if (L.mouths.some((q) => x > q.min[0] - 6 && x < q.max[0] + 6 && y > q.min[1] - 6 && y < q.max[1] + 6)) continue;
    if (d.terrain.network.rocks.some((k) => Math.hypot(-Math.abs(x) - k.c[0], y - k.c[1]) < k.r + 6)) continue;
    if (L.entrances.some((e) => x > e.front.min[0] - 4 && x < e.front.max[0] + 4 && y > e.body.min[1] - 24 && y < e.body.max[1] + 24)) continue;
    steep.push([x.toFixed(0), y.toFixed(0)]);
  }
  assert.equal(steep.length, 0, steep.length + ' steep faces, e.g. ' + steep.slice(0, 6).join(' / '));
});
