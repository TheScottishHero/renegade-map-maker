// crystal-glow.mjs (28 Dec 2026, the owner: "all crystals green have green and blue have blue"): every Tiberium crystal lights what is beside it in its own colour,
// and a group of them under the open sky lies on ground that glows in that colour. Taken from the crystals themselves, so no list can forget one
export const BLUE = [0.22, 0.42, 1], GREEN = [0.3, 1, 0.2], BLUE_GROUND = 'l10_alienblu.tga', OWN = 7;   // OWN: how far the light of one crystal reaches, metres
export const colourOf = (model) => (/^dsp_blu_tib/i.test(model ?? '') ? 'blue' : /^dsp_([lms]tib(quad|triple|duble|double)|stibduble)/i.test(model ?? '') ? 'green' : null);
export const crystalLights = (d) => (d.models ?? []).filter((m) => m.at && colourOf(m.model)).map((m) => ({ at: [m.at[0], m.at[1], Number.isFinite(m.z) ? m.z + 0.8 : null], colour: colourOf(m.model) === 'blue' ? BLUE : GREEN, reach: OWN, power: 0.75 }));
// groups on open ground: { colour, c, r }. Crystals within 9 m of each other are one group
export function groups(d) {
  const out = []; for (const colour of ['blue', 'green']) {
    const left = (d.models ?? []).filter((m) => m.at && m.under === undefined && colourOf(m.model) === colour).map((m) => m.at);
    while (left.length) { const g = [left.pop()]; for (let i = 0; i < g.length; i++) for (let k = left.length - 1; k >= 0; k--) if (Math.hypot(left[k][0] - g[i][0], left[k][1] - g[i][1]) < 9) g.push(...left.splice(k, 1)); const c = [0, 1].map((k) => (Math.min(...g.map((p) => p[k])) + Math.max(...g.map((p) => p[k]))) / 2); out.push({ colour, c, n: g.length, r: +(Math.max(...g.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) * 0.8 + 2.2).toFixed(1) }); }
  }
  return out;
}
// what the ground still needs: every blue group, and green ones that lie on no green ground yet
export const glowPatches = (d, had) => groups(d).filter((g) => g.colour === 'blue' || !had.some(([x, y, r]) => Math.hypot(g.c[0] - x, g.c[1] - y) < r + 7)).map((g) => [...g.c, g.r, g.colour]);
// a green crystal among blue ones would stand in the wrong light
export const mixed = (d) => { const all = groups(d); return all.filter((g) => g.colour === 'blue').flatMap((b) => all.filter((g) => g.colour === 'green' && Math.hypot(g.c[0] - b.c[0], g.c[1] - b.c[1]) < Math.max(g.r, b.r)).map((g) => 'blue and green crystals stand in one group at ' + g.c.map(Math.round))); };
