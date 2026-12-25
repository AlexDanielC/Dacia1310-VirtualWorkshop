"""Small numeric helpers: monotone splines and polyline resampling.

Everything here is pure numpy so it can be unit-tested outside Blender.
"""

from __future__ import annotations

import numpy as np


class Pchip:
    """Monotone piecewise cubic Hermite interpolant (Fritsch–Carlson).

    Keys may be given in any order; values outside the key range are clamped
    to the first/last value. Monotone pieces never overshoot, which keeps
    body lines from developing ripples between keyframes.
    """

    def __init__(self, keys: list[tuple[float, float]]):
        pts = sorted(keys)
        self.x = np.array([p[0] for p in pts], dtype=float)
        self.y = np.array([p[1] for p in pts], dtype=float)
        n = len(self.x)
        if n == 1:
            self.m = np.zeros(1)
            return
        h = np.diff(self.x)
        d = np.diff(self.y) / h
        m = np.zeros(n)
        m[0], m[-1] = d[0], d[-1]
        for i in range(1, n - 1):
            if d[i - 1] * d[i] <= 0:
                m[i] = 0.0
            else:
                w1 = 2 * h[i] + h[i - 1]
                w2 = h[i] + 2 * h[i - 1]
                m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        self.m = m

    def __call__(self, t):
        t = np.asarray(t, dtype=float)
        x, y, m = self.x, self.y, self.m
        if len(x) == 1:
            return np.full_like(t, y[0])
        tc = np.clip(t, x[0], x[-1])
        i = np.clip(np.searchsorted(x, tc) - 1, 0, len(x) - 2)
        h = x[i + 1] - x[i]
        s = (tc - x[i]) / h
        h00 = (1 + 2 * s) * (1 - s) ** 2
        h10 = s * (1 - s) ** 2
        h01 = s**2 * (3 - 2 * s)
        h11 = s**2 * (s - 1)
        return h00 * y[i] + h10 * h * m[i] + h01 * y[i + 1] + h11 * h * m[i + 1]


def catmull_rom(points: np.ndarray, samples_per_seg: int = 16) -> np.ndarray:
    """Dense centripetal Catmull–Rom polyline through 2D/3D control points."""
    p = np.asarray(points, dtype=float)
    if len(p) < 3:
        return p
    ext = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]

        def tj(ti, a, b):
            return ti + max(np.linalg.norm(b - a), 1e-9) ** 0.5

        t0 = 0.0
        t1 = tj(t0, p0, p1)
        t2 = tj(t1, p1, p2)
        t3 = tj(t2, p2, p3)
        for t in np.linspace(t1, t2, samples_per_seg, endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    out.append(p[-1])
    return np.array(out)


def resample(poly: np.ndarray, n: int) -> np.ndarray:
    """Resample a polyline to n points evenly spaced by arc length.

    A zero-length polyline returns n copies of its first point, which lets
    collapsed sections keep a fixed vertex count.
    """
    poly = np.asarray(poly, dtype=float)
    seg = np.linalg.norm(np.diff(poly, axis=0), axis=1)
    total = seg.sum()
    if total < 1e-9:
        return np.repeat(poly[:1], n, axis=0)
    cum = np.concatenate([[0], np.cumsum(seg)])
    targets = np.linspace(0, total, n)
    out = np.empty((n, poly.shape[1]))
    for k in range(poly.shape[1]):
        out[:, k] = np.interp(targets, cum, poly[:, k])
    return out


def smoothstep(e0: float, e1: float, x):
    t = np.clip((np.asarray(x, dtype=float) - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)
