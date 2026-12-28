# Map reference data

- `inventory.json`: names, source set, archive paths, byte sizes and terrain class.
- `maps/<name>.json`: per-map terrain files, texture names/counts and available structure hints.
- `summary.json`: combined summaries and coverage limits.
- `textures.json`: texture names and terrain-slot counts only; no pixels.
- `structures.json`: Glacier Flying silo/repair-pad investigation; null fields mean placement evidence is missing.
- `accuracy-report.md`: comparison coverage and the largest measurable gaps.
- `targets.json`: builder target slots; null means no defensible numeric value yet.

Builder: read inventory first, then the matching file under maps/. Treat null/status fields as unknown, never as zero. Use texture names/counts as evidence only. Do not turn structures into a recipe until transforms and nearby objects are measured.

Regenerate with `node tools/map-lab/reference-study.mjs`. The script reads local metadata and writes only into this folder.
