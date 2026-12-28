# Terrain classes

Recipes select a terrain class with `terrain`. The older `theme` field remains
accepted and is normalized to `terrain`. `terrain-classes.json` is the catalog;
unknown names fail with `unknown terrain: <name>` before design construction.

Each entry names its class, status, input design template, generator profile,
allowed texture layers and props (with a source for each), surface rules, and
prop placement rules. Snow and desert entries carry values transcribed from
the current generator/templates. The grass entry is **UNVERIFIED** and is based
on the completed usage index's green affinity evidence; its surface rules are
intentionally unset pending measurement.

The generator reads the selected entry and its template. Snow's base pad
coordinates and clear surface corridors are stored in the class entry and
copied into the design; desert base pads are also catalogued, while its road
and tunnel geometry is inherited from the Mesa Run template. Texture layers
are assigned from the selected entry. The fixture test changes the class's
ground texture in data and confirms the generated design reads it.

Adding an entry is sufficient for recipe parsing and for terrain data that
uses an existing template/profile combination. A new terrain-generation
algorithm still needs code support. `placementRules` and the allowed `props`
list are descriptive metadata today; the placement algorithms do not yet read
them as executable rule configuration.

## Still hard-coded

The profiles `snow-network` and `mesa-legacy` still select specialized
construction code in `map-recipe.mjs`. Snow tunnel networks, ramps, lookouts,
ridges, seeded prop behavior, tree correction, and snow-specific setting
remain code. Desert network compatibility and vehicle grounding/relocation
remain code. The JSON records allowed props and placement rules, but does not
yet drive placement selection or search geometry. Scoring gates and general
map construction are also outside the class catalog.

## Before trusting a class

Measure its source textures and props against real maps, confirm asset names
and model norms, define base pads/corridors/slope limits from measured geometry,
and check full-footprint grounding, structure/route clearance, mirroring,
travel and gameplay. Run multiple seeds through the generator and locked
scoring gates, inspect resulting designs, and perform the required game build
and play validation. A data entry or passing unit test alone is not terrain
validation. Grass has not been run and is not claimed to pass.
