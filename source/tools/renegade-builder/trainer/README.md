# Training the local builder (8 Dec 2026)

1. `node train.mjs maps=3` makes up requests, the Mac's model builds each (PC does the building). Result: trainer/REPORT.md, trainer/runs/.
2. Read trainer/questions.md; write answers into jobs/01-build.job.md under "Answers to earlier questions".
3. `node selffix.mjs` lets the model try to repair still-refused designs in a copy. Proposals: trainer/proposals/*.md.
4. A person or Claude reads a proposal, then `node selffix.mjs apply <id>`, adds the FIX-LOG line and recipe.
5. `node guide.mjs review`, then `node guide.mjs done <job> <n> "where it went"` for fixes now in the scripts.

Nothing here installs a map in the game.

## Tags
Everything the local AI makes is tagged new. `node tags.mjs page` gives drawings with Use / Don't use; paste its line with `node tags.mjs say "..."`. Only "use" ones turn up in random maps; "no" ones can never be used; `node tags.mjs remove` moves them to rejected/.

- After `selffix.mjs apply <id>` also run `node --test idea.test.mjs` (8 Dec: an accepted fix broke it; it writes files, so the sandbox cannot run it).
