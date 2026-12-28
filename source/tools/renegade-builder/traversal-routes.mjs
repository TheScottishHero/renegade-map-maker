import { heightAt } from './terrain-field.mjs';

// Older designs predate route roles. Their field approaches and outer runway
// access lanes are primary. Authored roles always take precedence.
export function traversalRole(design, lane) {
  if (lane.role) return lane.role;
  const endpoints = [lane.path[0], lane.path.at(-1)];
  const field = design.tiberium;
  if (field && endpoints.some(([x, y]) =>
    Math.hypot(x - field[0], y - field[1]) <= (design.tiberium_radius ?? 22))) return 'primary';
  const airstrip = Object.entries(design.pads ?? {}).find(([name]) => /Airstrip/.test(name))?.[1];
  const flight = (design.terrain.keep_out ?? []).find(route => /flight corridor/i.test(route.why));
  if (airstrip && flight) {
    const outer = Math.abs(airstrip[0]);
    const [, y] = flight.path.at(-1);
    if (endpoints.every(([x, py]) => Math.abs(x) > outer && Math.abs(py - y) <= flight.w / 2)) return 'primary';
  }
  return 'unclassified';
}

export function reserveRouteMargins(design) {
  const primary = (design.terrain?.open ?? []).filter(lane =>
    lane.path?.length > 1 && traversalRole(design, lane) === 'primary');
  const cell = design.terrain?.cell ?? 4;
  for (const [axis, index] of [['x', 0], ['y', 1]]) {
    const current = design.extent[axis];
    // The rim starts 10 m from the boundary. Keep a full triangle cell
    // between that slope and the route, preserving the existing grid phase.
    const required = Math.max(current, ...primary.flatMap(lane =>
      lane.path.map(point => Math.abs(point[index]) + 10 + cell)));
    design.extent[axis] += Math.ceil((required - current) / cell) * cell;
  }
}

export function routeProfile(design, path, surface = (x, y) => heightAt(design, x, y)) {
  let ascent = 0, descent = 0, maxGrade = 0, total = 0, samples = 0, over35 = 0, missing = 0;
  for (let index = 1; index < path.length; index++) {
    const [ax, ay] = path[index - 1], [bx, by] = path[index];
    const length = Math.hypot(bx - ax, by - ay);
    if (!length) continue;
    const count = Math.ceil(length / 2);
    const step = length / count;
    let previous = surface(ax, ay);
    for (let sample = 1; sample <= count; sample++) {
      const fraction = sample / count;
      const height = surface(ax + (bx - ax) * fraction, ay + (by - ay) * fraction);
      total += step;
      if (Number.isFinite(previous) && Number.isFinite(height)) {
        const delta = height - previous;
        const grade = Math.atan(Math.abs(delta) / step) * 180 / Math.PI;
        samples++;
        if (delta > 0) ascent += delta;
        else descent -= delta;
        maxGrade = Math.max(maxGrade, grade);
        if (grade > 35) over35++;
      } else missing++;
      previous = height;
    }
  }
  const round = value => +value.toFixed(1);
  const fraction = 100 * over35 / Math.max(1, samples);
  return { samples, missing, distance_m: round(total), ascent_m: round(ascent), descent_m: round(descent),
    max_grade_deg: round(maxGrade), over35_pct: round(fraction), pass: samples > 0 && missing === 0 && fraction <= 5 };
}
