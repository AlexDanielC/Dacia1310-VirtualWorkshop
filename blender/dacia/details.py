"""Exterior details: lamps, grille, emblem, bumpers, wheels, trim, badges.

Positions are REC (reconstructed from the camera-matched photographs) unless
noted. The configuration follows the user's reference photo: black plastic
bumpers, black grille and headlamp panel, four round headlamps, painted
13" steel wheels with three wheel nuts.
"""

from __future__ import annotations

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from . import params as P
from . import shell
from .meshing import material, new_object
from .shapes import (extrude_outline, frame_to_surface, lathe_mesh, rounded_rect, sweep,
                     text_mesh, transform_mesh)

# ---------------------------------------------------------------- materials


def mats():
    return {
        "plastic": material("plastic_black", (0.018, 0.018, 0.02, 1), roughness=0.55),
        "plastic_matte": material("plastic_black_matte", (0.025, 0.025, 0.027, 1), roughness=0.85),
        "chrome": material("chrome", (0.9, 0.9, 0.92, 1), metallic=1.0, roughness=0.06),
        "reflector": material("reflector", (0.95, 0.95, 0.95, 1), metallic=1.0, roughness=0.12),
        "lens_clear": material("lens_clear", (0.95, 0.97, 1.0, 0.3), roughness=0.03, alpha=0.3),
        "lens_amber": material("lens_amber", (1.0, 0.45, 0.02, 0.75), roughness=0.08, alpha=0.75),
        "lens_red": material("lens_red", (0.75, 0.02, 0.02, 0.8), roughness=0.08, alpha=0.8),
        "rubber": material("rubber_black", (0.015, 0.015, 0.015, 1), roughness=0.7),
        "tire": material("tire", (0.028, 0.028, 0.03, 1), roughness=0.9),
        "rim": material("steel_rim", (0.62, 0.63, 0.64, 1), metallic=0.85, roughness=0.32),
        "plate": material("plate_white", (0.9, 0.9, 0.88, 1), roughness=0.4),
        "plate_ink": material("plate_ink", (0.02, 0.02, 0.03, 1), roughness=0.4),
        "plate_blue": material("plate_blue", (0.02, 0.12, 0.6, 1), roughness=0.4),
        "grille_mesh": material("grille_back", (0.01, 0.01, 0.012, 1), roughness=0.9),
        "fabric": material("interior_fabric", (0.06, 0.055, 0.05, 1), roughness=0.95),
        "interior": material("interior_dark", (0.035, 0.035, 0.038, 1), roughness=0.75),
        "metal_dark": material("metal_dark", (0.12, 0.12, 0.12, 1), metallic=0.8, roughness=0.5),
        "paint": material("paint_body", (0.50, 0.62, 0.74, 1), roughness=0.25),
    }


def obj(name, me, mat_list, parent=None):
    o = new_object(name, me, parent=parent)
    for m in mat_list if isinstance(mat_list, (list, tuple)) else [mat_list]:
        o.data.materials.append(m)
    o.data.shade_smooth()
    return o


