# Renegade map builder

Build a test map from a spec file. Uses the verified tools in `..\renegade-tools\`.

Run: `node build-map.mjs <spec.json>`

Run the active offline builder and QA tests from the repository root:

```powershell
node tools/renegade-builder/run-tests.mjs
```

Recursive test discovery also finds the preserved test source in `flat-map-originals-20261203`, where its original relative imports have no matching files.

Spec fields:
- `name`: level name. The mix file and the internal names must match (e.g. `C&C_TestSpawn`).
- `source`: folder with the source level files and `manifest.json` (e.g. `..\map-system\newmap\C&C_TestSpawn`).
- `work`: folder for this build's intermediate files.
- `terrain`: `{ "png", "zmin", "zmax", "texture" }` for a heightmap, or `null` to keep the source terrain.
- `spawners`: `[{ "node", "x", "y", "z" }]` absolute positions. Node IDs come from `game-data\catalog\lvl-spawner-placements.csv`.
- `buildings`: `[{ "node", "x", "y", "z" }]` absolute positions (optional).
- `mix`: output `.mix` path.

Limits: creates no new records (only moves existing spawners and buildings). Terrain height is only trusted after the flat-ground test passes in game.
