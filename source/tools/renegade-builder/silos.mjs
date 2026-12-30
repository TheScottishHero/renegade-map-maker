// silos.mjs (29 Dec 2026, the owner: "I also need the animations and health bars they have, names of it"): a Tiberium silo in a built map is a working building,
// not scenery. For every rl-tibsilo / rl-tibsilonod of a design:
//   its walls go into the map's own ground model as MGSIL^... / MNSIL^... (so shots reach the building, as with every other base building);
//   a building record (.ldd) and a definition (.ddb), both copied from the refinery of the player's own game and changed: the name "Tiberium Silo" and the
//     voice lines "GDI Tiberium Silo under attack / destroyed" are the game's own texts, 500 health as every building, 1 credit a second for each player, no harvester. Armour 30 is that of the
//     terminal inside a big building: a silo has no inside, so its wall is the weak spot, and C4 on it counts (the silos of Deth River HD do the same);
//   a light model of our own (.w3d) with ten frames: running lights while there is power, fire and green bursts as the damage grows,
//     then the explosions and smoke of the game's own buildings, dark windows and no lights. The game picks the frame.
// Type 12, not 3: the game takes the first type 3 it finds for the refinery and gives it the harvester. Number 0 for the harvester: asked for, never built.
import { readFileSync } from 'node:fs';
import { KIT_ROOT } from './kit-root.mjs';
import { meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';
import { placeMeshMatrix, listMeshes } from './w3d-move.mjs';
import { renameMesh } from './w3d-stack.mjs';
import { missionObjects } from './mission-models.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { LIGHTS, SILO_MID, pane } from './cool-silos.mjs';
import { X, piece } from './cool-draw.mjs';
import { tryPiece } from './real-pieces.mjs';
import { basePiece } from './base-pieces.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';

const T = KIT_ROOT + '/tools', NAME = /^r[a-z]-tibsilo(nod)?$/i;
export const TEAMS = {
  GDI: { prefix: 'MGSIL', refinery: 491540001, aggregate: 'MGREF_AG_1', def: 82059601, light: 82059603, name: 'mp_GDI_Silo', text: 6351, says: [1110, 1111, 1108, 1109], lamp: 'wep_gdi_runlight.tga' },
  Nod: { prefix: 'MNSIL', refinery: 491540002, aggregate: 'MNREF_AG_1', def: 82059602, light: 82059604, name: 'mp_Nod_Silo', text: 6394, says: [1353, 1352, 1351, 1350], lamp: 'pwr_runninglight.tga' },
};
export const HEALTH = 500, ARMOUR = 30, CREDITS = 1, FIRST_NODE = 1890001;
export const lightModel = (team) => TEAMS[team].prefix + '_AG_1';   // as long as the refinery's own MGREF_AG_1, so a copied record keeps its size
export const siloTeam = (model) => { const m = NAME.exec(model ?? ''); return m ? (m[1] ? 'Nod' : 'GDI') : null; };

const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; };
const f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
const chunk = (t, body, box = false) => { const d = Array.isArray(body) ? Buffer.concat(body) : body; return Buffer.concat([u32(t, d.length | (box ? 0x80000000 : 0)), d]); };
const kids = (b, s, e) => { const o = []; for (let p = s; p < e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) throw new Error('chunk longer than its parent'); o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de, c: raw >>> 31 }); p = de; } return o; };
const micros = (b, k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o.push({ id: b[q], data: Buffer.from(b.subarray(q + 2, q + 2 + b[q + 1])) }); return o; };
// a chunk written again with some of its small values changed: edits = { chunk type: { id: new bytes } }. A value that is not there is a mistake, not a wish
function rewrite(b, k, edits, seen = new Set()) {
  if (k.c) return chunk(k.t, kids(b, k.ds, k.de).map((q) => rewrite(b, q, edits, seen)), true);
  if (!edits[k.t]) return b.subarray(k.p, k.de);
  if (Buffer.isBuffer(edits[k.t])) { seen.add(k.t + ':'); return chunk(k.t, edits[k.t]); }
  return chunk(k.t, micros(b, k).map((m) => { const v = edits[k.t][m.id]; if (v) seen.add(k.t + ':' + m.id); const d = v ?? m.data; return Buffer.concat([Buffer.from([m.id, d.length]), d]); }));
}
function changed(b, k, edits) {
  const seen = new Set(), out = rewrite(b, k, edits, seen);
  for (const [t, e] of Object.entries(edits)) for (const id of Buffer.isBuffer(e) ? [''] : Object.keys(e)) if (!seen.has(t + ':' + id)) throw new Error('silo: the refinery of this game has no value ' + (+t).toString(16) + ':' + id);
  return out;
}
const text = (s) => Buffer.from(s + '\0', 'latin1');

