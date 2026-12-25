"""Door interiors (trim panels) and winding windows.

Trim layout follows the owner's reference photos of a 1310 front door (kept
locally, not in the repo): black upper capping, beige-brown cloth insert,
black inner handle housing at the front top, black pull bar that drops
diagonally into a horizontal armrest, black window crank on a round rosette.
Front doors are REC from those photos; the rear doors reuse the layout and are
didactic (no photo of a rear door trim yet).

Windows: the door glass on these cars is curved, so it winds down along an arc.
The planar pane here does the same by turning about an axis parallel to X: it
starts leaning inward with the glasshouse and ends upright inside the door,
between the outer skin and the trim. The axis and the travel are computed from
the geometry and stored on the part node for the app (didactic: the real
regulator travel is not documented).
"""

from __future__ import annotations

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from . import params as P
from . import shell
from .curves import catmull_rom
from .meshing import mesh_from, new_object
from .panels import ARCH_LIP, X_B, X_DOOR_F, X_DOOR_R, Z_DOOR_BOTTOM, zbelt_of
from .shapes import extrude_outline, frame_to_surface, lathe_mesh, rounded_rect, sweep, transform_mesh

EDGE = 0.010  # trim inset from the door outline
INSET_BACK = 0.080  # trim back face, just inside the door's rim
INSET = {"cap": 0.120, "cloth": 0.113, "kick": 0.117}  # trim front faces, from the outer skin
CAP_H = 0.115  # black capping under the beltline
KICK_H = 0.070  # black strip along the bottom
CLEAR = 0.004  # minimum gap of the lowered pane to the skin and to the trim

# door id -> (front door?, side)
DOORS = {"fl": (True, 1), "fr": (True, -1), "rl": (False, 1), "rr": (False, -1)}


_TABLE = None


def _skin_table():
    """Half-width of the body side on an (x, z) grid over the doors, built once."""
    global _TABLE
    if _TABLE is None:
        xs = np.arange(-1.20, 0.92, 0.01)
        zs = np.linspace(0.30, 1.05, 151)
        Y = np.empty((len(xs), len(zs)))
        for i, x in enumerate(xs):
            pts, tags = shell.half_section(float(x))
            sel = pts[tags != shell.REGION_TOP]
            i0 = int(np.argmin(np.abs(sel[:, 1] - float(P.sill_z(float(x))))))
            s = sel[i0:]
            order = np.argsort(s[:, 1])
            Y[i] = np.interp(zs, s[order, 1], s[order, 0])
        _TABLE = (xs, zs, Y)
    return _TABLE


def _skin_y(x: float, z: float) -> float:
    xs, zs, Y = _skin_table()
    fx = (x - xs[0]) / (xs[1] - xs[0])
    fz = (z - zs[0]) / (zs[1] - zs[0])
    i = int(np.clip(math.floor(fx), 0, len(xs) - 2))
    j = int(np.clip(math.floor(fz), 0, len(zs) - 2))
    tx, tz = fx - i, fz - j
    return float((Y[i, j] * (1 - tx) + Y[i + 1, j] * tx) * (1 - tz) + (Y[i, j + 1] * (1 - tx) + Y[i + 1, j + 1] * tx) * tz)


def skin(x: float, z: float, side: int):
    """Point on the outer skin at (x, z) and its outward normal (same contract as details.side_point)."""
    y = _skin_y(x, z)
    h = 0.01
    dydx = (_skin_y(x + h, z) - _skin_y(x - h, z)) / (2 * h)
    dydz = (_skin_y(x, z + h) - _skin_y(x, z - h)) / (2 * h)
    n = Vector((-dydx, 1.0, -dydz)).normalized()
    if side < 0:
        return Vector((x, -y, z)), Vector((n.x, -n.y, n.z))
    return Vector((x, y, z)), n


def arch_x(z: float) -> float:
    """Forward edge of the rear door's arch cut at height z (rear doors only)."""
    R = P.ARCH_R_R + ARCH_LIP
    dz = z - P.ARCH_Z
    if abs(dz) >= R:
        return -10.0
    return P.X_AXLE_R + math.sqrt(R * R - dz * dz)


