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
from .meshing import material, mesh_from, new_object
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
        "lens_flute": material("lens_flute", (0.95, 0.97, 1.0, 0.15), roughness=0.05, alpha=0.15),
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
#
# Layout measured on the near-orthographic front photo (Dacia_car.jpg, scaled by
# the documented-by-solve headlamp spacing) and checked against the calibrated
# TLX photo. All REC.

HL_Z = 0.675  # headlamp centre height (camera solve: 0.68–0.69)
HL_Y = (0.490, 0.655)  # inner / outer headlamp centres (front-photo measurement, perspective-corrected)
HL_R = 0.073  # 146 mm lamps
PANEL_Z0, PANEL_Z1 = 0.555, 0.775  # black headlamp / grille panel
PANEL_HALF = 0.740  # the panel covers the flat part of the front face
BUMPER_Z0, BUMPER_Z1 = 0.467, 0.555
BUMPER_DEPTH = 0.058
SPOILER_Z0 = 0.335  # lower edge of the front spoiler (REC)


def solid(o):
    """Make the normals of a closed mesh point outward (sweeps can come out inside-out)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if all(len(e.link_faces) == 2 for e in bm.edges):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def cut_lamp_holes(o, centres, r: float) -> None:
    """Exact boolean: round openings through a closed panel, along X, at (y, z) centres."""
    from .meshing import apply_modifiers

    cutters = []
    for y, z in centres:
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=r, radius2=r, depth=0.2)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(P.X_FACE_F, y, z))
        me = bpy.data.meshes.new("lamp_cutter")
        bm.to_mesh(me)
        bm.free()
        c = bpy.data.objects.new("lamp_cutter", me)
        bpy.context.scene.collection.objects.link(c)
        cutters.append(c)
        mod = o.modifiers.new("hole", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT"
        mod.object = c
    apply_modifiers(o)
    for c in cutters:
        bpy.data.objects.remove(c)


def open_body_behind_lamps(centres, r: float) -> None:
    """Remove the body's front-face skin inside the lamp bowls (it would hide the reflectors).

    The cut edge is jagged at mesh resolution but sits outside the bowl and behind the
    black panel, so it is never visible.
    """
    o = bpy.data.objects.get("front_panel")
    if o is None:
        print("WARN front_panel missing: lamp openings not cut")
        return
    bm = bmesh.new()
    bm.from_mesh(o.data)
    doomed = []
    for f in bm.faces:
        for y, z in centres:
            if all(v.co.x > P.X_FACE_F - 0.03 and math.hypot(v.co.y - y, v.co.z - z) < r for v in f.verts):
                doomed.append(f)
                break
    bmesh.ops.delete(bm, geom=doomed, context="FACES")
    bm.to_mesh(o.data)
    bm.free()


def facing_front(me, x, y, z):
    """Local +Z → +X (toward the front), local +Y → +Z."""
    m = Matrix.Translation((x, y, z)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return transform_mesh(me, m)


def facing_rear(me, x, y, z):
    m = Matrix.Translation((x, y, z)) @ Matrix(((0, 0, -1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return transform_mesh(me, m)


CHEEK_THICK = 0.011
CHEEK_CHAMFER = 0.080  # rise of the cheek's lower edge at its outer end (REC, front photos)


def cheek_mesh(xf: float, side: int):
    """Wrap-around end of the headlamp panel: a closed loft whose section shrinks from below."""
    r = P.END_RADIUS_F + 0.004
    xc, yc = xf - P.END_RADIUS_F, side * 0.742
    a0, a1 = math.radians(-8), math.radians(82)
    z_top = PANEL_Z1 - 0.010
    rings = []
    for a in np.linspace(a0, a1, 18):
        t = (a - a0) / (a1 - a0)
        s = t * t * (3 - 2 * t)
        z_bot = PANEL_Z0 + 0.010 + CHEEK_CHAMFER * s
        nx, ny = math.cos(a), side * math.sin(a)
        bx, by = xc + r * nx, yc + r * ny
        th = CHEEK_THICK
        prof = [(0.0, z_bot), (th - 0.003, z_bot), (th, z_bot + 0.004), (th, z_top - 0.004),
                (th - 0.003, z_top), (0.0, z_top)]
        rings.append([(bx + d * nx, by + d * ny, z) for d, z in prof])
    m = len(rings[0])
    verts = [v for ring in rings for v in ring]
    faces = []
    for i in range(len(rings) - 1):
        for k in range(m):
            k2 = (k + 1) % m
            faces.append((i * m + k, i * m + k2, (i + 1) * m + k2, (i + 1) * m + k))
    faces.append(tuple(range(m - 1, -1, -1)))
    faces.append(tuple((len(rings) - 1) * m + k for k in range(m)))
    return mesh_from("hl_cheek", verts, faces)


def build_front(M):
    xf = P.X_FACE_F
    zc = (PANEL_Z0 + PANEL_Z1) / 2
    # black panel carrying the four lamps and the grille
    panel = extrude_outline("hl_panel", rounded_rect(2 * PANEL_HALF, PANEL_Z1 - PANEL_Z0, 0.035), 0.016,
                            bevel=0.005)
    hp = obj("headlamp_panel", facing_front(panel, xf - 0.002, 0, zc), M["plastic"])
    lamp_centres = [(side * yy, HL_Z) for side in (1, -1) for yy in HL_Y]
    cut_lamp_holes(hp, lamp_centres, HL_R + 0.001)
    flat(hp)
    open_body_behind_lamps(lamp_centres, 0.080)
    # The panel wraps around the rounded front corners toward the fenders; its lower edge
    # rises along the wrap, giving the chamfered outer corner seen on the photos (REC).
    for side in (1, -1):
        cheek = cheek_mesh(xf, side)
        solid(flat(obj(f"headlamp_panel_cheek_{'l' if side > 0 else 'r'}", cheek, M["plastic"])))

    for side in (1, -1):
        for k, yy in enumerate(HL_Y):
            nm = f"headlamp_{'l' if side > 0 else 'r'}{'i' if k == 0 else 'o'}"
            # Lathe faces point along (angle × profile direction): the profiles below run so the
            # visible side faces forward (inside of the cup and bowl, front of bulb and lens).
            # deep cup around each lamp, as on the photos
            bezel = lathe_mesh("bezel", [(HL_R + 0.024, -0.002), (HL_R + 0.024, 0.006), (HL_R + 0.022, 0.017),
                                         (HL_R + 0.016, 0.020), (HL_R + 0.010, 0.016), (HL_R + 0.002, 0.004),
                                         (HL_R - 0.002, -0.010)], 64)
            obj(nm + "_bezel", facing_front(bezel, xf + 0.012, side * yy, HL_Z), M["plastic"])
            refl = lathe_mesh("refl", [(HL_R, 0.002), (0.066, -0.008), (0.05, -0.026), (0.03, -0.040),
                                       (0.012, -0.046)], 64)
            obj(nm + "_reflector", facing_front(refl, xf + 0.012, side * yy, HL_Z), M["reflector"])
            bulb = lathe_mesh("bulb", [(0.008, -0.034), (0.013, -0.020), (0.010, -0.006), (0.0, -0.002)], 24)
            obj(nm + "_bulb", facing_front(bulb, xf + 0.012, side * yy, HL_Z), M["chrome"])
            lens = lathe_mesh("lens", [(HL_R, 0.002), (HL_R - 0.004, 0.005), (0.055, 0.011), (0.03, 0.015),
                                       (0.0, 0.016)], 64)
            obj(nm + "_lens", facing_front(lens, xf + 0.012, side * yy, HL_Z), M["lens_clear"])
            # vertical flutes of the glass lens: thin ridges just behind the outer surface
            for j in range(-7, 8):
                yj = j * 0.0095
                hh = math.sqrt(max(HL_R**2 - yj**2, 0.0)) - 0.006
                if hh < 0.01:
                    continue
                rib = extrude_outline("flute", rounded_rect(0.0025, 2 * hh, 0.001, 2), 0.002)
                obj(f"{nm}_flute{j + 7}", facing_front(rib, xf + 0.024, side * yy + yj, HL_Z), M["lens_flute"])

    # grille: frame, dark backing, five thin horizontal slats (as on both front photos), emblem
    gw, gh = 0.770, 0.200
    gz = zc - 0.002
    back = extrude_outline("grille_back", rounded_rect(gw - 0.01, gh - 0.01, 0.010), 0.030)
    obj("grille_frame_back", facing_front(back, xf - 0.012, 0, gz), M["grille_mesh"])
    border = sweep("grille_border", [(0.0, -0.011), (0.020, -0.010), (0.024, 0.0), (0.020, 0.010), (0.0, 0.011)],
                   [(0.0, x, z) for x, z in rounded_rect(gw - 0.022, gh - 0.022, 0.012)], closed_path=True,
                   up=(1, 0, 0))
    transform_mesh(border, Matrix.Translation((xf + 0.010, 0, gz)))
    flat(obj("grille_border", border, M["plastic"]))
    n_bars = 5
    slot = (gh - 0.036) / (n_bars + 1)
    for i in range(n_bars):
        zz = gz - (gh - 0.036) / 2 + slot * (i + 1)
        bar = extrude_outline("bar", rounded_rect(gw - 0.040, 0.017, 0.005), 0.026, bevel=0.003)
        m = Matrix.Translation((xf - 0.004, 0, zz)) @ Matrix.Rotation(math.radians(-8), 4, "Y")
        transform_mesh(bar, m @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
        flat(obj(f"grille_slat{i}", bar, M["plastic"]))
    build_emblem(M, xf + 0.030, 0.0, gz + 0.012)

    build_bumper(M, front=True)
    xb = P.X_FACE_F + 0.003 + BUMPER_DEPTH  # bumper face
    zb = (BUMPER_Z0 + BUMPER_Z1) / 2
    # indicators set into the bumper, chrome-edged: amber outer, clear (side light) inner
    for side in (1, -1):
        s = "l" if side > 0 else "r"
        frame = extrude_outline("ind_frame", rounded_rect(0.158, 0.050, 0.006), 0.008, bevel=0.002)
        obj(f"indicator_f{s}_frame", facing_front(frame, xb - 0.004, side * 0.637, zb + 0.002), M["chrome"])
        for nm, y0, y1, mat in (("amber", 0.616, 0.712, "lens_amber"), ("clear", 0.562, 0.614, "lens_clear")):
            lamp = extrude_outline("ind", rounded_rect(y1 - y0 - 0.004, 0.040, 0.004), 0.012, bevel=0.002)
            obj(f"indicator_f{s}_{nm}", facing_front(lamp, xb - 0.004, side * (y0 + y1) / 2, zb + 0.002), M[mat])
            refl = extrude_outline("indr", rounded_rect(y1 - y0 - 0.010, 0.032, 0.003), 0.002)
            obj(f"indicator_f{s}_{nm}_reflector", facing_front(refl, xb - 0.002, side * (y0 + y1) / 2, zb + 0.002),
                M["reflector"])
    # horizontal rubber guards, hanging below the bumper
    for side in (1, -1):
        guard = extrude_outline("guard", rounded_rect(0.180, 0.078, 0.016), 0.042, bevel=0.008)
        solid(flat(obj(f"bumper_guard_f{'l' if side > 0 else 'r'}",
                       facing_front(guard, xb - 0.014, side * 0.436, 0.476), M["plastic_matte"])))
    # Black spoiler under the bumper, full width and wrapping round the corners to the wheel
    # arches; round air holes in the middle and slits at the ends (TLX photo, REC).
    path = [(x, y, 0.0) for x, y, _ in bumper_path(True, y_side=0.806, r=0.078)]
    sp_sec = [(0.0, SPOILER_Z0), (-0.012, SPOILER_Z0), (-0.022, SPOILER_Z0 + 0.012), (-0.026, BUMPER_Z0 + 0.004),
              (0.0, BUMPER_Z0 + 0.004)]
    solid(flat(obj("bumper_front_spoiler", sweep("spoiler", sp_sec, path, up=(0, 0, 1), closed_profile=True),
                   M["plastic_matte"])))
    xs = P.X_FACE_F + 0.003 + 0.025  # spoiler front face
    hole = [(0.013 * math.cos(a), 0.013 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
    for j, yy in enumerate(np.linspace(-0.27, 0.27, 7)):
        h = extrude_outline("shole", hole, 0.003)
        obj(f"bumper_front_spoiler_hole{j}", facing_front(h, xs - 0.001, float(yy), 0.372), M["grille_mesh"])
    for side in (1, -1):
        for j in range(3):
            sl = extrude_outline("sslot", rounded_rect(0.095, 0.010, 0.004), 0.003)
            obj(f"bumper_front_spoiler_slot{'l' if side > 0 else 'r'}{j}",
                facing_front(sl, xs - 0.001, side * 0.575, 0.430 - j * 0.020), M["grille_mesh"])
    build_plate(M, "plate_front", xb + 0.008, 0.452, front=True)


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


def bumper_path(front: bool, y_side: float = 0.803, r: float = 0.075):
    """Plan-view path of a bumper's back face: along the body side, around the corner, across."""
    xf = (P.X_FACE_F + 0.003) if front else (P.X_FACE_R - 0.003)
    sgn = 1 if front else -1
    yc = y_side - r
    pts = []
    x_end = 1.66 if front else -1.96
    for t in np.linspace(0, 1, 6):
        pts.append((x_end + (xf - sgn * r - x_end) * t, y_side, 0))
    for a in np.linspace(0, math.pi / 2, 12)[1:]:
        pts.append((xf - sgn * r + sgn * r * math.sin(a), yc + r * math.cos(a), 0))
    for yy in np.linspace(yc, -yc, 25)[1:-1]:
        pts.append((xf, yy, 0))
    for a in np.linspace(math.pi / 2, 0, 12)[:-1]:
        pts.append((xf - sgn * r + sgn * r * math.sin(a), -yc - r * math.cos(a), 0))
    for t in np.linspace(1, 0, 6):
        pts.append((x_end + (xf - sgn * r - x_end) * t, -y_side, 0))
    if not front:
        pts = pts[::-1]
    return pts