def flat(o, angle=35):
    """Mark hard edges above angle so boxes and slats keep crisp corners."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(angle)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim:
            e.smooth = False
    bm.to_mesh(me)
    bm.free()
    return o


# ---------------------------------------------------------------- body sampling


def side_point(x: float, z: float, side: int = 1):
    """Point on the body side at (x, z) and its outward normal (y ≥ 0 mirrored)."""
    def y_at(xx):
        pts, tags = shell.half_section(xx)
        sel = pts[(tags != shell.REGION_TOP)]
        # outer part only: from the sill upward
        i0 = int(np.argmin(np.abs(sel[:, 1] - float(P.sill_z(xx)))))
        s = sel[i0:]
        order = np.argsort(s[:, 1])
        return float(np.interp(z, s[order, 1], s[order, 0]))

    y = y_at(x)
    dx = 0.01
    dydx = (y_at(x + dx) - y_at(x - dx)) / (2 * dx)
    dz = 0.01
    pts, tags = shell.half_section(x)
    sel = pts[(tags != shell.REGION_TOP)]
    i0 = int(np.argmin(np.abs(sel[:, 1] - float(P.sill_z(x)))))
    s = sel[i0:]
    order = np.argsort(s[:, 1])
    dydz = (np.interp(z + dz, s[order, 1], s[order, 0]) - np.interp(z - dz, s[order, 1], s[order, 0])) / (2 * dz)
    n = Vector((-dydx, 1.0, -dydz)).normalized()
    if side < 0:
        return Vector((x, -y, z)), Vector((n.x, -n.y, n.z))
    return Vector((x, y, z)), n


def on_side(me, x, z, side, lift=0.0):
    """Orient a mesh built in local XY (front +Z) onto the body side."""
    p, n = side_point(x, z, side)
    m = Matrix.Translation(p + n * lift) @ frame_to_surface(n, (0, 0, 1))
    # local +X should run toward the front of the car on both sides
    t = Vector((1, 0, 0))
    local_x = (m.to_3x3() @ Vector((1, 0, 0)))
    if local_x.dot(t) < 0:
        m = m @ Matrix.Rotation(math.pi, 4, "Z")
    return transform_mesh(me, m)


# ---------------------------------------------------------------- wheels


def tire_profile():
    w, r_out, r_bead = P.TIRE_WIDTH, P.TIRE_DIAMETER / 2, P.RIM_DIAMETER / 2 + 0.004
    h = w / 2
    side = [(r_bead, -h + 0.012), (r_bead + 0.012, -h + 0.002), (0.215, -h - 0.004), (0.250, -h - 0.002),
            (0.272, -h + 0.006), (r_out - 0.010, -h + 0.016), (r_out - 0.002, -h + 0.026)]
    tread = []
    grooves = (-0.042, -0.014, 0.014, 0.042)
    hs = np.linspace(-h + 0.030, h - 0.030, 41)
    for hh in hs:
        g = any(abs(hh - c) < 0.0035 for c in grooves)
        tread.append((r_out - (0.007 if g else 0.0), hh))
    other = [(r, -hh) for r, hh in reversed(side)]
    return side + tread + other


def rim_profile():
    """Steel wheel, axial coordinate + = outboard. 13 x 4.5 J (REF), ET ≈ 0."""
    rf = P.RIM_DIAMETER / 2
    return [
        (rf + 0.010, -0.066), (rf + 0.012, -0.060), (rf, -0.056), (rf - 0.004, -0.030),
        (rf - 0.018, -0.012), (rf - 0.018, 0.020), (rf - 0.004, 0.040), (rf, 0.056),
        (rf + 0.012, 0.060), (rf + 0.012, 0.064), (rf + 0.004, 0.068),
        # visible dish (outboard face) curving in to the mounting face
        (rf - 0.006, 0.060), (0.140, 0.052), (0.115, 0.040), (0.098, 0.034),
        (0.090, 0.036), (0.078, 0.038), (0.046, 0.038), (0.040, 0.034), (0.034, 0.030),
    ]


def build_wheel(name: str, x: float, side: int, track: float, M):
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    root.location = (x, side * track / 2, P.WHEEL_Z)
    # local +Z of the lathe -> outward Y
    rot = Matrix.Rotation(-side * math.pi / 2, 4, "X")
    tire = obj(name + "_tire", transform_mesh(lathe_mesh("tire", tire_profile(), 120), rot), M["tire"], root)
    rim = obj(name + "_rim", transform_mesh(lathe_mesh("rim", rim_profile(), 96), rot), M["rim"], root)
    # eight ventilation slots in the dish
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        sl = extrude_outline("slot", rounded_rect(0.030, 0.016, 0.007, 3), 0.002)
        m = Matrix.Translation((0, 0, 0.0455)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0.118, 0, 0))
        transform_mesh(sl, rot @ m)
        obj(f"{name}_slot{k}", sl, M["grille_mesh"], root)
    # hub cap and three wheel nuts (PCD 130, REF)
    cap = lathe_mesh("cap", [(0.0, 0.058), (0.020, 0.057), (0.034, 0.052), (0.040, 0.045), (0.041, 0.038)], 48)
    obj(name + "_cap", transform_mesh(cap, rot), M["chrome"], root)
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        nut = lathe_mesh("nut", [(0.0, 0.052), (0.008, 0.052), (0.0105, 0.048), (0.0105, 0.038)], 6)
        m = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0.065, 0, 0))
        obj(f"{name}_nut{k}", transform_mesh(nut, rot @ m), M["chrome"], root)
    return root


# ---------------------------------------------------------------- front end

HL_Z = 0.675  # headlamp centre height (camera solve: 0.68–0.69)
HL_Y = (0.490, 0.655)  # inner / outer headlamp centres (front-photo measurement, perspective-corrected)
HL_R = 0.073  # 146 mm lamps


def facing_front(me, x, y, z):
    """Local +Z → +X (toward the front), local +Y → +Z."""
    m = Matrix.Translation((x, y, z)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return transform_mesh(me, m)


def facing_rear(me, x, y, z):
    m = Matrix.Translation((x, y, z)) @ Matrix(((0, 0, -1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return transform_mesh(me, m)


def build_front(M):
    xf = P.X_FACE_F
    panel = extrude_outline("hl_panel", rounded_rect(1.44, 0.19, 0.03), 0.018, bevel=0.004)
    flat(obj("headlamp_panel", facing_front(panel, xf - 0.004, 0, 0.678), M["plastic"]))

    for side in (1, -1):
        for k, yy in enumerate(HL_Y):
            nm = f"headlamp_{'l' if side > 0 else 'r'}{'i' if k == 0 else 'o'}"
            bezel = lathe_mesh("bezel", [(HL_R - 0.002, 0.004), (HL_R + 0.004, 0.012), (HL_R + 0.012, 0.016),
                                         (HL_R + 0.016, 0.012), (HL_R + 0.017, 0.0)], 64)
            obj(nm + "_bezel", facing_front(bezel, xf + 0.012, side * yy, HL_Z), M["plastic"])
            refl = lathe_mesh("refl", [(0.012, -0.040), (0.03, -0.034), (0.05, -0.020), (0.068, -0.002),
                                       (HL_R, 0.004)], 64)
            obj(nm + "_reflector", facing_front(refl, xf + 0.012, side * yy, HL_Z), M["reflector"])
            bulb = lathe_mesh("bulb", [(0.0, -0.005), (0.006, -0.010), (0.009, -0.022), (0.006, -0.032)], 24)
            obj(nm + "_bulb", facing_front(bulb, xf + 0.012, side * yy, HL_Z), M["chrome"])
            lens = lathe_mesh("lens", [(0.0, 0.024), (0.03, 0.022), (0.055, 0.016), (HL_R - 0.004, 0.008),
                                       (HL_R, 0.004)], 64)
            obj(nm + "_lens", facing_front(lens, xf + 0.012, side * yy, HL_Z), M["lens_clear"])

    # grille: frame, five slats, dark backing, emblem
    gw, gh = 0.74, 0.18
    frame_outer = rounded_rect(gw, gh, 0.012)
    fr = extrude_outline("grille_frame", frame_outer, 0.028, bevel=0.003)
    flat(obj("grille_frame_back", facing_front(fr, xf + 0.004, 0, 0.678), M["grille_mesh"]))
    border = sweep("grille_border", [(0.0, -0.007), (0.014, -0.006), (0.016, 0.0), (0.014, 0.006), (0.0, 0.007)],
                   [(0.0, x, z) for x, z in rounded_rect(gw - 0.012, gh - 0.012, 0.01)], closed_path=True,
                   up=(1, 0, 0))
    transform_mesh(border, Matrix.Translation((xf + 0.030, 0, 0.678)))
    flat(obj("grille_border", border, M["plastic"]))
    for i in range(5):
        zz = 0.678 - gh / 2 + 0.024 + i * (gh - 0.048) / 4
        slat = extrude_outline("slat", rounded_rect(gw - 0.03, 0.016, 0.004), 0.02)
        m = Matrix.Translation((xf + 0.022, 0, zz)) @ Matrix.Rotation(math.radians(-12), 4, "Y")
        transform_mesh(slat, m @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        flat(obj(f"grille_slat{i}", slat, M["plastic"]))
    build_emblem(M, xf + 0.046, 0.0, 0.712)

    # front bumper (black plastic, ~1984+), wraps to the front wheel arches
    build_bumper(M, front=True)
    # indicators set into the bumper: amber outer, clear inner
    for side in (1, -1):
        for nm, y0, y1, mat in (("amber", 0.60, 0.70, "lens_amber"), ("clear", 0.50, 0.60, "lens_clear")):
            lamp = extrude_outline("ind", rounded_rect(y1 - y0, 0.042, 0.006), 0.012, bevel=0.003)
            obj(f"indicator_f{'l' if side > 0 else 'r'}_{nm}",
                facing_front(lamp, P.X_BUMPER_F - 0.012, side * (y0 + y1) / 2, 0.503), M[mat])
    for side in (1, -1):
        guard = extrude_outline("guard", rounded_rect(0.065, 0.125, 0.012), 0.035, bevel=0.006)
        flat(obj(f"bumper_guard_f{'l' if side > 0 else 'r'}", facing_front(guard, P.X_BUMPER_F - 0.010,
                                                                              side * 0.405, 0.492),
                 M["plastic_matte"]))
    build_plate(M, "plate_front", P.X_BUMPER_F + 0.004, 0.497, front=True)


def build_emblem(M, x, y, z):
    """1980s Dacia shield: chrome border, black field, chrome lettering."""
    w, h = 0.050, 0.060
    shield = [(-w / 2, h / 2), (w / 2, h / 2), (w / 2, -0.004), (w * 0.28, -h * 0.30), (0.0, -h / 2),
              (-w * 0.28, -h * 0.30), (-w / 2, -0.004)]
    from .panels import rounded as round_poly

    shield = round_poly(shield, 0.004, 3)
    rim = extrude_outline("emblem_rim", shield, 0.006, bevel=0.0015)
    obj("emblem_front", facing_front(rim, x, y, z), M["chrome"])
    inner = [(px * 0.82, py * 0.82 - 0.001) for px, py in shield]
    field = extrude_outline("emblem_field", inner, 0.007)
    obj("emblem_front_field", facing_front(field, x, y, z), M["plastic"])
    txt = text_mesh("emblem_text", "DACIA", 0.0105, 0.0012)
    obj("emblem_front_text", facing_front(txt, x + 0.007, y, z + 0.016), M["chrome"])


def bumper_path(front: bool):
    xf = (P.X_FACE_F + 0.004) if front else (P.X_FACE_R - 0.004)
    sgn = 1 if front else -1
    r = 0.14
    yc = 0.80 - r
    pts = []
    x_end = 1.66 if front else -1.96
    # left side running toward the face, corner arc, across, corner arc, right side
    for t in np.linspace(0, 1, 6):
        pts.append((x_end + (xf - sgn * r - x_end) * t, 0.815, 0))
    for a in np.linspace(0, math.pi / 2, 10)[1:]:
        pts.append((xf - sgn * r + sgn * r * math.sin(a), yc + r * math.cos(a), 0))
    for yy in np.linspace(yc, -yc, 25)[1:-1]:
        pts.append((xf, yy, 0))
    for a in np.linspace(math.pi / 2, 0, 10)[:-1]:
        pts.append((xf - sgn * r + sgn * r * math.sin(a), -yc - r * math.cos(a), 0))
    for t in np.linspace(1, 0, 6):
        pts.append((x_end + (xf - sgn * r - x_end) * t, -0.815, 0))
    if not front:
        pts = pts[::-1]
    return pts


def build_bumper(M, front: bool):
    h = 0.130
    prof = [(0.0, -h / 2), (0.022, -h / 2 + 0.004), (0.040, -h / 2 + 0.018), (0.050, -0.012),
            (0.052, 0.020), (0.046, h / 2 - 0.012), (0.030, h / 2 - 0.002), (0.0, h / 2)]
    zc = 0.490 if front else 0.462
    path = [(x, y, zc) for x, y, _ in bumper_path(front)]
    # the sweep normal points into the body for these paths: mirror the profile
    prof = [(-u, v) for u, v in prof][::-1]
    me = sweep("bumper", prof, path, up=(0, 0, 1))
    o = obj("bumper_front" if front else "bumper_rear", me, M["plastic_matte"])
    # rubber insert strip along the face
    strip = sweep("bumper_strip", [(-0.051, 0.010), (-0.058, 0.008), (-0.060, 0.0), (-0.058, -0.008),
                                   (-0.051, -0.010)], path, up=(0, 0, 1))
    obj(("bumper_front" if front else "bumper_rear") + "_strip", strip, M["rubber"])
    return o


def build_plate(M, name, x, z, front=True):
    w, h = 0.520, 0.110
    base = extrude_outline(name, rounded_rect(w, h, 0.006), 0.002)
    fn = facing_front if front else facing_rear
    obj(name, fn(base, x, 0.0, z), M["plate"])
    band = extrude_outline(name + "_eu", rounded_rect(0.042, h - 0.008, 0.004), 0.0025)
    obj(name + "_band", fn(band, x, (-1 if front else 1) * (-w / 2 + 0.025), z), M["plate_blue"])
    txt = text_mesh(name + "_text", "B 1310 VW", 0.072, 0.0015)
    obj(name + "_text", fn(txt, x + (0.002 if front else -0.002), (1 if front else -1) * 0.012, z - 0.002),
        M["plate_ink"])


# ---------------------------------------------------------------- rear end


def build_rear(M):
    xr = P.X_FACE_R
    for side in (1, -1):
        s = "l" if side > 0 else "r"
        y0, y1 = 0.385, 0.755
        zc = 0.668
        housing = extrude_outline("tl_housing", rounded_rect(y1 - y0 + 0.016, 0.226, 0.012), 0.02, bevel=0.003)
        flat(obj(f"taillight_{s}_housing", facing_rear(housing, xr + 0.006, side * (y0 + y1) / 2, zc),
                 M["plastic"]))
        sections = [("reverse", y0, y0 + 0.13, zc + 0.052, 0.090, "lens_clear"),
                    ("indicator", y0 + 0.135, y1, zc + 0.052, 0.090, "lens_amber"),
                    ("stop", y0, y1, zc - 0.056, 0.098, "lens_red")]
        for nm, a, b, zz, hh, mat in sections:
            lens = extrude_outline("tl", rounded_rect(b - a - 0.006, hh, 0.006), 0.010, bevel=0.003)
            obj(f"taillight_{s}_{nm}", facing_rear(lens, xr - 0.012, side * (a + b) / 2, zz), M[mat])
            refl = extrude_outline("tlr", rounded_rect(b - a - 0.012, hh - 0.01, 0.004), 0.002)
            obj(f"taillight_{s}_{nm}_reflector", facing_rear(refl, xr - 0.004, side * (a + b) / 2, zz),
                M["reflector"])
    build_bumper(M, front=False)
    build_plate(M, "plate_rear", xr - 0.006, 0.640, front=False)
    cap = lathe_mesh("fuel_cap", [(0.0, 0.012), (0.03, 0.011), (0.038, 0.007), (0.040, 0.0)], 40)
    obj("fuel_cap", facing_rear(cap, xr - 0.002, -0.330, 0.640), M["plastic"])
    # black trailing-edge strip on the trunk lid
    zr = float(P.deck_z(xr))
    strip = []
    for yy in np.linspace(-0.705, 0.705, 50):
        strip.append((xr + 0.020, yy, zr - 0.012))
    prof = [(-0.004, -0.040), (0.010, -0.036), (0.018, -0.010), (0.016, 0.010), (0.004, 0.018), (-0.012, 0.016)]
    me = sweep("trunk_spoiler", prof, strip, up=(0, 0, 1))
    obj("trunk_lip", me, M["plastic"])
    badge = text_mesh("badge_rear", "DACIA 1310", 0.032, 0.002, align="CENTER")
    obj("badge_rear", facing_rear(badge, xr - 0.002, 0.50, 0.828), M["chrome"])
    pipe = lathe_mesh("exhaust", [(0.021, 0.0), (0.021, 0.42), (0.019, 0.42), (0.019, 0.0)], 24)
    m = Matrix.Translation((xr + 0.30, 0.52, 0.270)) @ Matrix.Rotation(-math.pi / 2, 4, "Y")
    obj("exhaust_tailpipe", transform_mesh(pipe, m), M["metal_dark"])


# ---------------------------------------------------------------- side trim


def build_side(M):
    from .panels import X_B, X_DOOR_R

    for side in (1, -1):
        s = "l" if side > 0 else "r"
        rep = extrude_outline("rep", rounded_rect(0.072, 0.030, 0.006), 0.008, bevel=0.002)
        obj(f"side_repeater_{s}", on_side(rep, 1.735, 0.610, side), M["lens_amber"])
        refl = extrude_outline("refl", rounded_rect(0.085, 0.034, 0.006), 0.007, bevel=0.002)
        obj(f"side_reflector_{s}", on_side(refl, -2.10, 0.640, side), M["lens_red"])
        for nm, xc in (("door_fl" if side > 0 else "door_fr", X_B + 0.115),
                       ("door_rl" if side > 0 else "door_rr", X_DOOR_R + 0.120)):
            bar = sweep("handle", [(0.0, -0.011), (0.012, -0.010), (0.018, 0.0), (0.012, 0.010), (0.0, 0.011)],
                        [(xc - 0.065 + 0.13 * t, 0, 0) for t in np.linspace(0, 1, 12)], up=(0, 0, 1))
            p, n = side_point(xc, 0.878, side)
            yaw = math.atan2(n.y, n.x)
            m = Matrix.Translation((0, p.y, p.z)) @ Matrix.Rotation(yaw - side * math.pi / 2, 4, "Z")
            bar.transform(Matrix.Translation((-xc, 0, 0)))
            bar.transform(m)
            bar.transform(Matrix.Translation((xc, 0, 0)))
            bar.update()
            obj(f"{nm}_handle", bar, M["chrome"])
        # C-pillar vent
        vent = extrude_outline("vent", rounded_rect(0.165, 0.050, 0.006), 0.006, bevel=0.002)
        xv, zv = -1.205, 1.095
        yb, zb, yt, zt = shell.corner(xv)
        t = (zv - zb) / max(zt - zb, 1e-6)
        yv = yb + (yt - yb) * t
        nrm = Vector((0, 1.0, (yb - yt) / max(zt - zb, 1e-6))).normalized()
        nrm = Vector((nrm.x, side * nrm.y, nrm.z))
        m = Matrix.Translation((xv, side * (yv + 0.002), zv)) @ frame_to_surface(nrm, (0, 0, 1))
        if (m.to_3x3() @ Vector((1, 0, 0))).x < 0:
            m = m @ Matrix.Rotation(math.pi, 4, "Z")
        obj(f"c_pillar_vent_{s}", transform_mesh(vent, m), M["plastic"])
        build_mirror(M, side)


def build_mirror(M, side):
    s = "l" if side > 0 else "r"
    p, n = side_point(0.700, 0.880, side)
    base = extrude_outline("mbase", rounded_rect(0.05, 0.03, 0.008), 0.012, bevel=0.003)
    m = Matrix.Translation(p) @ frame_to_surface(n, (0, 0, 1))
    obj(f"mirror_{s}_base", transform_mesh(base, m), M["plastic"])
    arm = sweep("marm", [(-0.008, -0.006), (0.008, -0.006), (0.008, 0.006), (-0.008, 0.006)],
                [p + n * 0.01, p + n * 0.045 + Vector((0, 0, 0.025)), p + n * 0.07 + Vector((-0.01, 0, 0.035))],
                up=(1, 0, 0))
    obj(f"mirror_{s}_arm", arm, M["plastic"])
    head = extrude_outline("mhead", rounded_rect(0.125, 0.082, 0.025, 5), 0.05, bevel=0.01)
    c = p + n * 0.085 + Vector((-0.02, 0, 0.055))
    m = Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Rotation(math.pi / 2, 4, "Z")
    m = Matrix.Translation(c) @ Matrix(((0, 0, -1, 0), (1 * side, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))).inverted()
    head2 = extrude_outline("mhead", rounded_rect(0.125, 0.082, 0.025, 5), 0.045, bevel=0.01)
    # head faces rearward: local +Z -> -X, local +X -> outward
    rot = Matrix(((0, 0, -1, 0), (side * 1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    transform_mesh(head2, Matrix.Translation(c) @ Matrix(((0, 0, 1, 0), (0, side, 0, 0), (1, 0, 0, 0),
                                                           (0, 0, 0, 1))) @ Matrix.Translation((0, 0, -0.045)))
    ho = obj(f"mirror_{s}_head", head2, M["plastic"])
    glass = extrude_outline("mglass", rounded_rect(0.11, 0.068, 0.02, 5), 0.002)
    transform_mesh(glass, Matrix.Translation(c) @ Matrix(((0, 0, 1, 0), (0, side, 0, 0), (1, 0, 0, 0),
                                                           (0, 0, 0, 1))) @ Matrix.Translation((0, 0, -0.0475)))
    obj(f"mirror_{s}_glass", glass, M["reflector"])
    del head, ho


# ---------------------------------------------------------------- windshield furniture


def build_cowl(M):
    x0 = P.X_COWL + 0.02
    z0 = float(P.deck_z(x0)) + 0.004
    vent = extrude_outline("cowl_vent", rounded_rect(1.10, 0.035, 0.008), 0.004)
    transform_mesh(vent, Matrix.Translation((x0 + 0.02, 0, z0)) @ Matrix.Rotation(math.pi / 2, 4, "Z"))
    obj("cowl_vent", vent, M["plastic"])
    # wipers parked along the windshield base (left-hand drive sweep)
    for k, ypiv in enumerate((0.36, -0.22)):
        pts = []
        for t in np.linspace(0, 1, 16):
            yy = ypiv - 0.44 * t + 0.0
            xx = P.X_COWL - 0.03 - 0.03 * t
            zz = shell.top_centre_z(xx) + 0.012
            pts.append((xx, yy, zz))
        blade = sweep("wiper", [(-0.004, -0.004), (0.004, -0.004), (0.004, 0.006), (-0.004, 0.006)], pts,
                      up=(0, 0, 1))
        obj(f"wiper_{k}", blade, M["plastic"])
        piv = lathe_mesh("wpiv", [(0.0, 0.016), (0.010, 0.014), (0.012, 0.0)], 24)
        transform_mesh(piv, Matrix.Translation((P.X_COWL - 0.02, ypiv, shell.top_centre_z(P.X_COWL - 0.02))))
        obj(f"wiper_{k}_pivot", piv, M["plastic"])


# ---------------------------------------------------------------- provisional cabin


def build_cabin(M):
    """Provisional cabin (didactic, marked as such in the catalogue)."""
    def box(name, c, size, mat, r=0.02):
        me = extrude_outline(name, rounded_rect(size[0], size[1], r, 4), size[2], bevel=min(r, size[2] / 3))
        transform_mesh(me, Matrix.Translation((c[0], c[1], c[2] - size[2] / 2)))
        return obj(name, me, M[mat])

    box("dashboard", (0.66, 0.0, 0.86), (0.30, 1.40, 0.16), "interior", 0.05)
    box("floor_carpet", (-0.30, 0.0, 0.335), (2.1, 1.40, 0.01), "interior", 0.01)
    for side in (1, -1):
        y = side * 0.36
        box(f"seat_f{'l' if side > 0 else 'r'}_cushion", (0.05, y, 0.52), (0.48, 0.48, 0.12), "fabric", 0.05)
        back = extrude_outline("sb", rounded_rect(0.12, 0.48, 0.05, 4), 0.56, bevel=0.04)
        transform_mesh(back, Matrix.Translation((-0.20, y, 0.52)) @ Matrix.Rotation(math.radians(-14), 4, "Y"))
        obj(f"seat_f{'l' if side > 0 else 'r'}_back", back, M["fabric"])
    box("seat_rear_cushion", (-0.80, 0.0, 0.50), (0.46, 1.30, 0.13), "fabric", 0.05)
    back = extrude_outline("rb", rounded_rect(0.12, 1.30, 0.05, 4), 0.50, bevel=0.04)
    transform_mesh(back, Matrix.Translation((-1.05, 0, 0.50)) @ Matrix.Rotation(math.radians(-18), 4, "Y"))
    obj("seat_rear_back", back, M["fabric"])
    sw = lathe_mesh("steering", [(0.185, 0.0), (0.195, 0.008), (0.205, 0.0), (0.195, -0.008), (0.185, 0.0)], 64)
    transform_mesh(sw, Matrix.Translation((0.42, 0.36, 0.86)) @ Matrix.Rotation(math.radians(-62), 4, "Y"))
    obj("steering_wheel", sw, M["plastic"])
    hub = lathe_mesh("hub", [(0.0, 0.02), (0.06, 0.018), (0.07, 0.0)], 32)
    transform_mesh(hub, Matrix.Translation((0.42, 0.36, 0.86)) @ Matrix.Rotation(math.radians(-62), 4, "Y"))
    obj("steering_wheel_hub", hub, M["plastic"])


def build_details():
    M = mats()
    for x, t in ((P.X_AXLE_F, P.TRACK_F), (P.X_AXLE_R, P.TRACK_R)):
        for side in (1, -1):
            build_wheel(f"wheel_{'f' if x > 0 else 'r'}{'l' if side > 0 else 'r'}", x, side, t, M)
    build_front(M)
    build_rear(M)
    build_side(M)
    build_cowl(M)
    build_cabin(M)
