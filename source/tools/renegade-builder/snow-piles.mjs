// Small ploughed roadside snow banks: an Alpine pass maintenance-road situation.
// Metres; broad crest for shooting, crouch-height cover, <= 0.4 analytic slope.
export function snowPile(c) { return { c: [...c], r: 8, top: 2, h: 1.6 }; }
export function snowPileHeight(p, x, y) {
  if (!Array.isArray(p.c) || p.c.length !== 2 || !p.c.every(Number.isFinite) ||
      ![p.r,p.top,p.h].every(Number.isFinite) || p.top < 1.5 || p.h < 1.4 || p.h > 2 ||
      p.r > 10 || p.r <= p.top || 1.5*p.h/(p.r-p.top) > 0.4 + 1e-9)
    throw Error('snow pile requires finite centre, 1.4..2 m height, broad crest and slope <= 0.4');
  const t = Math.max(0,Math.min(1,(Math.hypot(x-p.c[0],y-p.c[1])-p.top)/(p.r-p.top)));
  return p.h*(1-t*t*(3-2*t));
}