// ---- the tubes to the refinery (the owner: "only if it's next to it"): two of them, from the top of the dome over everybody's head into a solid piece of wall.
// walls = the triangles of the refinery as it stands in the map. NEXT = how far that wall may be from the middle of the dome. No good wall: no tubes
const NEXT = 20, LOW = 6, R = 0.42, APART = 0.6, BEND = 1.3;
export const wallsOf = (parts, name) => parts.filter((p) => p.readUInt32LE(0) === 0 && listMeshes(p).some((m) => name.test(m.name))).flatMap((p) => drawnMeshes(p).flatMap((m) => m.tris.map((t) => t.map((i) => m.verts[i]))));
function hit(walls, o, d) {   // how far to the first face, and how squarely the line meets it
  let best = null; for (const [a, b, c] of walls) { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], f = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; if (Math.abs(f) < 1e-9) continue;
    const l = n.reduce((q, v, k) => q + v * (a[k] - o[k]), 0) / f; if (l < 0.01 || (best && l >= best.l)) continue; const p = o.map((v, k) => v + d[k] * l), side = (q, r) => { const e = r.map((v, k) => v - q[k]), g = p.map((v, k) => v - q[k]); return (e[1] * g[2] - e[2] * g[1]) * n[0] + (e[2] * g[0] - e[0] * g[2]) * n[1] + (e[0] * g[1] - e[1] * g[0]) * n[2]; };
    if (side(a, b) >= 0 && side(b, c) >= 0 && side(c, a) >= 0) best = { l, square: -f / Math.hypot(...n) }; } return best;
}
export function tubeRoute(top, ground, walls) {
  const near = walls.filter((t) => [0, 1].every((k) => Math.min(...t.map((v) => v[k])) < top[k] + NEXT + 1 && Math.max(...t.map((v) => v[k])) > top[k] - NEXT - 1)); let best = null; if (!near.length) return null;
  for (let z = ground + LOW + R; z <= ground + LOW + 4; z += 0.5) for (let a = 0; a < 360; a += 5) { const d = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0], q = [-d[1], d[0]], ends = [];
    const middle = hit(near, [top[0], top[1], z], d); if (!middle || middle.l > (best?.far ?? NEXT)) continue;
    const ok = [-1, 1].every((s) => { const l = [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([e, h]) => hit(near, [top[0] + q[0] * (s * APART + e), top[1] + q[1] * (s * APART + e), z + h], d)); if (l.some((v) => !v || v.square < 0.8)) return false; const m = l.map((v) => v.l); ends.push(Math.max(...m) + 0.3); return Math.max(...m) - Math.min(...m) < 0.5; });
    const far = Math.max(...ends); if (ok && far <= NEXT && far > BEND + 2 && far < (best?.far ?? 1e9) - 0.05) best = { d, q, z, far, ends }; }
  return best;
}
export function tubeMeshes(top, route, name) {
  const { d, q, z, ends } = route, N = 12; tryPiece(name, piece('tubes of a silo', 'to its refinery', ({ face }) => [-1, 1].forEach((s, i) => {
    const o = [top[0] + q[0] * s * APART, top[1] + q[1] * s * APART], path = [[0, top[2], 0]]; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; path.push([BEND * (1 - Math.cos(a)), z - BEND + BEND * Math.sin(a), a]); } path.push([ends[i], z, Math.PI / 2]);   // along the tube, height, how far it leans
    const ringAt = ([x, h, a], r) => Array.from({ length: N }, (_, k) => { const w = k / N * 2 * Math.PI, e = Math.cos(w) * r, g = Math.sin(w) * r, along = x - Math.cos(a) * e; return [o[0] + d[0] * along + q[0] * g, o[1] + d[1] * along + q[1] * g, h + Math.sin(a) * e]; });
    const skin = (p, u, tex, l0, l1) => { for (let k = 0; k < N; k++) { const j = (k + 1) % N; face(tex, [p[k], u[k], u[j], p[j]], [[k / N, l0], [k / N, l1], [(k + 1) / N, l1], [(k + 1) / N, l0]]); face(tex, [p[j], u[j], u[k], p[k]], [[(k + 1) / N, l0], [(k + 1) / N, l1], [k / N, l1], [k / N, l0]]); } };
    let l = 0; for (let k = 1; k < path.length; k++) { const len = Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); skin(ringAt(path[k - 1], R), ringAt(path[k], R), X.pipe, 0.1 + (l % 1) * 0.1, 0.9); l += len; }
    for (const [x, h, a] of [[0, top[2] + 0.42, 0], [BEND + 0.15, z, Math.PI / 2], [ends[i] - 0.42, z, Math.PI / 2]]) { const v = [Math.sin(a) * 0.16, Math.cos(a) * 0.16], p0 = [x, h, a], p1 = [x + v[0], h + v[1], a]; skin(ringAt(p0, R), ringAt(p0, R + 0.12), X.steel, 0, 0.1); skin(ringAt(p0, R + 0.12), ringAt(p1, R + 0.12), X.steel, 0, 0.1); skin(ringAt(p1, R + 0.12), ringAt(p1, R), X.steel, 0, 0.1); }
  }))); return basePiece(name, 'X');
}