def build_bumper(M, front: bool):
    """Black bumper with a bright insert band (TLX trim), built as a closed solid."""
    if front:
        z0, z1 = BUMPER_Z0, BUMPER_Z1
    else:
        z0, z1 = 0.405, 0.535
    h, d = z1 - z0, BUMPER_DEPTH
    zc = (z0 + z1) / 2
    path = [(x, y, zc) for x, y, _ in bumper_path(front)]
    # Section: u = outward distance from the body (sweep normal points into the body for
    # these paths, so outward is -u), v = height. Closed: back face rests on the body.
    sec = [(0.0, -h / 2), (d * 0.55, -h / 2), (d * 0.90, -h / 2 + 0.010), (d, -h / 2 + 0.024),
           (d, h / 2 - 0.016), (d * 0.85, h / 2 - 0.002), (d * 0.30, h / 2), (0.0, h / 2)]
    sec = [(-u, v) for u, v in sec]
    name = "bumper_front" if front else "bumper_rear"
    o = solid(obj(name, sweep("bumper", sec, path, up=(0, 0, 1), closed_profile=True), M["plastic_matte"]))
    band = [(-(d - 0.004), 0.002), (-(d + 0.003), 0.004), (-(d + 0.004), 0.020), (-(d + 0.003), 0.036),
            (-(d - 0.004), 0.038)]
    band = [(u, v - h / 2 + 0.028 + (0.0 if front else 0.012)) for u, v in band]
    obj(name + "_strip", sweep("bumper_band", band, path, up=(0, 0, 1), closed_profile=True), M["chrome"])
    solid(bpy.data.objects[name + "_strip"])
    return o


