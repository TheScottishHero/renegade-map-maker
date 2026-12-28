// layer-card.mjs (3 Dec 2026): a test map, not a game map. Eight numbered ground squares, each layering snow over rock a different way,
// so one photo shows which ways the game really draws (the map file said "snow", the game showed bare rock).
const ROCK = 'l02_mnt02.tga', SNOW = 'l02_snow.tga';
// along = 0 at the near edge, 1 at the far edge. A layer is [texture, strength]; the first is the solid base.
export const RECIPES = [
  [[SNOW]],                                                                  // 1 snow alone (what it should look like)
  [[ROCK]],                                                                  // 2 rock alone
  [[ROCK], [SNOW, () => 1]],                                                 // 3 full snow as 2nd layer
  [[ROCK], [SNOW, () => 0.87]],                                              // 4 strong snow as 2nd layer
  [[ROCK], [SNOW, (t) => 1 - t]],                                            // 5 snow fading out, 2nd layer
  [[ROCK], [SNOW, () => 0.87], ['l02_drtconc.tga', () => 0.18], ['l02_ice.tga', () => 0.28]], // 6 the snow map's own mix
  [[ROCK], [ROCK, () => 0], [SNOW, (t) => 1 - t]],                           // 7 snow fading out, 3rd layer
  [[SNOW], [ROCK, (t) => t]],                                                // 8 rock fading in over snow
];
const X0 = -48, X1 = -36;                                                    // squares: just in front of the GDI spawn at x = -60
export const square = (n) => ({ x: [X0, X1], y: [52 - 16 * n, 64 - 16 * n] }); // n = 0..7, number 1 on the left when facing them

export function layerCardMeshes(d) {
  const { x: ex, y: ey } = d.extent, G = 4;
  const rim = (x, y) => Math.max(0, Math.abs(x) - (ex - 16), Math.abs(y) - (ey - 16)) * 1.5;
  const mesh = (name, recipe) => ({ name, recipe, verts: [], tris: [], at: new Map() });
  const quad = (m, x0, y0, x1, y1, z = rim) => {
    const i = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => {
      const id = `${x},${y}`;
      if (!m.at.has(id)) { m.at.set(id, m.verts.length); m.verts.push([x, y, z(x, y)]); }
      return m.at.get(id);
    });
    m.tris.push([i[0], i[1], i[2]], [i[0], i[2], i[3]]);
  };
  const tiles = new Map(), cards = RECIPES.map((r, n) => mesh(`PW_CARD${n + 1}`, r));
  for (let x = -ex; x < ex; x += G) for (let y = -ey; y < ey; y += G) {
    const x1 = Math.min(ex, x + G), y1 = Math.min(ey, y + G);
    const n = cards.findIndex((_, k) => { const s = square(k); return x >= s.x[0] && x1 <= s.x[1] && y >= s.y[0] && y1 <= s.y[1]; });
    const key = `${Math.floor((x + ex) / 32)}_${Math.floor((y + ey) / 32)}`;
    if (n < 0 && !tiles.has(key)) tiles.set(key, mesh(`PW_C${key}`, RECIPES[0]));
    quad(n < 0 ? tiles.get(key) : cards[n], x, y, x1, y1);
  }
  // numbers: n small stone studs in front of square n
  const studs = cards.map((_, n) => {
    const m = mesh(`PW_STUD${n + 1}`, [['l05_stone06.tga']]), s = square(n), mid = (s.y[0] + s.y[1]) / 2;
    for (let k = 0; k <= n; k++) {
      const y = mid + (n / 2 - k) * 1.3;
      quad(m, X0 - 3, y - 0.4, X0 - 2.2, y + 0.4, () => 0.05);
    }
    return m;
  });
  return [...tiles.values(), ...cards, ...studs].map(({ name, recipe, verts, tris }) => {
    const passes = recipe.map(([texture, strength]) => {
      const size = texture === ROCK ? 12 : 10;
      const pass = { texture, uvs: verts.map(([x, y]) => [x / size, y / size]) };
      if (strength) pass.alpha = verts.map(([x]) => strength((x - X0) / (X1 - X0)));
      return pass;
    });
    return { name, verts, tris, uvs: passes[0].uvs, passes, surfaces: tris.map(() => 0) };
  });
}