// ---- out of the scenery, into the walls of the map. Gives [{ team, transform, box, node, shells }]; parts gets the walls
export function takeSilos(mission, ground, parts = [], tint = (b) => b) {
  const refinery = Object.fromEntries(['GDI', 'Nod'].map((team) => [team, wallsOf(parts, team === 'GDI' ? /^MGREF\^/i : /^MNREF\^/i)]));
  const mine = mission.placements.filter((p) => siloTeam(p.model)), silos = [];
  for (const p of mine) {
    const team = siloTeam(p.model), n = silos.filter((s) => s.team === team).length, objects = missionObjects([p], ground), t = objects[0].transform, data = mission.files.find((f) => f.name.toLowerCase() === p.stem + '.w3d').data;
    const M = [[t[0], t[1], t[2]], [t[4], t[5], t[6]], [t[8], t[9], t[10]]], meshes = listMeshes(data);
    meshes.forEach((m, i) => { const copy = renameMesh(data.subarray(m.ds - 8, m.de), `${TEAMS[team].prefix}^${n}${String(i).padStart(2, '0')}`); placeMeshMatrix(copy, 8, copy.length, M, [t[3], t[7], t[11]]); parts.push(copy); });
    const [mx, my] = SILO_MID, top = [t[0] * mx + t[1] * my + t[3], t[4] * mx + t[5] * my + t[7], t[11] + 4], route = tubeRoute(top, t[11], refinery[team]);
    if (route) { const tubes = tint(tubeMeshes(top, route, 'rl-silotube' + silos.length)); listMeshes(tubes).forEach((m, i) => parts.push(renameMesh(tubes.subarray(m.ds - 8, m.de), `${TEAMS[team].prefix}^T${n}${i}`))); }
    const box = { min: [0, 1, 2].map((a) => Math.min(...objects.map((o) => o.box.min[a]))), max: [0, 1, 2].map((a) => Math.max(...objects.map((o) => o.box.max[a]))) };
    silos.push({ team, transform: t, box, node: FIRST_NODE + silos.length, shells: meshes.length, tubes: route ? +route.far.toFixed(1) : 0, at: [t[3], t[7], t[11]] });
  }
  if (mine.length) { mission.placements = mission.placements.filter((p) => !mine.includes(p)); const left = new Set(mission.placements.map((p) => p.stem + '.w3d')); mission.files = mission.files.filter((f) => !siloTeam(f.name.replace(/\.w3d$/i, '')) || left.has(f.name.toLowerCase())); }
  return silos;
}

// ---- the light model. Frame 0 is never shown; 1 full health, 2 to 4 more and more damage, 5 to 8 destroyed, 9 no power
const box = (x0, x1, y0, y1, z0, z1) => { const v = [], t = [], uv = [], q = (...p) => { const n = v.length; v.push(...p); uv.push([0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]); t.push([n, n + 1, n + 2], [n, n + 2, n + 3]); };
  q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]); q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); q([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]); return { verts: v, tris: t, uvs: uv }; };