def build_plate(M, name, x, z, front=True):
    w, h = 0.520, 0.110
    base = extrude_outline(name, rounded_rect(w, h, 0.006), 0.002)
    fn = facing_front if front else facing_rear
    obj(name, fn(base, x, 0.0, z), M["plate"])
    # 1980s plates: black on white, no EU band. The text is fictional on purpose.
    edge = sweep(name + "_edge", [(0.0, -0.002), (0.003, -0.002), (0.003, 0.002), (0.0, 0.002)],
                 [(0.0, a, b) for a, b in rounded_rect(w - 0.010, h - 0.010, 0.004)], closed_path=True,
                 up=(1, 0, 0), closed_profile=True)
    transform_mesh(edge, Matrix.Translation((x + (0.002 if front else -0.002), 0.0, z)))
    obj(name + "_border", edge, M["plate_ink"])
    txt = text_mesh(name + "_text", "B 1310 VW", 0.072, 0.0015)
    obj(name + "_text", fn(txt, x + (0.002 if front else -0.002), 0.0, z - 0.002), M["plate_ink"])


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
            bar = sweep("handle", [(0.0, -0.014), (0.010, -0.013), (0.020, -0.004), (0.020, 0.006),
                                   (0.012, 0.013), (0.0, 0.014)],
                        [(xc - 0.078 + 0.156 * t, 0, 0) for t in np.linspace(0, 1, 14)], up=(0, 0, 1),
                        closed_profile=True)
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
    """Chrome door mirror: round foot at the front corner of the window, short arm, rectangular head."""
    from .panels import X_DOOR_F

    s = "l" if side > 0 else "r"
    x0 = X_DOOR_F - 0.085
    z0 = float(shell.corner(x0)[1]) - 0.020  # just below the beltline
    p, n = side_point(x0, z0, side)
    out = Vector((0, side, 0))
    foot = lathe_mesh("mfoot", [(0.0, 0.016), (0.014, 0.015), (0.020, 0.010), (0.022, 0.0)], 32)
    obj(f"mirror_{s}_base", transform_mesh(foot, Matrix.Translation(p) @ frame_to_surface(n, (0, 0, 1))),
        M["chrome"])
    c = p + out * 0.105 + Vector((-0.015, 0, 0.060))
    arm = sweep("marm", [(-0.007, -0.007), (0.007, -0.007), (0.007, 0.007), (-0.007, 0.007)],
                [p + n * 0.012, p + out * 0.050 + Vector((-0.006, 0, 0.030)), c - out * 0.035 + Vector((0.008, 0, -0.012))],
                up=(1, 0, 0), closed_profile=True)
    solid(obj(f"mirror_{s}_arm", arm, M["chrome"]))
    # head: local X = outward, local Y = up, local Z = X × Y (forward on the left, rearward on the right).
    # Either way the housing spans x in [c.x - 0.048, c.x] and the glass is on its rear face.
    basis = Matrix(((0, 0, side), (side, 0, 0), (0, 1, 0))).to_4x4()
    zf = side > 0  # local Z points forward
    housing = extrude_outline("mhead", rounded_rect(0.135, 0.088, 0.024, 5), 0.048, bevel=0.012, bevel_seg=3)
    transform_mesh(housing, Matrix.Translation(c) @ basis @ Matrix.Translation((0, 0, -0.048 if zf else 0.0)))
    solid(obj(f"mirror_{s}_head", housing, M["chrome"]))
    glass = extrude_outline("mglass", rounded_rect(0.118, 0.072, 0.018, 5), 0.002)
    transform_mesh(glass, Matrix.Translation(c) @ basis @ Matrix.Translation((0, 0, -0.0506 if zf else 0.0486)))
    solid(obj(f"mirror_{s}_glass", glass, M["reflector"]))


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
    from .doors import build_doors

    build_doors(M)
    build_cowl(M)
    build_cabin(M)
    from .engine import build_engine_bay

    build_engine_bay()
    from .chassis import build_chassis

    build_chassis()
