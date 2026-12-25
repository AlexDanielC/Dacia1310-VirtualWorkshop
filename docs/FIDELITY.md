# Fidelity method

How the shape of the car is established, and how sure we are about each part of it.

## 1. Documented dimensions

| Dimension | Value | Source |
|---|---|---|
| Overall length | 4 348 mm | FIA homologation form A-5151 (1983), pp. 1–2 |
| Overall width | 1 636 mm | FIA A-5151 |
| Wheelbase | 2 441 mm | FIA A-5151 |

These are the only values shown as dimensions in the app (technical mode). They are
stored in `blender/dacia/params.py` and `app/data/catalog.ts` (`DIMENSIONS`).

## 2. Camera-calibrated photographs

Everything else (rooflines, belt line, panel seams, lamp positions) is measured from
freely licensed photographs in `reference/commons/` (authors and licences in
`SOURCES.md`).

1. **Annotate.** For a photo, `reference/camera/<name>.json` lists image points with
   known 3D positions: the rim ellipses of the two visible wheels (wheel centre from the
   documented wheelbase, rim radius 0.177 m, track) and optionally features with unknown
   coordinates (for example the headlamp centres).
2. **Solve.** `tools/camera_match.py` fits a pinhole camera (position, rotation, focal
   length) with `scipy.optimize.least_squares`, solving the unknown feature coordinates
   at the same time. The result is written to `<name>.solved.json`.
3. **Measure.** Image points of other features are back-projected onto known planes
   (the car's side plane, its centre plane) to read their 3D coordinates.
4. **Check.** `blender/match_render.py` renders the model from the solved camera and
   blends it with the photo. The app's **Compare** view does the same live, using the
   same camera values (`app/core/views.ts`).

| Photo | Residual (rms) | Equivalent focal length (35 mm) |
|---|---|---|
| 1986 TLX, front right | 19.5 px of 3840 | 47.6 mm |
| 1986 TLX, rear right | 23 px of 3840 | 59.4 mm |

At these distances 20 px is roughly 1–1.5 cm on the car, which is the confidence
level of reconstructed values.

## 3. Measured values (model frame: x forward from mid-wheelbase, y left, z up, metres)

| Feature | Measured | Used in model |
|---|---|---|
| Front door leading edge | x ≈ 0.84 | 0.845 |
| B-pillar gap | x ≈ −0.1 … −0.3 | −0.200 |
| Rear door trailing edge | x ≈ −0.95 … −1.16 | −1.060 (upper), −0.885 (lower, arch) |
| Windshield top corners | x ≈ 0.40–0.47, z ≈ 1.35–1.38 | top at x 0.500 (centre) |
| A-pillar base | x ≈ 0.83 | cowl at 0.900 |
| Backlight top / base | x ≈ −1.21…−1.24 / −1.59…−1.61 | −1.200 / −1.570 |
| Rear body corner | x ≈ −2.26 | −2.2725 (face) |
| Hood front corner | x ≈ 1.93–1.95, z ≈ 0.79 | 1.9555, 0.797 |
| Headlamp centres | x ≈ 1.97–1.99, z ≈ 0.68–0.69 | z 0.675 |
| Visible sill bottom | z ≈ 0.34–0.38 | 0.31–0.40 |
| Roof | z ≈ 1.44 | 1.440 |

All of the above are **reconstructed**. Each catalogue entry carries its own status.

## 4. Known limits (v0.1)

- Far-side silhouettes in the photos still bulge 1–2 cm beyond the model in places.
  This is within the calibration error.
- Hinge axes and opening angles are reconstructed. No documented values have been found yet.
- The cabin, engine bay and underbody are placeholders (status *didactic*) until their
  milestones (v0.2–v0.4).
- The licence plate text is fictional on purpose.