// what is seen in which frame, as on the Barracks and the Power Plant of the game: [effect of the game, frames, place on the silo]
const STAGES = [['E_FLAME04', [2, 3], [-5.4, 2.6, 1.6]], ['E_FLAME01', [2, 3], [-5.4, 2.6, 1.6]], ['E_GRNEXP3SM', [3, 4], [-4.3, -3.2, 2.9]], ['E_SMOLDER1', [3, 4], [2.1, -3.2, 2.9]], ['E_FLARE2', [3, 4], [2.1, -3.2, 2.9]],
  ['E_SMK_BLACK1', [5, 6, 7, 8, 9], [-1.1, 0, 4.4]], ['E_19_NEWEXP3', [5, 6, 7, 8, 9], [-1.1, 0, 3.6]], ['E_GRNEXP3SM', [5, 6, 7, 8], [-1.1, 0, 4.4]], ['E_19_NEWSMK2', [6, 7, 8, 9], [-4.6, 3.4, 2]], ['E_19_NEWSMK2', [7, 8, 9], [5.9, 1.3, 1.9]], ['E_19_NEWEXP3', [8, 9], [5.9, 1.3, 1.9]]];
export function lightFile(team) {
  const { prefix, lamp } = TEAMS[team], model = lightModel(team), str = (s, n) => { if (s.length >= n) throw new Error('name too long: ' + s); const b = Buffer.alloc(n); b.write(s, 'latin1'); return b; };
  const tpl = { ...loadTemplates(T + '/game-data/Archive/always/mp_under.w3d'), flatMaterials: true, meshAttributes: 0 }, shine = Buffer.from(tpl.vmat); for (const o of [4, 8, 16]) shine.fill(255, o, o + 3);
  const [mx, my] = SILO_MID, x = LIGHTS.x + mx, one = LIGHTS.ys.map((y) => box(x - 0.08, x + 0.03, y + my - 0.2, y + my + 0.2, LIGHTS.z - 0.12, LIGHTS.z + 0.12)), all = { verts: one.flatMap((o) => o.verts), uvs: one.flatMap((o) => o.uvs), tris: one.flatMap((o, i) => o.tris.map((t) => t.map((k) => k + one.slice(0, i).reduce((s, q) => s + q.verts.length, 0)))) };
  const mesh = (name, texture, vmat) => meshChunk({ ...all, name, container: model, texture, surface: 1 }, { ...tpl, vmat }), on = prefix + '^LIGHTON', off = prefix + '^LIGHTOFF', dead = prefix + '^DARK';
  const dark = [0, 1, 2, 3].map((j) => pane(j, 0.17).map(([a, b, c]) => [a + mx, b + my, c])), glass = { verts: dark.flat(), uvs: dark.flatMap(() => [[0, 0], [1, 0], [1, 0.6], [0, 0.6]]), tris: dark.flatMap((_, i) => [[0, 1, 2], [0, 2, 3]].map((t) => t.map((k) => k + i * 4))) };
  const pivots = [['ROOTTRANSFORM', -1, [0, 0, 0]], [on, 0, [0, 0, 0]], [off, 0, [0, 0, 0]], [dead, 0, [0, 0, 0]], ['BOUNDINGBOX', 0, [0, 0, 0]], ...STAGES.map(([, , p], i) => ['SILO_DAM' + (i + 1), 0, p])];
  const hier = chunk(0x100, [chunk(0x101, Buffer.concat([u32(0x00040001), str(model, 16), u32(pivots.length), f32(0, 0, 0)])),
    chunk(0x102, pivots.map(([n, up, at]) => { const id = Buffer.alloc(4); id.writeInt32LE(up); return Buffer.concat([str(n, 16), id, f32(...at, 0, 0, 0, 0, 0, 0, 1)]); })),
    chunk(0x103, pivots.map(() => f32(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)))], true);
  // who is seen in which frame: one bit a frame
  const seen = (pivot, frames) => { const h = Buffer.alloc(9); [0, 9, 0, pivot].forEach((v, i) => h.writeUInt16LE(v, i * 2)); h[8] = 1; const bits = Buffer.alloc(2); for (const f of frames) bits[f >> 3] |= 1 << (f & 7); return chunk(0x203, [h, bits]); };
  const anim = chunk(0x200, [chunk(0x201, Buffer.concat([u32(0x00040001), str(model, 16), str(model, 16), u32(10, 30)])), seen(1, [1, 2, 3, 4]), seen(2, [0, 5, 6, 7, 8, 9]), seen(3, [5, 6, 7, 8, 9]), ...STAGES.map(([, frames], i) => seen(5 + i, frames))], true);
  const whole = chunk(0x740, Buffer.concat([u32(0x00010000, 1), str(model + '.BOUNDINGBOX', 32), Buffer.from([0x9a, 0xd7, 0xe5, 0]), f32(0, 0, 2.3, 7.1, 6.8, 2.6)]));
  const sub = (bone, name) => chunk(0x704, Buffer.concat([u32(bone), str(name, 32)])), list = (t, size, subs) => chunk(t, [chunk(0x703, Buffer.concat([u32(subs.length), size])), ...subs], true);
  const hlod = chunk(0x700, [chunk(0x701, Buffer.concat([u32(0x00010000, 1), str(model, 16), str(model, 16)])), list(0x702, u32(0x7f7fffff), [sub(4, model + '.BOUNDINGBOX'), sub(3, model + '.' + dead), sub(2, model + '.' + off), sub(1, model + '.' + on)]), list(0x705, u32(0), STAGES.map(([name], i) => sub(5 + i, name)))], true);
  return { name: model.toLowerCase() + '.w3d', data: Buffer.concat([hier, anim, whole, mesh(off, 'l01-metal-dark.tga', tpl.vmat), mesh(on, lamp, shine), meshChunk({ ...glass, name: dead, container: model, texture: 'l01-metal-dark.tga', surface: 1 }, tpl), hlod]) };
}

