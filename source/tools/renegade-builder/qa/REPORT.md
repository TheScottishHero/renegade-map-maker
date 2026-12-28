# CX-16 QA batch runner

From the project root, start an unattended batch with:

```powershell
powershell -ExecutionPolicy Bypass -File tools/renegade-builder/qa/run-batch.ps1 -Count 10 -Seed 20261203
```

The runner creates disposable `mb-qa-<n>` designs from the approved templates, then calls the CX-18 `autofix.mjs` loop for each map. Each map gets stage checks, a bounded fix budget, isolated candidates, rescoring and rollback/learning receipts from CX-18. The local Ollama endpoint may choose bounded terrain parameters; if unavailable or its response fails validation, a deterministic seeded chooser is used. `--Repeat` reuses the saved seed manifest. `--PrepareOnly` generates the batch and report without running builds.

The runner always passes `--no-visual`. It does not install maps, export releases, or launch the game. Results are written under `tools/map-system/out/cx16-qa/`. Generated QA designs use only the reserved `mb-` namespace.

## Checks

- `node --check tools/renegade-builder/qa/batch.mjs`
- `node --test tools/renegade-builder/qa/batch.test.mjs` — 2 passed.
- Two-map offline smoke, seed `20261203`, 0 fixes, 2-minute per-map budget: `mb-qa-1` (seed 72612059) scored 92.91 before/after; `mb-qa-2` (seed 3352045118) scored 90.55 before/after. Both CX-18 runs completed.
- Repeated the same two seeds from saved baseline designs; both runs completed with identical scores (92.91 and 90.55).
- The Ollama chooser was unavailable for this smoke, so the recorded chooser was `seeded local fallback`.

Visual QA was left off. A game process was already running during this work; no game was started or changed.
