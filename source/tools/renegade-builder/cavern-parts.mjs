// cavern-parts.mjs (8 Dec 2026, the owner's picture, "open tunnel type"): what stands in a wide cavern - thick rock pillars, long roof
// beams and hanging lamps - and the green Tiberium glow on everything inside. Built as part of the ground meshes, so they are solid,
// lit like the cave and move with it. A hall asks for them: { pillars: [[dx, dy, r]], beams: [dx], lamps: [[dx, dy]], glow: [r, g, b] },
// offsets from the hall's middle. Keep them the same left and right (dx and -dx), as the two team sides share one description.
const BEAM = 'pwr_mtl_beam01.tga', LAMP = 'dsp_metal1.tga', TIB = 'l01-tib-water1.tga';
const SIDES = 10, BEAM_AT = [6.4, 7.2];

// how strongly the glow colours a point: none at the two open ends, full 6 m in, nothing above the roof
export function glowAt(caves, p) {
  for (const c of caves) {
    if (!c.glow || p[2] > c.h + 0.5 || p[1] < c.min[1] - 0.1 || p[1] > c.max[1] + 0.1) continue;
    const k = Math.min(1, Math.min(p[0] - c.min[0], c.max[0] - p[0]) / 6);
    if (k > 0) return c.glow.map((g) => 1 + (g - 1) * k);
  }
  return null;
}

