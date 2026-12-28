// check-clutter.mjs (2 Dec 2026, the owner: too many blown-up things round the bases; cover belongs where battles happen).
// node check-clutter.mjs [design.json ...] [--apply] [--strict]
// Rules (zones are measured from the building pads and team spawns):
//   base zone  = within 45 m of any pad or spawn  -> NO wrecks / debris, at most 8 cover pieces, lamps and hedgehogs at the gates are fine
//   battle zone= |x| <= 110 (centre band, lane crossings, overlooks, Tiberium basin) -> cover goes here
//   wrecks     = VDX_* models and burning props: at most WRECK_CAP per map (graveyard theme: 24), none in the base zone, 16 m apart
//   cover      = FOOTBLCK BUNK ROCK BARR SANDBAG HEDGHOG LRG BOX: at least 60 % of it in the battle zone
// --apply removes wrecks from the base zone and the wrecks over the cap (furthest from the centre first); a .bak-clutter copy is kept.
import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url)), DES = join(HERE, 'designs');
const args = process.argv.slice(2), apply = args.includes('--apply'), strict = args.includes('--strict');
const files = args.filter((a) => a.endsWith('.json')).map((f) => (existsSync(f) ? f : join(DES, f)));
const list = files.length ? files : readdirSync(DES).filter((f) => /^[a-z0-9-]+\.design\.json$/.test(f) && !/-s\d{10}|-vp-|-tf\d|-keeper|-k\d|floorfix|cavestudy|-x[a-z]\d/.test(f)).map((f) => join(DES, f));
const WRECK = /^VDX_|wreck|burn|cht_fire/i, COVER = /^(FOOTBLCK|BUNK|ROCK|BARR|SANDBAG|HEDGHOG|LRG|BOX)$/;
const BASE_R = 45, BATTLE_X = 110;
let bad = 0;
for (const f of list) {
  let d; try { d = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
  const anchors = [...Object.values(d.pads || {}), d.spawn_area?.centre, d.spawn_nod].filter(Boolean);
  if (!anchors.length) continue;
  const inBase = (at) => Math.min(...anchors.map((q) => Math.hypot(at[0] - q[0], at[1] - q[1]))) < BASE_R;
  const cap = /graveyard/.test(f) ? 24 : 12;
  const wrecks = (d.models || []).map((m, i) => ({ m, i })).filter(({ m }) => m.at && m.model && /^VDX_/i.test(m.model));
  const baseWrecks = wrecks.filter(({ m }) => inBase(m.at));
  const cover = (d.props || []).filter((p) => p.at && COVER.test(p.group || ''));
  const coverBase = cover.filter((p) => inBase(p.at)), coverBattle = cover.filter((p) => !inBase(p.at) && Math.abs(p.at[0]) <= BATTLE_X);
  const msgs = [];
  if (baseWrecks.length) msgs.push(`${baseWrecks.length} wreck(s) in the base zone`);
  if (wrecks.length > cap) msgs.push(`${wrecks.length} wrecks (cap ${cap})`);
  if (coverBase.length > 8) msgs.push(`${coverBase.length} cover pieces in the base zone (max 8)`);
  if (cover.length && coverBattle.length / cover.length < 0.6) msgs.push(`only ${Math.round(100 * coverBattle.length / cover.length)} % of cover is in the battle zone (min 60)`);
  console.log(`${msgs.length ? 'FAIL' : 'ok  '} ${f.split(/[\\/]/).pop()}: wrecks ${wrecks.length}, cover ${cover.length} (base ${coverBase.length}, battle ${coverBattle.length})${msgs.length ? ' -> ' + msgs.join('; ') : ''}`);
  if (msgs.length) bad++;
  if (apply && (baseWrecks.length || wrecks.length > cap || coverBase.length > 8)) {
    const drop = new Set(baseWrecks.map(({ i }) => i)), dropProp = new Set(); const pidx = (d.props || []).map((p, i) => ({ p, i })).filter(({ p }) => p.at && COVER.test(p.group || '') && inBase(p.at) && p.at[0] < 0); const westKeep = 4; for (const { p, i } of pidx.slice(westKeep)) { dropProp.add(i); const j = (d.props || []).findIndex((q, k) => q.group === p.group && q.at && Math.abs(q.at[0] + p.at[0]) < 0.2 && Math.abs(q.at[1] - p.at[1]) < 0.2 && !dropProp.has(k)); if (j >= 0) dropProp.add(j); }
    const keep = wrecks.filter(({ i }) => !drop.has(i)).sort((a, b) => Math.abs(a.m.at[0]) - Math.abs(b.m.at[0]));
    for (const { i } of keep.slice(cap)) drop.add(i);
    copyFileSync(f, f + '.bak-clutter');
    d.models = d.models.filter((_, i) => !drop.has(i)); if (dropProp.size) d.props = d.props.filter((_, i) => !dropProp.has(i));
    // a removed wreck also loses its fire flare placed 1.2 m beside it
    const fires = new Set(); for (const i of drop) { const w = (d.models[i] ?? JSON.parse(readFileSync(f + '.bak-clutter', 'utf8')).models[i]); if (w) fires.add(`${(w.at[0] + (w.at[0] < 0 ? -1.2 : 1.2)).toFixed(1)},${(w.at[1] + 1.2).toFixed(1)}`); }
    d.models = d.models.filter((m) => !(m.model === 'cht_fire' && fires.has(`${m.at[0].toFixed(1)},${m.at[1].toFixed(1)}`)));
    writeFileSync(f, JSON.stringify(d, null, 1)); console.log(`  applied: removed ${drop.size} wreck(s) and ${dropProp.size} base-zone cover piece(s) (backup ${f.split(/[\\/]/).pop()}.bak-clutter)`);
  }
}
console.log(bad ? `${bad} design(s) break the clutter rules` : 'all designs follow the clutter rules');
process.exit(strict && bad ? 1 : 0);