// ---- the building in the level: a copy of this level's own refinery, before any script hangs on it
const CHAIN = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5];
function objectsOf(b) { const chain = []; let s = 0, e = b.length; for (const t of CHAIN) { const k = kids(b, s, e).find((q) => q.t === t); if (!k) throw new Error('silo: no list of objects in the level'); chain.push(k); s = k.ds; e = k.de; } return { chain, records: kids(b, s, e) }; }
const valueOf = (b, k, type, id) => { if (k.c) { for (const q of kids(b, k.ds, k.de)) { const v = valueOf(b, q, type, id); if (v) return v; } return null; } return k.t === type ? micros(b, k).find((m) => m.id === id)?.data ?? null : null; };
export function addSiloRecords(level, source, silos) {
  if (!silos.length) return level;
  const plain = objectsOf(source).records, { chain, records } = objectsOf(level), nodes = new Set(records.map((r) => valueOf(level, r, 0x364ca02f, 3)?.readUInt32LE(0)));
  const add = Buffer.concat(silos.map((s, i) => {
    const T1 = TEAMS[s.team], r = plain.find((q) => valueOf(source, q, 0x364ca02f, 2)?.readUInt32LE(0) === T1.refinery);
    if (!r || r.t !== 0x40137) throw new Error('silo: no refinery of ' + s.team + ' in the source level');
    if (nodes.has(s.node)) throw new Error('silo: number ' + s.node + ' is taken'); nodes.add(s.node);
    const mine = s.numbers ?? 347000000 + i * 8, me = u32(mine), at = f32(...s.at), hp = f32(HEALTH);
    return changed(source, r, { 0x100100: u32(mine + 4), 0x364ca02f: { 2: u32(T1.def), 3: u32(s.node) }, 0x367a68a4: { 3: me, 4: me }, 0x255f4723: { 1: me }, 0x3689a7ac: { 3: hp, 4: hp, 5: u32(ARMOUR), 8: u32(ARMOUR) }, 0xc56bd31: { 1: at, 3: Buffer.concat([at, f32(50)]) } });
  }));
  const end = chain.at(-1).de, out = Buffer.concat([level.subarray(0, end), add, level.subarray(end)]);
  for (const k of chain) out.writeUInt32LE((level.readUInt32LE(k.p + 4) + add.length) >>> 0, k.p + 4);
  return out;
}

