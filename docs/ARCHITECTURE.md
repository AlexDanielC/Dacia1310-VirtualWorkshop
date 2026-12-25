# Architecture

```
blender/            Python scripts that generate the car (run headless in Blender 5.3)
  dacia/params.py     documented and measured dimensions, shape keyframes
  dacia/shell.py      lofted body shell from transverse sections
  dacia/panels.py     seams, gaps, wheel arches, glass with seals → separate panels
  dacia/details.py    lamps, grille, emblem, bumpers, wheels, mirrors, provisional cabin
  export.py           groups objects per catalogue part, hinge pivots, Draco glTF export
  preview.py          quick Workbench renders
  match_render.py     render from a solved photo camera, blended with the photo
tools/
  fetch_reference.py  downloads freely licensed Commons photos and writes SOURCES.md
  camera_match.py     pinhole camera solver for reference photos
  build-model.mjs     npm run model → public/models/dacia1310.glb
  copy-portable.mjs   copies the release exe to portable/Dacia1310.exe
app/                TypeScript + Three.js front end (Vite)
  main.ts             application wiring: selection, actions, undo, views, keys
  core/Viewer.ts      renderer, camera, orbit controls, WASD, post-processing, captures
  core/Environments.ts studio / workshop / technical environments (HDRI or procedural lighting)
  core/Workshop.ts     the modelled workshop room (simple shapes, no photographs)
  core/CarModel.ts    loads the glTF, physical materials, parts, hinges, X-ray, modes
  core/materials.ts   Blender material names → MeshPhysicalMaterial
  core/views.ts       preset views and the solved photo cameras
  core/Dimensions.ts  documented dimension lines
  core/ContactShadow.ts soft ground shadow
  core/search.ts      Romanian search (diacritics-insensitive, aliases)
  core/capture.ts     captures: Tauri command on desktop, download in the browser
  data/catalog.ts     component catalogue: texts, aliases, status, openings, sources
  ui/                 tree, part card, help, DOM helpers
src-tauri/          Tauri 2 shell (Rust): bundles the web app, saves captures
tests/unit          Vitest: search, catalogue ↔ model consistency
tests/e2e           Playwright: app behaviour and the standard version captures
docs/               requirements, plan, fidelity, captures per version
```

## Data flow

1. `npm run model` runs `blender/export.py`. The script builds the car, groups objects
   under one empty per catalogue id and places opening panels' empties on their
   hinge axes. The result is exported as `public/models/dacia1310.glb`, about 1 MB
   with Draco compression.
2. The app loads the GLB, replaces each Blender material (by name) with a physically
   based material and indexes the parts by their `part` extra.
3. The catalogue (`app/data/catalog.ts`) is the single source for names, texts and
   accuracy status. A unit test checks that it matches the exported parts one to one.

## Coordinate frames

- Blender: x forward, y to the car's left, z up, origin at mid-wheelbase on the ground.
- three.js (after glTF Y-up conversion): x forward, y up, z to the car's right.
- Hinges rotate the part node about the axis given in the catalogue, in the three.js frame.

## Rendering

- `WebGLRenderer` with Khronos PBR Neutral tone mapping, image-based lighting from
  CC0 HDRIs and a 4× MSAA HalfFloat composer: render → outline (selection) →
  bloom (on only while lamps are lit) → output.
- Frames are drawn only when something changes: camera motion, tweens, hinge animation.
- Contact shadow: depth from below, blurred, refreshed only when the car changes.

## Desktop shell

Tauri 2 embeds the built `dist/` into a single `Dacia1310.exe`. The exe makes no
network requests (strict CSP). Its only native command, `save_capture`, writes PNG
bytes to `Capturi/v<major.minor>/` next to the exe and never overwrites an existing file.