def door_x_range(front: bool, z: float) -> tuple[float, float]:
    """(front edge x, rear edge x) of the door at height z."""
    if front:
        xa = X_DOOR_F - 0.012 * (z - Z_DOOR_BOTTOM) / (1.9 - Z_DOOR_BOTTOM)
        return xa, X_B
    return X_B, max(X_DOOR_R, arch_x(z))


def trim_xz(front: bool, u: float, v: float, zlo, zhi) -> tuple[float, float]:
    """Door-normalised (u: 0 front → 1 rear, v: 0 bottom → 1 top) → (x, z) on the trim."""
    xm = sum(door_x_range(front, 0.65)) / 2
    z = zlo(xm) + (zhi(xm) - zlo(xm)) * v
    for _ in range(3):
        xa, xb = door_x_range(front, z)
        x = (xa - EDGE) + ((xb + EDGE) - (xa - EDGE)) * u
        z = zlo(x) + (zhi(x) - zlo(x)) * v
    return x, z


def z_top(x):
    return zbelt_of(x) - 0.010


def z_bottom(_x):
    return Z_DOOR_BOTTOM + EDGE + 0.006


def inboard(x: float, z: float, side: int) -> tuple[Vector, Vector]:
    """Skin point and the horizontal inboard direction there.

    Offsets are taken horizontally, not along the surface normal: near the beltline the
    skin turns sharply inward and a normal offset would fold the trim over itself."""
    p, n = skin(x, z, side)
    h = Vector((n.x, n.y, 0.0)).normalized()
    return p, -h


def trim_point(x: float, z: float, side: int, inset: float) -> tuple[Vector, Vector]:
    """Point on the trim surface `inset` inboard of the skin, and the facing direction."""
    p, d = inboard(x, z, side)
    return p + d * inset, d


def slab(name, front, side, zlo, zhi, inset_front, nu=26, nv=6):
    """Closed trim slab between two heights, from INSET_BACK to inset_front."""
    rows_f, rows_b = [], []
    for j in range(nv + 1):
        rf, rb = [], []
        for i in range(nu + 1):
            x, z = trim_xz(front, i / nu, j / nv, zlo, zhi)
            p, d = inboard(x, z, side)
            rf.append(tuple(p + d * inset_front))
            rb.append(tuple(p + d * INSET_BACK))
        rows_f.append(rf)
        rows_b.append(rb)
    W = nu + 1
    verts = [v for r in rows_f for v in r] + [v for r in rows_b for v in r]
    off = len(verts) // 2
    faces = []
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i
            faces.append((a, b, c, d))
            faces.append((off + d, off + c, off + b, off + a))
    ring = [(0, i) for i in range(nu)] + [(j, nu) for j in range(nv)] + \
           [(nv, i) for i in range(nu, 0, -1)] + [(j, 0) for j in range(nv, 0, -1)]
    for k in range(len(ring)):
        j0, i0 = ring[k]
        j1, i1 = ring[(k + 1) % len(ring)]
        a, b = j0 * W + i0, j1 * W + i1
        faces.append((b, a, off + a, off + b))
    me = mesh_from(name, verts, faces)
    o = new_object(name, me)
    return closed(o)