// ---- what the game must know about it: building, light model and how the light model moves
let stock;
function stockDefs() {
  if (stock) return stock;
  const b = readFileSync(T + '/game-data/Archive/always-dbs/objects.ddb'), root = kids(b, 0, b.length).find((k) => k.t === 0x101), list = kids(b, root.ds, root.de).find((k) => k.t === 0x101), byId = new Map();
  for (const r of kids(b, list.ds, list.de)) { const id = valueOf(b, r, 0x100, 1); if (id?.length === 4) byId.set(id.readUInt32LE(0), r); }
  return (stock = { b, byId });
}
export function siloDefs(teams) {
  const { b, byId } = stockDefs();
  return teams.flatMap((team, i) => {
    const q = TEAMS[team], building = byId.get(q.refinery), light = byId.get(lightNumber(team));
    for (const id of [q.def, q.light]) if (byId.has(id)) throw new Error('silo: number ' + id + ' is taken by the game');
    if (building?.t !== 0x40138 || light?.t !== 0x20c03) throw new Error('silo: this game has no definition of the refinery of ' + team);
    const hp = f32(HEALTH), [a1, a2, d1, d2] = q.says, path = valueOf(b, light, 0x55ffe08, 1);
    if (!path) throw new Error('silo: the refinery lights name no model');
    return [
      changed(b, building, { 0x100100: u32(0x0b200000 + i * 16), 0x100: { 1: u32(q.def), 3: text(q.name) }, 0xc56bd86: { 1: u32(q.text) }, 0x6f90f7: { 0: hp, 1: hp, 2: u32(ARMOUR), 5: u32(ARMOUR) },
        0xc56bcd7: { 1: text(q.prefix), 3: u32(12), 5: u32(a1), 6: u32(a2), 7: u32(d1), 8: u32(d2) }, 0x2200639: { 3: u32(0), 4: f32(CREDITS) } }),
      changed(b, light, { 0x100100: u32(0x0b200008 + i * 16), 0x100: { 1: u32(q.light) }, 0x55ffe08: { 1: text('tiles\\' + lightModel(team).toLowerCase() + '.w3d') } }),
    ];
  });
}
export function addSiloDefs(mapDdb, teams) {
  if (!teams.length) return mapDdb;
  const root = kids(mapDdb, 0, mapDdb.length).find((k) => k.t === 0x101), list = kids(mapDdb, root.ds, root.de).find((k) => k.t === 0x101), extra = Buffer.concat(siloDefs(teams));
  const out = Buffer.concat([mapDdb.subarray(0, list.de), extra, mapDdb.subarray(list.de)]);
  for (const k of [root, list]) out.writeUInt32LE((mapDdb.readUInt32LE(k.p + 4) + extra.length) >>> 0, k.p + 4);
  return out;
}

// ---- the light model standing on each silo: the record of the refinery's own lights with another name and number
let statics;
const lightRecord = (team) => { statics ??= readStatics(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd')); const s = statics.find((o) => o.name.split('.')[0].toUpperCase() === TEAMS[team].aggregate); if (!s) throw new Error('silo: no lights on the refinery of ' + team + ' in Under'); return s; };
const NUMBERS = 0x660055;   // 6 = the number of its definition
const lightNumber = (team) => { const { raw } = lightRecord(team), v = valueOf(raw, kids(raw, 0, raw.length)[0], NUMBERS, 6); if (!v) throw new Error('silo: the lights of the refinery have no number'); return v.readUInt32LE(0); };
export function lightObjects(silos, used = new Set()) {
  let next = 9301;
  return silos.map((s) => {
    const from = TEAMS[s.team].aggregate, to = lightModel(s.team), old = lightRecord(s.team), raw = Buffer.from(old.raw), number = raw.indexOf(Buffer.concat([Buffer.from([6, 4]), u32(lightNumber(s.team))])), own = raw.indexOf(Buffer.from([0x95, 0x2f, 0xdc, 0x00]));
    if (from.length !== to.length || number < 0 || own < 0) throw new Error('silo: the lights of the refinery are not as expected');
    let hits = 0; for (let p = raw.indexOf(from, 0, 'latin1'); p >= 0; p = raw.indexOf(from, p + 1, 'latin1')) { raw.write(to, p, 'latin1'); hits++; }
    if (hits !== 3) throw new Error('silo: model named ' + hits + ' times, 3 expected');
    raw.writeUInt32LE(TEAMS[s.team].light, number + 2); while (used.has(next)) next++; raw.writeUInt32LE(next++, own + 10);
    return { name: to, raw, tRel: old.tRel, transform: s.transform, box: s.box, keep: true };
  });
}
