# Map maker: local AI runbook

## Design check advisories (5 Dec 2026)

`design-check.mjs` prints four conservative geometry diagnostics as `WARN [advisory:...]`, not hard errors:

- `building-footprint-overlap`: the full stock-shell bounding rectangles can intersect even where the accepted build placed its buildings. This is a footprint estimate, not a measured collision in the packaged map.
- `airstrip-building-corridor`: the 12 m corridor is an estimate from the stock drop transform and design yaw. The map has no plane simulation check, so a hit is a review prompt, not a proven obstruction.
- `dressing-clearance`: prop/model bounds and route corridors are conservative estimates; no collision or route failure in the built map has been established by this design-only calculation.
- `building-footprint-flatness`: the full shell rectangle samples can include terrain outside the actual support pads. The diagnostic does not measure the placed shell's contact or the build's terrain flattening.

These checks were added after the already-built `mb-frost` design and report 22 errors against it, including the four classes above. Keep them visible as advisories until calibrated against package-level geometry. This does not waive any gameplay or build failure: run the build-folder checks and keep missing fields, map bounds, tunnel geometry and other untagged `ERROR` results as blockers. Do not edit `mb-frost` to silence these diagnostics.

Work from `tools/renegade-builder`. Edit recipes only. Never edit code, rules,
blocks or the kit. This slice writes JSON designs and a Markdown report; it
does not build, install or launch the game. Any later authorised installation
must use only `C&C_Peniswar.mix`.

1. Turn the prompt into `recipes/<name>.json`. Use a new lowercase slug for each
   request so earlier recipes, reports and designs remain intact.
2. Run `node map-maker.mjs menu`. Ask the user the questions for `ready` and
   `trial` options; explicitly label trials. Do not offer `not built` options
   as available. Unknown options and all `not built` option keys are refused.
3. Fill in a recipe like this (all omitted fields use these defaults):

   ```json
   {
     "name": "frost", "terrain": "snow", "symmetry": "mirrored",
     "hills": 0, "tunnels": "normal", "trees": "normal", "seed": 11,
     "options": { "backDoor": false, "extraTowers": false }
   }
   ```

   Terrain classes are defined in `terrain-classes.json`; `snow` and `desert` are currently supported. Legacy `theme` fields map to `terrain`. Snow surface pads/corridors and both terrain texture sets come from the class data; the snow network and desert template conversion still have specialized code. See `TERRAIN-CLASSES.md` for data sources and verification limits.
   Hills: 0–6 additional mirrored low roadside snow-pile pairs; existing gun/entrance hills stay.
   Tunnels: `few` retains the tank passage and walk-in cave; `normal` retains
   Frostfang's network; `many` adds a mirrored walk-in passage. Trees: `sparse`
   thins mirrored groves, `normal` preserves the stock recipe density, `dense`
   replaces bushes with pines within the 250-model budget. Integer seeds make
   grove and additional hill placements repeatable. Snow and mirrored symmetry
   are the only supported geometry and symmetry; desert uses the Mesa Run
   template. Other listed terrain classes are not generator-supported until
   their template and rules are implemented.
4. Run `node map-maker.mjs make recipes/<name>.json`. It checks 30 consecutive
   seeds starting at the recipe seed. `--seeds 3` is for a short validation run;
   accepted range is 1–30. It preserves existing outputs and refuses collisions.
5. Read `recipes/<name>.report.md`. Report gate failures and the best three
   passing seeds, scores and design paths (`designs/mb-<name>-1..3.design.json`).
   If every seed fails, exit status is 1, the report names the commonest failure,
   and no best design is written. Fix the recipe; never bypass a gate.

Each score part contributes up to 25 points: view distance from the fixed 12%
field visibility target, two separate 12 m surface corridors below 20 degrees,
60 m cover-square occupancy, and travel symmetry within 5%. Surface travel is
the shortest cardinal walk on a 4 m grid with edges sampled every metre; this
is a geometric estimate, not engine navigation or a harvester sign-off.
Hard gates include locked map rules, 250 models, closed terrain surfaces and the
existing walkable-hillside rule with its border, rock and entrance exceptions.
The back door cuts both rear cliffs and moves the north mini towers forward so
the rear route can reach the Barracks outside both 60 m tower radii. Extra
towers adds covered gun emplacements on existing walkable lookouts, retaining
at most two mini towers per side. Both options are trials awaiting play-test.

`extraObelisk` is a trial option: one extra GDI AGT and one extra Nod Obelisk,
at mirrored pads (-192,-48) and (192,-48). Each gets its own controller,
owner-linked scripts, shell, damage/interior package and terminal objects.
Requires the complete network design and editor-export build path (no `--under`
or `--enc-shells`). The source supports multiple instances; the installed game
still needs power, damage, destruction, purchase and victory tests. The stock
team HUD looks up only the first defence of a type.

Low piles use `terrain.network.snow_piles: [{c:[x,y],r:8,top:2,h:1.6}]`,
west half only. They mirror automatically, have a broad crest and a smooth
analytic slope at most 0.4, then pass through the existing walkable terrain
and lane protections. Their setting is an Alpine winter pass with ploughed
maintenance roads. Crouch cover and player traction require a game test.
See `DEFENCES-REPORT.md` for the separate test design and local build command.

Glacier feature trial: `recipes/glacier-trial.json` opts into `features.repairBays: "trial"`; omitted/default is off. This currently emits a design review record only, not playable repair buildings. It must not enter a build until stock texture payloads, building controller/zone wiring, full footprint, flatness, overlap and vehicle approach checks are implemented and verified. See `updateforclaude/research/glacier/HD-FEATURE-TRIALS.md`.
