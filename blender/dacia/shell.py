"""Body shell surface: lofted from transverse sections along X.

Each half-section runs from the bottom centre line to the top centre line in
three segments with fixed vertex counts:

  LOWER  floor → sill → body side → shoulder → glass base / deck edge
  SIDE   glass base → roof side (side glass and pillars; collapses to zero
         length ahead of the windshield and behind the backlight)
  TOP    roof side → centre line (roof, windshield, backlight, hood, trunk)

Because the counts never change, the grid stays a clean quad lattice and
features such as the A-pillar appear naturally as the SIDE/TOP corner.
The front face and the rear panel are closed with rounded end caps.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from . import params as P
from .curves import catmull_rom, resample, smoothstep

N_LOWER = 64
N_SIDE = 26
N_TOP = 44
REGION_LOWER, REGION_SIDE, REGION_TOP = 0, 1, 2


@dataclass
class Station:
    x: float
    inset: float  # end-cap inset (0 on the main body)
    cap: int  # 0 main body, +1 front cap, -1 rear cap


def top_centre_z(x: float) -> float:
    """Centre-line height of the uppermost surface at station x."""
    if x >= P.X_COWL:
        return float(P.deck_z(x))
    if x >= P.X_WS_TOP:
        t = (P.X_COWL - x) / (P.X_COWL - P.X_WS_TOP)
        z0, z1 = float(P.deck_z(P.X_COWL)), float(P.roof_z(P.X_WS_TOP))
        return z0 + (z1 - z0) * t + 0.030 * 4 * t * (1 - t) * (1 - 0.35 * t)
    if x >= P.X_BL_TOP:
        return float(P.roof_z(x))
    if x >= P.X_BL_BASE:
        t = (P.X_BL_TOP - x) / (P.X_BL_TOP - P.X_BL_BASE)
        z0, z1 = float(P.roof_z(P.X_BL_TOP)), float(P.deck_z(P.X_BL_BASE))
        return z0 + (z1 - z0) * t + 0.028 * 4 * t * (1 - t)
    return float(P.deck_z(x))


def glasshouse_crown(x: float) -> float:
    """Height of the top centre line above the roof-side corner."""
    ws = smoothstep(P.X_WS_TOP - 0.05, P.X_WS_TOP + 0.10, x)
    bl = smoothstep(P.X_BL_TOP + 0.05, P.X_BL_TOP - 0.10, x)
    return float(P.ROOF_CROWN + (P.WS_CROWN - P.ROOF_CROWN) * ws + (P.BL_CROWN - P.ROOF_CROWN) * bl)


TUMBLEHOME = 0.27  # inward run of the side glass per metre of height


def corner(x: float) -> tuple[float, float, float, float]:
    """Return (glass-base y, glass-base z, roof-side y, roof-side z)."""
    zb = float(P.belt_z(x)) + 0.006
    yb = min(float(P.gh_base_y(x)), float(P.side_y(x)) - 0.045)
    zc = top_centre_z(x)
    in_gh = P.X_BL_BASE < x < P.X_COWL
    if in_gh:
        zt = max(zb, zc - glasshouse_crown(x))
    else:
        zt = zb
    h = zt - zb
    yt = max(float(P.gh_top_y(x)), yb - h * TUMBLEHOME) if h > 1e-6 else yb
    return yb, zb, yt, zt


HOOD_DOME_H = 0.009  # REC: raised centre strip of the bonnet, visible in both reference photos
HOOD_DOME_HALF = 0.095


def hood_dome(x: float, y: np.ndarray) -> np.ndarray:
    """Height added by the stamped centre bulge of the hood (zero outside the hood)."""
    fx = smoothstep(P.X_COWL + 0.03, P.X_COWL + 0.12, x) * smoothstep(P.X_FACE_F - 0.010, P.X_FACE_F - 0.070, x)
    if fx <= 0:
        return np.zeros_like(y)
    fy = smoothstep(HOOD_DOME_HALF + 0.022, HOOD_DOME_HALF - 0.012, np.abs(y))
    return HOOD_DOME_H * fx * fy


def half_section(x: float) -> tuple[np.ndarray, np.ndarray]:
    """Half-section points (y ≥ 0) and their region tags, bottom → top."""
    ys = float(P.side_y(x))
    zs = float(P.sill_z(x))
    zm = float(P.side_mid_z(x))
    yb, zb, yt, zt = corner(x)
    zbelt = zb - 0.006
    zf = zs - 0.035  # floor follows the sill, so it rises under the overhangs

    lower_ctrl = np.array([
        (0.0, zf),
        (ys * 0.45, zf),
        (ys - 0.13, zf + 0.002),
        (ys - 0.040, zs),
        (ys - 0.010, zs + 0.055),
        (ys, zm),
        (ys - 0.005, zbelt - 0.075),
        (ys - 0.014, zbelt - 0.022),
        (ys - 0.030, zbelt - 0.002),
        (yb, zb),
    ])
    lower = resample(catmull_rom(lower_ctrl, 24), N_LOWER)

    side = resample(np.array([(yb, zb), (yt, zt)]), N_SIDE)

    zc = top_centre_z(x)
    crown = zc - zt
    # Cosine spacing packs vertices toward the roof edge, where curvature is highest.
    u = 1 - np.cos(np.linspace(0, np.pi / 2, N_TOP))
    u = u[::-1]  # 1 at the edge → 0 at the centre
    y_top = yt * u
    edge = smoothstep(0.55, 1.0, u)
    z_top = zc - crown * (u**2 * (1 - 0.35 * edge) + 0.35 * edge * u**6)
    z_top = z_top + hood_dome(x, y_top)
    top = np.stack([y_top, z_top], axis=1)

    pts = np.vstack([lower, side[1:], top[1:]])
    tags = np.array(
        [REGION_LOWER] * N_LOWER + [REGION_SIDE] * (N_SIDE - 1) + [REGION_TOP] * (N_TOP - 1)
    )
    return pts, tags


def stations(spacing: float = 0.012) -> list[Station]:
    rf, rr = P.END_RADIUS_F, P.END_RADIUS_R
    x0, x1 = P.X_FACE_R + rr, P.X_FACE_F - rf
    main = np.linspace(x0, x1, int(round((x1 - x0) / spacing)) + 1)
    out: list[Station] = []
    # rear cap: face then fillet
    for d in np.linspace(0.95, rr, 7)[:-1]:
        out.append(Station(P.X_FACE_R, d, -1))
    for th in np.linspace(np.pi / 2, 0, 10)[:-1]:
        out.append(Station(x0 - rr * np.sin(th), rr * (1 - np.cos(th)), -1))
    out += [Station(float(x), 0.0, 0) for x in main]
    for th in np.linspace(0, np.pi / 2, 10)[1:]:
        out.append(Station(x1 + rf * np.sin(th), rf * (1 - np.cos(th)), 1))
    for d in np.linspace(rf, 0.95, 7)[1:]:
        out.append(Station(P.X_FACE_F, d, 1))
    return out


def apply_inset(pts: np.ndarray, d: float) -> np.ndarray:
    """Pull a half-section toward its centre to round off an end cap."""
    if d <= 0:
        return pts
    y, z = pts[:, 0], pts[:, 1]
    hy = max(y.max(), 1e-6)
    zc = 0.5 * (z.min() + z.max())
    hz = max(0.5 * (z.max() - z.min()), 1e-6)
    ky = max(0.0, 1 - d / hy)
    kz = max(0.0, 1 - d / hz)
    return np.stack([y * ky, zc + (z - zc) * kz], axis=1)


CAP_MAIN, CAP_FILLET_F, CAP_FACE_F, CAP_FILLET_R, CAP_FACE_R = 0, 1, 2, -1, -2


def row_codes(sts: list[Station]) -> list[int]:
    """Per face-row code (rows lie between station s and s+1)."""
    codes = []
    for s in range(len(sts) - 1):
        a, b = sts[s], sts[s + 1]
        if b.cap == 1:
            codes.append(CAP_FACE_F if b.inset > P.END_RADIUS_F + 1e-6 else CAP_FILLET_F)
        elif a.cap == -1:
            codes.append(CAP_FACE_R if a.inset > P.END_RADIUS_R + 1e-6 else CAP_FILLET_R)
        else:
            codes.append(CAP_MAIN)
    codes.append(CAP_MAIN)
    return codes


def build_grid(spacing: float = 0.012):
    """Return (vertices[S, R, 3], region tags[R], stations) for the closed shell.

    Each ring R runs around the full section: left half bottom→top, then the
    right half top→bottom, without repeating the centre-line points.
    """
    sts = stations(spacing)
    rings = []
    tags_ring = None
    for st in sts:
        # End caps reuse the section at the start of the fillet so the cap is planar.
        xs = st.x
        if st.cap == 1:
            xs = min(st.x, P.X_FACE_F - P.END_RADIUS_F)
        elif st.cap == -1:
            xs = max(st.x, P.X_FACE_R + P.END_RADIUS_R)
        pts, tags = half_section(xs)
        pts = apply_inset(pts, st.inset)
        left = np.column_stack([np.full(len(pts), st.x), pts[:, 0], pts[:, 1]])
        right = left[-2:0:-1].copy()
        right[:, 1] *= -1
        rings.append(np.vstack([left, right]))
        if tags_ring is None:
            tags_ring = np.concatenate([tags, tags[-2:0:-1]])
    return np.array(rings), tags_ring, sts