export function cavernParts(caves, { add, roof, rock, noise }) {
  const light = () => 0.7, bright = () => 1;
  const ceiling = (c, x, y) => c.arch ? roof(c, x, y) : c.h;
  for (const c of caves) {
    const mx = (c.min[0] + c.max[0]) / 2, my = (c.min[1] + c.max[1]) / 2;
    for (const [dx, dy, r] of c.pillars ?? []) {
      const x = mx + dx, y = my + dy, top = ceiling(c, x, y) + 0.8;
      // wide at the floor and where it meets the roof, narrow in the middle, never round
      const rings = [[0, 1.45], [1.4, 1.05], [top * 0.45, 0.85], [top * 0.72, 1.05], [top, 1.8]].map(([z, f], k) =>
        Array.from({ length: SIDES }, (_, i) => {
          const a = 2 * Math.PI * i / SIDES, out = r * f * (0.8 + 0.45 * noise(i * 2.3 + Math.abs(dx), k * 1.7 + dy));
          const px = +(x + out * Math.cos(a)).toFixed(3), py = +(y + out * Math.sin(a)).toFixed(3);
          // 26 Dec: the top follows the rough roof point by point, a little way into it, or its corners hang loose under a hollow
          return [px, py, +(k === 4 ? Math.max(ceiling(c, px, py) + 0.4, top * 0.75) : z).toFixed(3)];
        }));
      for (let i = 0; i < SIDES; i++) add('CK', [{ tex: rock, uv: (p) => [p[0] / 8, p[1] / 8] }], [rings[4][i], rings[4][(i + 1) % SIDES], [x, y, +(top + 0.2).toFixed(3)]], [0, 0, 1], light);
      for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < SIDES; i++) {
        const j = (i + 1) % SIDES, a = 2 * Math.PI * (i + 0.5) / SIDES, want = [Math.cos(a), Math.sin(a), 0];
        // the picture goes once round: the last side carries on past half a turn and does not jump back
        const uv = [{ tex: rock, uv: (p) => { let t = Math.atan2(p[1] - y, p[0] - x); if (t < a - Math.PI) t += 2 * Math.PI; if (t > a + Math.PI) t -= 2 * Math.PI; return [t * r / 4, p[2] / 8]; } }];
        add('CK', uv, [rings[k][i], rings[k][j], rings[k + 1][j]], want, light);
        add('CK', uv, [rings[k][i], rings[k + 1][j], rings[k + 1][i]], want, light);
      }
    }
    // 8 Dec (the Fjords cavern): a column of Tiberium rising from a pool in the middle, and low rock mounds to hide behind
    const spun = (x, y, r, rings, tex, shine, group) => {
      const at = rings.map(([z, f], k) => Array.from({ length: SIDES }, (_, i) => {
        const a = 2 * Math.PI * i / SIDES, out = r * f * (0.85 + 0.35 * noise(i * 3.1 + Math.abs(x - mx), k * 2.3 + y));
        return [+(x + out * Math.cos(a)).toFixed(3), +(y + out * Math.sin(a)).toFixed(3), +z.toFixed(3)];
      }));
      for (let k = 0; k + 1 < at.length; k++) for (let i = 0; i < SIDES; i++) {
        const j = (i + 1) % SIDES, a = 2 * Math.PI * (i + 0.5) / SIDES, want = [Math.cos(a), Math.sin(a), 0.2];
        const uv = [{ tex, uv: (p) => { let t = Math.atan2(p[1] - y, p[0] - x); if (t < a - Math.PI) t += 2 * Math.PI; if (t > a + Math.PI) t -= 2 * Math.PI; return [t * r / 4, p[2] / 6]; } }];
        add(group, uv, [at[k][i], at[k][j], at[k + 1][j]], want, shine);
        add(group, uv, [at[k][i], at[k + 1][j], at[k + 1][i]], want, shine);
      }
    };
    if (c.column) {
      const top = ceiling(c, mx, my) + 0.6, { r, pool } = c.column;
      spun(mx, my, r, [[0, 1.9], [1.3, 1.1], [top * 0.45, 0.55], [top * 0.75, 0.95], [top, 1.9]], TIB, bright, 'CL');
      const flat = [{ tex: TIB, uv: (p) => [p[0] / 7, p[1] / 7] }];
      const rim = Array.from({ length: 16 }, (_, i) => [+(mx + pool * Math.cos(i * Math.PI / 8)).toFixed(3), +(my + pool * Math.sin(i * Math.PI / 8)).toFixed(3), 0.07]);
      for (let i = 0; i < 16; i++) add('CL', flat, [rim[i], rim[(i + 1) % 16], [mx, my, 0.07]], [0, 0, 1], bright);
    }
    for (const [dx, dy, r, h] of c.mounds ?? []) spun(mx + dx, my + dy, r, [[0, 1.3], [h * 0.4, 0.85], [h * 0.75, 0.55], [h, 0.12]], rock, light, 'CK');
    for (const dx of c.beams ?? []) {
      const [z0, z1] = BEAM_AT, x = mx + dx, y0 = c.min[1] + 0.1, y1 = c.max[1] - 0.1;
      const uv = [{ tex: BEAM, uv: (p) => [(p[2] === z0 && p[0] > x ? 1 : p[2] === z1 ? 1 : 0), p[1] / 2.4] }];
      const under = [{ tex: BEAM, uv: (p) => [p[0] > x ? 1 : 0, p[1] / 2.4] }];
      const quad = (passes, q, want) => { add('CK', passes, [q[0], q[1], q[2]], want, light); add('CK', passes, [q[0], q[2], q[3]], want, light); };
      for (const s of [-1, 1]) quad(uv, [[x + s * 0.3, y0, z0], [x + s * 0.3, y1, z0], [x + s * 0.3, y1, z1], [x + s * 0.3, y0, z1]], [s, 0, 0]);
      quad(under, [[x - 0.3, y0, z0], [x - 0.3, y1, z0], [x + 0.3, y1, z0], [x + 0.3, y0, z0]], [0, 0, -1]);
      quad(under, [[x - 0.3, y0, z1], [x - 0.3, y1, z1], [x + 0.3, y1, z1], [x + 0.3, y0, z1]], [0, 0, 1]);   // and its top: from the ledge over the way in you saw into it
      const end = [{ tex: BEAM, uv: (p) => [(p[0] - x + 0.3) / 0.6, (p[2] - z0) / 0.8] }];
      for (const [y, s] of [[y0, -1], [y1, 1]]) quad(end, [[x - 0.3, y, z0], [x + 0.3, y, z0], [x + 0.3, y, z1], [x - 0.3, y, z1]], [0, s, 0]);
    }
    for (const [dx, dy] of c.lamps ?? []) {
      const x = mx + dx, y = my + dy, top = ceiling(c, x, y) + 0.3, low = 6;
      const metal = [{ tex: LAMP, uv: (p) => [(p[0] + p[1]) / 2, p[2] / 2] }], shine = [{ tex: LAMP, uv: (p) => [p[0], p[1]] }];
      // the rod, then the shade: a dish seen from outside, bright underneath
      for (const [ax, ay] of [[1, 0], [0, 1]]) for (const s of [-1, 1]) {
        add('CL', metal, [[x - ax * 0.06, y - ay * 0.06, low + 0.4], [x + ax * 0.06, y + ay * 0.06, low + 0.4], [x, y, top]], [s * ay, s * ax, 0], light);
      }
      const rim = Array.from({ length: 8 }, (_, i) => [+(x + 0.7 * Math.cos(i * Math.PI / 4)).toFixed(3), +(y + 0.7 * Math.sin(i * Math.PI / 4)).toFixed(3), low]);
      for (let i = 0; i < 8; i++) {
        add('CL', metal, [rim[i], rim[(i + 1) % 8], [x, y, low + 0.45]], [rim[i][0] - x, rim[i][1] - y, 0.5], light);
        add('CL', shine, [rim[i], rim[(i + 1) % 8], [x, y, low + 0.05]], [0, 0, -1], bright);
      }
    }
  }
}
