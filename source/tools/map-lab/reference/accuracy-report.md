# Reference accuracy comparison

- Read 37 builder `mb-*.design.json` files and 172 map-system placement design files.
- Compared coverage against field definitions in `tools/map-lab/metrics.mjs`.

## Three largest gaps

1. **Model counts by family:** no numeric delta; reference placement counts and generated MIX placements are not decoded into comparable family totals.
2. **Base spacing:** no numeric delta; reference and generated base-centre coordinates are not indexed consistently.
3. **Lighting:** no numeric delta; reference lighting and normalized generated lighting values are unavailable.

Terrain texture name/count evidence is recorded in `textures.json`; surface subtype counts and linked lighting are still unknown. Numeric deviations are omitted where comparable observations do not exist.
