// under-props.mjs (7 Dec 2026): a prop the design puts underground (field "under": the surface it rests on) is checked
// against that surface, not against the ground above it.
export const underEntry = (models, model, at) => (models ?? []).find((m) => m.under !== undefined && m.model.toUpperCase() === model.toUpperCase() && Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < 0.5);

// everything the design stands on a floor of its own: loose props and whole furnished rooms alike
// a wall, bunker or bridge piece taken from a mission: mission-footing.mjs and sound-check.mjs judge those by their real shape
// (by name: a piece's own origin is often far from its middle, so its place in the level file is not its place in the design)
export const missionPiece = (d, model) => (d.extra_models ?? []).some((m) => m.model.toUpperCase() === model.toUpperCase());
export const allUnder = (d) => [...(d.models ?? []), ...(d.extra_models ?? [])];
