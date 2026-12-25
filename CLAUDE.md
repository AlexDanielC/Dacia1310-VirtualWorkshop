# CLAUDE.md

Guidance for Claude Code in this repository.

## Project

Dacia 1310 — Virtual Workshop: photorealistic, educational 3D app about the Dacia 1310 saloon
(1984–1991). The UI is in Romanian; code and comments are in English. The owner communicates in Romanian.

## Commands

- `npm run dev` — app at http://localhost:5173
- `npm run model` — regenerate `public/models/dacia1310.glb` (Blender 5.3, headless)
- `npm run desktop` — portable exe at `portable/Dacia1310.exe` (stable path, the owner always opens this file)
- `npm test` / `npm run test:e2e` / `npm run lint` / `npm run typecheck`
- `npm run captures` — standard 1920×1080 frames into `docs/captures/v<version>/`

## Rules

- Never invent technical data: cable routes, tolerances, tool sizes, torques, wiring colours, pinouts.
  Every part has an accuracy status (documentat / reconstituit / didactic / neverificat).
- Never commit personal material (owner photos, videos, costs, inventory, restoration journal) or
  copyrighted photos. Only freely licensed references, listed in `reference/commons/SOURCES.md`.
- Never overwrite captures of released versions.
- Part ids in `app/data/catalog.ts` must match `blender/export.py` (a unit test checks this).
- After a change, test only what changed and what it can affect. The full suite runs when the
  owner ends the session ("atât pe azi").
- Push, tag and release only after the owner has tested and approved the version.
- Don't mix unrelated changes in a commit.