def closed(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    if all(len(e.link_faces) == 2 for e in bm.edges):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def on_trim(me, front, side, u, dz, lift, inset):
    """Place a mesh built in local XY (+Z toward the cabin) on the trim at (u, belt − dz)."""
    x, _ = trim_xz(front, u, 0.5, z_bottom, z_top)
    z = zbelt_of(x) - dz
    p, n = trim_point(x, z, side, inset)
    m = Matrix.Translation(p + n * lift) @ frame_to_surface(n, (0, 0, 1))
    if (m.to_3x3() @ Vector((1, 0, 0))).x < 0:  # local +X toward the front on both sides
        m = m @ Matrix.Rotation(math.pi, 4, "Z")
    return transform_mesh(me, m), m


def build_trim(key: str, M) -> None:
    front, side = DOORS[key]
    nm = f"trim_{key}"
    cap0 = lambda x: zbelt_of(x) - CAP_H  # noqa: E731
    kick1 = lambda x: Z_DOOR_BOTTOM + EDGE + 0.006 + KICK_H  # noqa: E731
    for part, lo, hi, mat in (("cap", cap0, z_top, "interior"), ("cloth", kick1, cap0, "fabric"),
                              ("kick", z_bottom, kick1, "interior")):
        o = slab(f"{nm}_{part}", front, side, lo, hi, INSET[part])
        o.data.materials.append(M[mat])
        o.data.shade_smooth()

    cloth = INSET["cloth"]
    # pull bar dropping into the armrest
    ctrl = np.array([(0.30, 0.088), (0.36, 0.125), (0.46, 0.205), (0.56, 0.250), (0.68, 0.260), (0.95, 0.260)])
    pts = catmull_rom(ctrl, 10)
    path = []
    for u, dz in pts:
        x, _ = trim_xz(front, float(u), 0.5, z_bottom, z_top)
        z = zbelt_of(x) - float(dz)
        p, n = trim_point(x, z, side, cloth + 0.024)
        path.append(tuple(p))
    prof = rounded_rect(0.036, 0.034, 0.010, 3)
    bar = sweep(f"{nm}_armrest", prof, path, up=(0, -side, 0), closed_profile=True)
    closed(new_object(f"{nm}_armrest", bar)).data.materials.append(M["interior"])

    # inner handle: recessed black housing with a lever
    housing = extrude_outline("housing", rounded_rect(0.130, 0.052, 0.010, 3), 0.012, bevel=0.003)
    me, _ = on_trim(housing, front, side, 0.17, 0.070, -0.002, INSET["cap"])
    o = new_object(f"{nm}_handle_housing", me)
    o.data.materials.append(M["interior"])
    recess = extrude_outline("recess", rounded_rect(0.112, 0.036, 0.007, 3), 0.002)
    me, _ = on_trim(recess, front, side, 0.17, 0.070, 0.0105, INSET["cap"])
    new_object(f"{nm}_handle_recess", me).data.materials.append(M["grille_mesh"])
    lever = extrude_outline("lever", rounded_rect(0.060, 0.014, 0.005, 3), 0.012, bevel=0.003)
    me, _ = on_trim(lever, front, side, 0.165, 0.068, 0.010, INSET["cap"])
    new_object(f"{nm}_handle_lever", me).data.materials.append(M["interior"])

    # window crank: fixed rosette on the trim, turning arm with a knob (own node, origin on the axle)
    rosette = lathe_mesh("rosette", [(0.033, 0.0), (0.031, 0.004), (0.022, 0.009), (0.0, 0.010)], 32)
    me, _ = on_trim(rosette, front, side, 0.22, 0.235, 0.0, cloth)
    new_object(f"{nm}_crank_rosette", me).data.materials.append(M["interior"])
    arm = extrude_outline("arm", [(x - 0.012, y) for x, y in rounded_rect(0.100, 0.020, 0.009, 4)], 0.010,
                          bevel=0.003)
    transform_mesh(arm, Matrix.Translation((0.038, 0, 0.012)))
    hub = lathe_mesh("hub", [(0.014, 0.010), (0.012, 0.023), (0.0, 0.024)], 24)
    knob = lathe_mesh("knob", [(0.009, 0.022), (0.012, 0.040), (0.010, 0.058), (0.0, 0.060)], 24)
    transform_mesh(knob, Matrix.Translation((0.080, 0, 0)))
    bm = bmesh.new()
    for part in (arm, hub, knob):
        bm.from_mesh(part)
    crank_me = bpy.data.meshes.new(f"{nm}_crank")
    bm.to_mesh(crank_me)
    bm.free()
    _, m = on_trim(bpy.data.meshes.new("tmp"), front, side, 0.22, 0.235, 0.0, cloth)
    crank = new_object(f"{nm}_crank", crank_me)
    crank.matrix_world = m  # origin on the crank axle, local +Z toward the cabin
    crank.data.materials.append(M["interior"])
    crank.data.shade_smooth()


# ---------------------------------------------------------------- windows


def rotate_yz(co: Vector, c: Vector, a: float) -> Vector:
    y, z = co.y - c.y, co.z - c.z
    ca, sa = math.cos(a), math.sin(a)
    return Vector((co.x, c.y + y * ca - z * sa, c.z + y * sa + z * ca))


# share of the pane a rear window winds down (manual p. 164: "numai până la jumătate")
REAR_WINDOW_SHARE = 0.5


def window_motion(key: str) -> dict | None:
    """Pivot and angle that wind the pane down inside the door, checked against skin and trim."""
    front, side = DOORS[key]
    o = bpy.data.objects.get(f"window_{key}")
    if o is None:
        print(f"WARN window_{key} missing")
        return None
    verts = [o.matrix_world @ v.co for v in o.data.vertices]
    xm = (X_DOOR_F + X_B) / 2 if front else (X_B + X_DOOR_R) / 2 + 0.1
    yb, zb, yt, zt = shell.corner(xm)
    B = Vector((xm, side * yb, zb))
    lean = math.atan2(abs(yb - yt), zt - zb)  # inward lean of the glass
    # full travel: the top of the pane drops just below the beltline everywhere
    L_full = max(v.z - zbelt_of(v.x) for v in verts) + 0.012
    # End pose: upright, halfway between the skin and the trim. The pivot is the centre of
    # the rotation taking the pane's belt point B there while turning it upright.
    zf = zb - L_full
    y_end = _skin_y(xm, zb - L_full / 2) - (CLEAR + INSET["cloth"]) / 2
    a_full = -side * lean
    ca, sa = math.cos(a_full), math.sin(a_full)
    by, bz = B.y, B.z
    ty, tz = side * y_end - (by * ca - bz * sa), zf - (by * sa + bz * ca)  # (I − R)·C = B' − R·B
    m00, m01, m10, m11 = 1 - ca, sa, -sa, 1 - ca
    det = m00 * m11 - m01 * m10
    C = Vector((xm, (ty * m11 - m01 * tz) / det, (m00 * tz - m10 * ty) / det))

    def angle_for(L):
        return a_full * L / L_full

    def problems(L):
        a = angle_for(L)
        bad = []
        for v in verts:
            w = rotate_yz(v, C, a)
            if w.z > zbelt_of(w.x) - 0.005 or w.z < Z_DOOR_BOTTOM + 0.02:
                if w.z < Z_DOOR_BOTTOM + 0.02:
                    bad.append("bottom")
                continue
            inset = side * (_skin_y(w.x, w.z) * side - w.y)  # horizontal, like the trim offsets
            if inset < CLEAR:
                bad.append("skin")
            if inset > INSET["cloth"] - CLEAR:
                bad.append("trim")
            if not front and w.x < door_x_range(False, w.z)[1] + 0.015:
                bad.append("arch")
        return bad

    L = L_full
    if problems(L):
        if front:
            print(f"WARN window_{key}: lowered pane collides ({sorted(set(problems(L)))})")
        lo, hi = 0.0, L_full  # rear doors wind down only part way (wheel arch)
        for _ in range(24):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if not problems(mid) else (lo, mid)
        L = lo
    if not front:
        # Dacia 1300 repair manual (1975), p. 164: rear windows wind down only halfway
        L = min(L, REAR_WINDOW_SHARE * L_full)
    a = angle_for(L)
    return {"pivot": C, "angle": a, "travel": L, "full": L / L_full}


def build_doors(M) -> None:
    for key in DOORS:
        build_trim(key, M)


def window_extras() -> dict[str, dict]:
    """Motion data per window, for the part nodes (three.js frame: x, z, −y)."""
    out = {}
    for key in DOORS:
        mo = window_motion(key)
        if mo:
            c = mo["pivot"]
            out[key] = {"pivot": [c.x, c.z, -c.y], "angle_deg": math.degrees(mo["angle"]),
                        "fraction": round(mo["full"], 3)}
            print(f"INFO window_{key} travel {mo['travel']:.3f} m ({mo['full'] * 100:.0f}%), "
                  f"angle {math.degrees(mo['angle']):.1f} deg")
    return out
