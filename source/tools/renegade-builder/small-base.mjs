// small-base.mjs (28 Dec 2026, the owner: "I want a map that is only power plant, refinery with Tiberium behind it, barracks / hand", "with some cars for people to drive")
// design.base = 'small': each team has a Power Plant, a Refinery and a Barracks or Hand of Nod, with its gun towers or turrets, and nothing else.
// What the game's own source says (github.com/electronicarts/CnC_Renegade, Code/Combat):
//   basecontroller.cpp Request_Harvester: a level with no vehicle factory takes its harvester from a spawner that can make the refinery's own kind of harvester.
//   refinerygameobj.cpp: that kind is CnC_GDI_Harvester / CnC_Nod_Harvester. The game's ready spawners make GDI_Harvester / Nod_Harvester, another number: with them no harvester comes.
//   spawn.cpp: a spawner that starts switched off makes nothing by itself and still answers the refinery, so there is one harvester for each team and not two.
// A building that is only parked far below the map (design.only, for test maps) stays alive: its team could never lose, and its factory would still build the harvester down there.
export const GONE = ['GDI_War_Factory', 'GDI_Advanced_Guard_Tower', 'Nod_Airstrip', 'Nod_Obelisk'];
export const isSmall = (d) => d?.base === 'small';
export const missingFrom = (d) => (isSmall(d) ? GONE : d?.baseDefences === 'none' ? ['GDI_Advanced_Guard_Tower', 'Nod_Obelisk'] : []);

// spawners of our own. pool = what it makes (numbers of the game's presets), off = starts switched off, respawn in seconds after the last one is gone
export const OWN = [
  { name: 'Own_GDI_Harvester', id: 82059101, pool: ['CnC_GDI_Harvester'], off: true, respawn: 10 },
  { name: 'Own_Nod_Harvester', id: 82059102, pool: ['CnC_Nod_Harvester'], off: true, respawn: 10 },
  { name: 'City_Sedan', id: 82059103, pool: ['CnC_Civilian_Sedan01_Secret'], respawn: 45 },
  { name: 'City_Pickup', id: 82059104, pool: ['CnC_Civilian_Pickup01_Secret'], respawn: 45 },
  { name: 'City_Truck', id: 82059105, pool: ['CnC_Nod_Truck_Player_Secret'], respawn: 60 },
  // 28 Dec (the owner: "make power ups spawn in some buildings and places at random"). spawn.cpp: WHAT comes is drawn from the pool each time. WHERE is the spot of the
  // spawner that is furthest from the nearest player, so with spots in several houses it moves about and nobody can wait beside it. vary = seconds more or less
  { name: 'City_Supplies', id: 82059106, pool: ['POW_Health_050', 'POW_Health_100', 'POW_Armor_050', 'POW_Armor_100', 'CnC_Ammo_Crate'], respawn: 45, vary: 20 },
  { name: 'City_Weapons', id: 82059107, pool: ['POW_Shotgun_Player', 'POW_GrenadeLauncher_Player', 'POW_RocketLauncher_Player', 'POW_SniperRifle_Player', 'POW_Flamethrower_Player', 'POW_LaserRifle_Player', 'POW_RepairGun_Player'], respawn: 70, vary: 30 },
  { name: 'City_Surprise', id: 82059108, pool: ['CnC_Money_Crate', 'CnC_Ammo_Crate', 'POW_LaserChaingun_Player', 'POW_VoltAutoRifle_Player', 'POW_ChemSprayer_Player', 'CnC_MineProximity_05'], respawn: 120, vary: 60 },
];
export const ownUsed = (d) => { const used = new Set((d?.spawners ?? []).map((s) => s.preset)); return OWN.filter((o) => used.has(o.name)); };

const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, de: p + 8 + sz, ds: p + 8 }); p += 8 + sz; } return o; };
const LIST = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], PARENT = 0x0c56bd30;
// every building record of a level: [{ node, at, end }]. The node number stands 35 bytes into the record's parent part (ldd-move-buildings.mjs)
export function buildingRecords(ldd) {
  let s = 0, e = ldd.length; const chain = [];
  for (const id of LIST) { const k = kids(ldd, s, e).find((x) => x.t === id); if (!k) throw new Error('no object list in this level'); chain.push(k); s = k.ds; e = k.de; }
  const found = kids(ldd, s, e).flatMap((r) => { for (let p = r.ds; p + 47 <= r.de; p++) if (ldd.readUInt32LE(p) === PARENT) return [{ node: ldd.readUInt32LE(p + 43), at: r.p, end: r.de }]; return []; });
  return { chain, found };
}
export function removeBuildings(input, nodes) {
  let ldd = Buffer.from(input), gone = 0;
  for (const node of nodes) {
    const { chain, found } = buildingRecords(ldd), r = found.find((q) => q.node === node); if (!r) throw new Error('no building record ' + node);
    const size = r.end - r.at, out = Buffer.concat([ldd.subarray(0, r.at), ldd.subarray(r.end)]);
    for (const k of chain) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) - size) | (raw & 0x80000000)) >>> 0, k.p + 4); }
    ldd = out; gone++;
  }
  return { data: ldd, gone };
}
