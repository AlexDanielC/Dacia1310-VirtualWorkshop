"""Solve a pinhole camera for a reference photo from known 3D points.

The car frame matches blender/dacia/params.py: metres, X forward, Y left,
Z up, origin on the ground halfway between the axles.

Input is a JSON file:
{
  "image": "reference/commons/<file>.jpg",
  "size": [W, H],
  "points": [ {"name": "...", "px": [u, v], "xyz": [x, y, z]}, ... ],
  "unknowns": {"<name>": initial_value}      # optional shared scalars
}
A coordinate may be a string naming an unknown (e.g. "zh"), so features
whose height is not documented are solved together with the camera.

Output: camera position, Euler rotation (Blender XYZ), focal length in
pixels and in mm for a 36 mm sensor width, plus per-point residuals.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation


def project(params, pts_world, size, pp=(0.0, 0.0)):
    cx, cy = size[0] / 2 + pp[0], size[1] / 2 + pp[1]
    pos, rvec, f = params[:3], params[3:6], params[6]
    R = Rotation.from_rotvec(rvec).as_matrix()  # camera → world
    pc = (pts_world - pos) @ R  # world → camera
    z = -pc[:, 2]
    return np.stack([cx + f * pc[:, 0] / z, cy - f * pc[:, 1] / z], axis=1)


def look_rotvec(pos, target):
    fwd = np.asarray(target) - np.asarray(pos)
    fwd /= np.linalg.norm(fwd)
    right = np.cross(fwd, [0, 0, 1.0])
    right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    R = np.stack([right, up, -fwd], axis=1)
    return Rotation.from_matrix(R).as_rotvec()


def solve(cfg: dict) -> dict:
    size = cfg["size"]
    names = list(cfg.get("unknowns", {}))
    init_u = [cfg["unknowns"][n] for n in names]

    def world(u):
        rows = []
        for p in cfg["points"]:
            rows.append([u[names.index(c)] if isinstance(c, str) else c for c in p["xyz"]])
        return np.array(rows, dtype=float)

    obs = np.array([p["px"] for p in cfg["points"]], dtype=float)
    pos0 = np.array(cfg.get("initial_position", [4.0, -5.0, 1.2]))
    free_pp = bool(cfg.get("free_principal", False))
    npp = 2 if free_pp else 0
    x0 = np.concatenate([pos0, look_rotvec(pos0, [0, 0, 0.6]), [size[0] * 1.2], np.zeros(npp), init_u])

    def resid(x):
        pp = x[7:9] if free_pp else (0.0, 0.0)
        r = (project(x[:7], world(x[7 + npp:]), size, pp) - obs).ravel()
        if free_pp:  # weak prior keeps the principal point near the centre
            r = np.concatenate([r, x[7:9] / 400.0])
        return r

    res = least_squares(resid, x0, loss="soft_l1", f_scale=8.0)
    x = res.x
    R = Rotation.from_rotvec(x[3:6])
    err = resid(x)[: 2 * len(obs)].reshape(-1, 2)
    pp = x[7:9].tolist() if free_pp else [0.0, 0.0]
    return {
        "position": x[:3].round(4).tolist(),
        "rotation_euler_xyz_deg": R.as_euler("xyz", degrees=True).round(3).tolist(),
        "rotvec": x[3:6].tolist(),
        "focal_px": round(float(x[6]), 1),
        "lens_mm_36": round(float(x[6]) * 36 / size[0], 2),
        "principal_offset_px": [round(v, 1) for v in pp],
        "unknowns": {n: round(float(v), 4) for n, v in zip(names, x[7 + npp:])},
        "rms_px": round(float(np.sqrt((err**2).sum(1).mean())), 2),
        "residuals": {p["name"]: err[i].round(1).tolist() for i, p in enumerate(cfg["points"])},
    }


def backproject(cam: dict, size, px, plane: str, value: float) -> np.ndarray:
    """Intersect the viewing ray through pixel px with an axis plane (x/y/z = value)."""
    off = cam.get("principal_offset_px", [0.0, 0.0])
    cx, cy = size[0] / 2 + off[0], size[1] / 2 + off[1]
    R = Rotation.from_rotvec(cam["rotvec"]).as_matrix()
    d_cam = np.array([(px[0] - cx) / cam["focal_px"], -(px[1] - cy) / cam["focal_px"], -1.0])
    d = R @ d_cam
    o = np.array(cam["position"])
    k = "xyz".index(plane)
    t = (value - o[k]) / d[k]
    return o + t * d


if __name__ == "__main__":
    src = Path(sys.argv[1])
    cfg = json.loads(src.read_text(encoding="utf-8"))
    out = solve(cfg)
    out["image"], out["size"] = cfg["image"], cfg["size"]
    src.with_suffix(".solved.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps({k: out[k] for k in ("position", "focal_px", "lens_mm_36", "rms_px", "principal_offset_px", "unknowns")}, indent=2))
    for q in cfg.get("measure", []):
        p = backproject(out, cfg["size"], q["px"], q["plane"], q["value"])
        print(f"{q['name']:<28} -> x={p[0]: .3f}  y={p[1]: .3f}  z={p[2]: .3f}")
