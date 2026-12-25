"""Engine bay: engine, lubrication, cooling, fuel, ignition, transmission, battery.

Sources (see reference/local/manual-index.md; the manual is "Autoturismul Dacia 1300", 1975):
  - bore 73, stroke 77 mm, rod 128 mm between centres, head 73.25 mm (pp. 8, 31, 228)
  - longitudinal engine ahead of the front axle, gearbox behind it (pp. 8, 19, 107)
  - cylinder 1 at the flywheel; the timing cover faces the radiator (p. 25)
  - left side of the engine: oil filter, fuel pump, distributor, plugs (pp. 40, 59, figs. 2.2, 18.6)
  - right side: inlet/exhaust manifold and carburettor (figs. 2.2 b/c)
  - radiator ahead of the engine, fan on the water-pump flange, thermostat on the pump (pp. 47–48)
  - expansion tank on the right inner wing (p. 48); battery on the front crossmember (p. 81)
  - air filter on a front inner wing (p. 74); oil filler on the rocker cover (p. 38)
Sizes are scaled from the longitudinal section, fig. 2.2 a (bore = 73 mm). Shapes are simplified
(status `didactic`); a side not stated in the manual is marked `neverificat` in the catalogue.

Frame: X forward, Y to the car's left, Z up (metres).
"""

from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from . import params as P
from .meshing import material, mesh_from, new_object
from .shapes import extrude_outline, rounded_rect, sweep, transform_mesh

# ---------------------------------------------------------------- layout (metres)

ZC = 0.340  # crankshaft axis
ZD = ZC + 0.193  # block deck: stroke/2 + rod + piston compression height (fig. 2.2 a)
ZH = ZD + 0.073  # head top (p. 228: 73.25 mm)
ZR = ZH + 0.085  # rocker cover top
XR = 1.370  # block rear face (flywheel side, cylinder 1), just ahead of the bellhousing
XF = 1.720  # block front face (timing side); block length ≈ 0.35 m (fig. 2.2 a)
PITCH = (XF - XR) / 4
X_BELT = XF + 0.075  # plane of the fan belt


def cyl_x(i: int) -> float:
    """Centre of cylinder i (1 = flywheel side)."""
    return XR + PITCH * (i - 0.5)


# ---------------------------------------------------------------- mesh helpers


def _obj(name, me, mat):
    o = new_object(name, me)
    o.data.materials.append(mat)
    for poly in o.data.polygons:
        poly.use_smooth = False
    return o


def _smooth(o, angle=40):
    o.data.shade_smooth()
    o.data.set_sharp_from_angle(angle=math.radians(angle))
    return o


def prism_x(name, outline_yz, x0, x1, mat, bevel=0.0):
    """Extrude a (y, z) outline along X from x0 to x1."""
    me = extrude_outline(name, outline_yz, x1 - x0, bevel=bevel)
    transform_mesh(me, Matrix(((0, 0, 1, x0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))))
    return _obj(name, me, mat)


def prism_y(name, outline_xz, y0, y1, mat):
    """Extrude an (x, z) outline along Y from y0 to y1."""
    me = extrude_outline(name, outline_xz, y1 - y0)
    transform_mesh(me, Matrix(((1, 0, 0, 0), (0, 0, 1, y0), (0, 1, 0, 0), (0, 0, 0, 1))))
    return _obj(name, me, mat)


def box(name, c, size, mat, r=0.006):
    sx, sy, sz = size
    me = extrude_outline(name, rounded_rect(sx, sy, r, 3), sz, bevel=min(r, sz / 3), bevel_seg=1)
    transform_mesh(me, Matrix.Translation((c[0], c[1], c[2] - sz / 2)))
    return _obj(name, me, mat)


_AXIS = {
    "X": Matrix.Rotation(math.pi / 2, 4, "Y"),
    "Y": Matrix.Rotation(-math.pi / 2, 4, "X"),
    "Z": Matrix.Identity(4),
}


def cyl(name, c, axis, r, length, mat, r2=None, seg=32):
    """Closed cylinder (or cone if r2 is given) centred at c along a world axis."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=length)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    rot = _AXIS[axis] if isinstance(axis, str) else axis
    transform_mesh(me, Matrix.Translation(c) @ rot)
    return _smooth(_obj(name, me, mat), 30)


def _catmull(pts, n=6):
    pts = [Vector(p) for p in pts]
    if len(pts) < 3:
        return pts
    ext = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out


def tube(name, pts, r, mat, seg=12, up=(0, 0, 1)):
    """Hose, pipe or lead along a smoothed path."""
    path = _catmull(pts)
    prof = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    # pick an 'up' that is never parallel to the path
    t = (path[-1] - path[0]).normalized()
    u = Vector(up)
    if abs(t.dot(u)) > 0.9:
        u = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
    me = sweep(name, prof, path, up=tuple(u), closed_profile=True)
    return _smooth(_obj(name, me, mat), 60)


def _hull(points):
    """Convex hull of 2D points (monotone chain), counter-clockwise."""
    pts = sorted(set(points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


# ---------------------------------------------------------------- materials


def mats():
    return {
        "iron": material("cast_iron", (0.16, 0.17, 0.18, 1), metallic=0.6, roughness=0.6),
        "alu": material("aluminium_cast", (0.62, 0.63, 0.62, 1), metallic=0.8, roughness=0.45),
        "dark": material("metal_dark", (0.12, 0.12, 0.12, 1), metallic=0.8, roughness=0.5),
        "core": material("radiator_core", (0.08, 0.08, 0.08, 1), metallic=0.5, roughness=0.7),
        "rubber": material("rubber_black", (0.015, 0.015, 0.015, 1), roughness=0.7),
        "plastic": material("plastic_black", (0.018, 0.018, 0.02, 1), roughness=0.55),
        "ceramic": material("ceramic_white", (0.9, 0.9, 0.88, 1), roughness=0.3),
        "translucent": material("plastic_translucent", (0.85, 0.85, 0.8, 0.6), roughness=0.4, alpha=0.6),
        "paint": material("paint_body", (0.50, 0.62, 0.74, 1), roughness=0.25),
        "under": material("underbody", (0.05, 0.05, 0.055, 1), roughness=0.85),
    }


# ---------------------------------------------------------------- body structure


def open_bay_floor() -> None:
    """The engine bay is open underneath (only an undershield closes it, p. 224): remove the
    underbody faces below the engine so the sump and gearbox hang below the floor line."""
    o = bpy.data.objects.get("underbody")
    if o is None:
        print("WARN underbody missing")
        return
    bm = bmesh.new()
    bm.from_mesh(o.data)
    mw = o.matrix_world
    kill = [f for f in bm.faces
            if 0.93 < (c := mw @ f.calc_center_median()).x < 1.90 and abs(c.y) < 0.50]
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    print(f"INFO engine bay floor opened: {len(kill)} faces")


def build_bay(M):
    """Inner wings, bulkhead, longerons and front crossmember (didactic)."""
    open_bay_floor()
    for side, k in ((1, "l"), (-1, "r")):
        wing = [(0.95, 0.30), (1.86, 0.30), (1.86, 0.70), (1.60, 0.76), (0.95, 0.80)]
        y0 = side * 0.545
        prism_y(f"bay_inner_wing_{k}", wing, min(y0, y0 + side * 0.004), max(y0, y0 + side * 0.004), M["paint"])
        box(f"bay_longeron_{k}", (1.43, side * 0.36, 0.27), (0.98, 0.07, 0.07), M["under"], 0.01)
    prism_x("bay_bulkhead", [(-0.545, 0.30), (0.545, 0.30), (0.545, 0.84), (-0.545, 0.84)], 0.925, 0.93,
            M["paint"])
    box("bay_crossmember", (1.895, 0.0, 0.33), (0.06, 1.0, 0.06), M["under"], 0.01)


# ---------------------------------------------------------------- engine


def build_engine(M):
    # block: cylinder section above, wider crankcase skirt below
    block = [(-0.135, ZC - 0.06), (0.135, ZC - 0.06), (0.135, ZC + 0.04), (0.10, ZC + 0.10),
             (0.10, ZD), (-0.10, ZD), (-0.10, ZC + 0.10), (-0.135, ZC + 0.04)]
    prism_x("eng_block", block, XR, XF, M["iron"], bevel=0.004)
    box("eng_block_timing_cover", (XF + 0.016, 0.0, (ZC - 0.04 + ZD - 0.02) / 2),
        (0.032, 0.16, ZD - 0.02 - (ZC - 0.04)), M["alu"], 0.02)
    for side, k in ((1, "l"), (-1, "r")):  # lateral mounts to the longerons (fig. 2.4, item 15)
        box(f"eng_block_mount_{k}", (XF - 0.10, side * 0.235, ZC - 0.02), (0.07, 0.20, 0.05), M["dark"], 0.01)

    # cylinder head and rocker cover
    prism_x("eng_head", [(-0.11, ZD), (0.11, ZD), (0.105, ZH), (-0.105, ZH)], XR + 0.004, XF - 0.008,
            M["alu"], bevel=0.003)
    cover = [(-0.095, ZH), (0.095, ZH), (0.088, ZH + 0.055), (0.06, ZR), (-0.06, ZR), (-0.088, ZH + 0.055)]
    prism_x("eng_rocker_cover", cover, XR + 0.014, XF - 0.024, M["dark"], bevel=0.006)
    cyl("eng_oil_cap", (XF - 0.085, 0.0, ZR + 0.010), "Z", 0.024, 0.022, M["plastic"])

    # oil sump and drain plug
    sump = [(-0.13, ZC - 0.06), (0.13, ZC - 0.06), (0.12, ZC - 0.13), (-0.12, ZC - 0.13)]
    prism_x("eng_sump", sump, XR + 0.01, XF - 0.01, M["dark"], bevel=0.008)
    cyl("eng_drain_plug", (XR + 0.17, 0.0, ZC - 0.137), "Z", 0.011, 0.014, M["dark"], seg=6)

    # oil pump inside the sump, under the distributor; pickup to the bottom (figs. 3.1, 3.2)
    box("eng_oil_pump", (1.43, 0.06, ZC - 0.085), (0.05, 0.05, 0.06), M["alu"], 0.008)
    cyl("eng_oil_pump_pickup", (1.43, 0.06, ZC - 0.122), "Z", 0.03, 0.006, M["dark"])

    # left side: oil filter, pressure switch, dipstick
    cyl("eng_block_filter_boss", (1.50, 0.143, ZC + 0.07), "Y", 0.036, 0.016, M["iron"])
    cyl("eng_oil_filter", (1.50, 0.200, ZC + 0.07), "Y", 0.045, 0.098, M["dark"], seg=40)
    cyl("eng_oil_switch", (1.425, 0.120, ZC + 0.045), "Y", 0.012, 0.035, M["dark"], seg=6)
    tube("eng_dipstick_tube", [(1.565, 0.125, ZC + 0.02), (1.568, 0.135, ZC + 0.20), (1.575, 0.15, ZR - 0.01)],
         0.005, M["dark"])
    cyl("eng_dipstick_handle", (1.575, 0.15, ZR + 0.004), "Z", 0.012, 0.012, M["plastic"])

    # right side: inlet/exhaust manifold with four runners, downpipe toward the exhaust line
    box("eng_manifold", ((XR + XF) / 2, -0.150, ZD - 0.005), (XF - XR - 0.06, 0.05, 0.075), M["iron"], 0.015)
    for i in range(1, 5):
        box(f"eng_manifold_runner_{i}", (cyl_x(i), -0.122, ZD + 0.005), (0.036, 0.03, 0.05), M["iron"], 0.01)
    tube("eng_manifold_downpipe", [(1.56, -0.170, ZD - 0.06), (1.58, -0.215, ZC - 0.01),
                                   (1.55, -0.225, 0.215), (1.30, -0.225, 0.19), (0.90, -0.215, 0.185)],
         0.022, M["dark"])


def build_cooling(M):
    # water pump with pulley and thermostat housing on top (pp. 47–48)
    zp = ZD - 0.003
    cyl("cool_pump", (XF + 0.05, 0.0, zp), "X", 0.052, 0.04, M["alu"])
    cyl("cool_pump_pulley", (X_BELT, 0.0, zp), "X", 0.060, 0.016, M["dark"])
    cyl("cool_thermostat", (XF + 0.045, 0.0, zp + 0.075), "Z", 0.026, 0.05, M["alu"])
    tube("cool_thermostat_neck", [(XF + 0.045, 0.0, zp + 0.10), (XF + 0.07, 0.03, zp + 0.13)], 0.017, M["alu"])
    # fan on the water-pump flange: hub and six blades
    xf = X_BELT + 0.022
    cyl("cool_fan_hub", (xf, 0.0, zp), "X", 0.045, 0.02, M["dark"])
    for k in range(6):
        a = 2 * math.pi * k / 6
        me = extrude_outline("blade", rounded_rect(0.11, 0.05, 0.012, 3), 0.003)
        # plate with its length along local Z (radial), pitched 25°, turned to angle a round the hub
        transform_mesh(me, Matrix.Translation((xf, 0.0, zp)) @ Matrix.Rotation(a, 4, "X")
                       @ Matrix.Translation((0.0, 0.0, 0.095)) @ Matrix.Rotation(math.radians(25), 4, "Z")
                       @ Matrix.Rotation(math.pi / 2, 4, "Y") @ Matrix.Translation((0.0, 0.0, -0.0015)))
        _obj(f"cool_fan_blade_{k}", me, M["dark"])

    # radiator: core, top and bottom tanks, drain tap at the bottom left (p. 47)
    xr, yw = 1.872, 0.27
    box("cool_radiator_core", (xr, 0.0, 0.535), (0.034, 2 * yw, 0.30), M["core"], 0.003)
    box("cool_radiator_tank_top", (xr, 0.0, 0.705), (0.05, 2 * yw + 0.02, 0.04), M["dark"], 0.008)
    box("cool_radiator_tank_bottom", (xr, 0.0, 0.365), (0.05, 2 * yw + 0.02, 0.04), M["dark"], 0.008)
    cyl("cool_radiator_drain", (xr - 0.03, yw - 0.03, 0.352), "X", 0.008, 0.03, M["alu"], seg=8)

    # hoses: radiator top ↔ thermostat, radiator bottom ↔ pump inlet, heater pair to the bulkhead,
    # expansion tank ↔ radiator (figs. 4.1, 4.9, 18.27)
    r = M["rubber"]
    tube("cool_hose_upper", [(XF + 0.07, 0.03, zp + 0.13), (1.80, 0.09, 0.69), (xr - 0.03, 0.14, 0.705)], 0.018, r)
    tube("cool_hose_lower", [(xr - 0.03, -0.17, 0.365), (1.82, -0.15, 0.40), (XF + 0.06, -0.07, zp - 0.05),
                             (XF + 0.04, -0.035, zp - 0.03)], 0.018, r)
    tube("cool_hose_heater_out", [(XR + 0.01, 0.06, ZH - 0.01), (1.20, 0.08, 0.66), (0.94, 0.12, 0.70)], 0.009, r)
    tube("cool_hose_heater_in", [(XF + 0.03, -0.05, zp - 0.04), (1.60, -0.09, 0.47), (1.20, -0.09, 0.56),
                                 (0.94, -0.10, 0.66)], 0.009, r)
    # expansion tank on the right inner wing (p. 48) and its hose to the radiator
    cyl("cool_tank", (1.40, -0.475, 0.62), "Z", 0.06, 0.15, M["translucent"])
    cyl("cool_tank_cap", (1.40, -0.475, 0.705), "Z", 0.026, 0.02, M["plastic"])
    tube("cool_hose_tank", [(1.40, -0.43, 0.56), (1.56, -0.40, 0.52), (1.78, -0.33, 0.55), (xr - 0.03, -0.24, 0.705)],
         0.006, r)
    # temperature switch in the head, at the flywheel end (p. 49)
    cyl("cool_temp_switch", (XR - 0.008, -0.05, ZH - 0.025), "X", 0.011, 0.025, M["alu"], seg=6)

    # fan belt round the crank, water-pump and alternator pulleys (fig. 4.10)
    circles = [((0.0, ZC), 0.066), ((0.0, zp), 0.060), ((0.165, ZD - 0.03), 0.036)]
    pts = []
    for (cy, cz), rr in circles:
        for k in range(48):
            a = 2 * math.pi * k / 48
            pts.append((round(cy + (rr + 0.004) * math.cos(a), 5), round(cz + (rr + 0.004) * math.sin(a), 5)))
    hull = _hull(pts)
    path = [(X_BELT, y, z) for y, z in hull]
    belt = sweep("eng_belt", [(-0.003, -0.006), (0.003, -0.006), (0.003, 0.006), (-0.003, 0.006)], path,
                 closed_path=True, up=(1, 0, 0), closed_profile=True)
    _obj("eng_belt", belt, M["rubber"])
    cyl("eng_block_crank_pulley", (X_BELT, 0.0, ZC), "X", 0.066, 0.018, M["dark"])


def build_fuel(M):
    # fuel pump on the left of the block on two studs (p. 59), line over the engine to the carburettor
    cyl("fuel_pump", (1.61, 0.165, ZC + 0.08), "Y", 0.038, 0.05, M["alu"])
    cyl("fuel_pump_top", (1.61, 0.165, ZC + 0.125), "Z", 0.03, 0.03, M["alu"])
    tube("fuel_pump_line", [(1.61, 0.165, ZC + 0.14), (1.63, 0.13, ZR + 0.02), (1.60, -0.05, ZR + 0.035),
                            (1.55, -0.175, ZD + 0.13)], 0.004, M["rubber"])
    tube("fuel_pump_feed", [(1.61, 0.20, ZC + 0.09), (1.50, 0.25, ZC - 0.02), (1.10, 0.30, 0.22),
                            (0.90, 0.30, 0.19)], 0.004, M["rubber"])
    # carburettor on the inlet manifold flange (p. 74)
    x, y = 1.545, -0.190
    box("fuel_carb_body", (x, y, ZD + 0.075), (0.08, 0.075, 0.07), M["alu"], 0.01)
    cyl("fuel_carb_horn", (x, y, ZD + 0.135), "Z", 0.036, 0.05, M["alu"])
    box("fuel_carb_flange", (x, y + 0.03, ZD + 0.03), (0.06, 0.04, 0.02), M["iron"], 0.004)
    # air filter on the right front inner wing, hose and bellows to the carburettor (p. 74)
    box("fuel_air_filter", (1.74, -0.445, 0.625), (0.20, 0.16, 0.13), M["dark"], 0.03)
    tube("fuel_air_hose", [(1.70, -0.37, 0.65), (1.64, -0.30, ZD + 0.22), (x + 0.01, -0.22, ZD + 0.20),
                           (x, y, ZD + 0.16)], 0.033, M["rubber"])


def build_ignition(M):
    # distributor on the left, driven with the oil pump from the camshaft (p. 31, fig. 2.10)
    xd, yd = 1.43, 0.150
    cyl("ign_distributor_body", (xd, yd, ZD - 0.005), "Z", 0.033, 0.07, M["alu"])
    cyl("ign_distributor_cap", (xd, yd, ZD + 0.05), "Z", 0.046, 0.04, M["plastic"])
    towers = [(xd, yd, ZD + 0.085)]
    for k in range(4):
        a = 2 * math.pi * k / 4 + math.pi / 4
        c = (xd + 0.03 * math.cos(a), yd + 0.03 * math.sin(a), ZD + 0.08)
        cyl(f"ign_distributor_tower_{k}", c, "Z", 0.008, 0.02, M["plastic"], seg=12)
        towers.append(c)
    # spark plugs in the left side of the head, one per cylinder, and their leads (fig. 18.11)
    for i in range(1, 5):
        xi = cyl_x(i)
        tilt = Matrix.Rotation(math.radians(-60), 4, "X")  # axis leaning out to the left
        cyl(f"ign_plug_{i}", (xi, 0.118, ZD + 0.045), tilt, 0.007, 0.05, M["ceramic"], seg=12)
        tube(f"ign_lead_{i}", [towers[i][:2] + (towers[i][2] + 0.01,),
                               (xd + (xi - xd) * 0.5, 0.16, ZH + 0.05), (xi, 0.142, ZD + 0.06)],
             0.0035, M["rubber"])
    # ignition coil on the left inner wing (position not documented) and its HT lead
    cyl("ign_coil", (1.39, 0.48, 0.62), "Z", 0.03, 0.12, M["dark"])
    tube("ign_lead_coil", [(1.39, 0.48, 0.69), (1.38, 0.33, 0.72), (xd, yd, ZD + 0.10)], 0.0035, M["rubber"])


def build_electrics(M):
    # alternator high on the left front, belt-driven (figs. 4.10, 19.6)
    ya, za = 0.165, ZD - 0.03
    cyl("el_alternator", (XF - 0.01, ya, za), "X", 0.06, 0.12, M["alu"])
    cyl("el_alternator_pulley", (X_BELT, ya, za), "X", 0.036, 0.018, M["dark"])
    box("el_alternator_strap", (XF + 0.01, 0.12, za - 0.05), (0.012, 0.09, 0.015), M["dark"], 0.003)
    # starter at the bellhousing, right side, low (side not stated in the manual)
    cyl("el_starter", (1.42, -0.185, ZC - 0.04), "X", 0.045, 0.17, M["dark"])
    cyl("el_starter_solenoid", (1.44, -0.185, ZC + 0.025), "X", 0.024, 0.09, M["dark"])
    # battery on the front crossmember (p. 81), 12 V 45 Ah; side not stated in the manual
    bx, by, bz = 1.74, 0.43, 0.565
    box("el_battery", (bx, by, bz), (0.17, 0.24, 0.19), M["plastic"], 0.008)
    for s, yy in ((1, by + 0.08), (-1, by - 0.08)):
        cyl(f"el_battery_post_{'p' if s > 0 else 'n'}", (bx - 0.05, yy, bz + 0.105), "Z", 0.009, 0.02, M["dark"])
    box("el_battery_tray", (bx, by, bz - 0.105), (0.19, 0.26, 0.02), M["under"], 0.004)
    tube("el_battery_cable", [(bx - 0.05, by + 0.08, bz + 0.11), (1.62, 0.30, 0.66), (1.50, 0.0, 0.25),
                              (1.44, -0.16, ZC + 0.03)], 0.007, M["rubber"])
    # fuse box in the engine compartment (p. 93), on the bulkhead (position not documented)
    box("el_fusebox", (0.95, -0.30, 0.72), (0.04, 0.14, 0.09), M["plastic"], 0.008)


def build_transmission(M):
    # clutch housing between block and gearbox (fig. 7.1)
    cyl("trans_clutch_housing", (1.32, 0.0, ZC), "X", 0.15, 0.10, M["alu"], r2=0.165, seg=40)
    # gearbox and final drive in one case, behind the front axle (pp. 12, 108, figs. 7.3, 20.5)
    gb = [(-0.11, 0.22), (0.11, 0.22), (0.11, 0.40), (0.07, 0.44), (-0.07, 0.44), (-0.11, 0.40)]
    prism_x("trans_gearbox", gb, 0.90, 1.27, M["alu"], bevel=0.01)
    cyl("trans_gearbox_diff", (P.X_AXLE_F, 0.0, P.WHEEL_Z), "Y", 0.10, 0.34, M["alu"], seg=40)
    for s, k in ((1, "l"), (-1, "r")):
        cyl(f"trans_gearbox_output_{k}", (P.X_AXLE_F, s * 0.19, P.WHEEL_Z), "Y", 0.04, 0.04, M["dark"])
    box("trans_gearbox_crossmember", (0.91, 0.0, 0.215), (0.05, 0.70, 0.03), M["under"], 0.006)


def build_brakes(M):
    # brake master cylinder with its reservoir on the bulkhead, driver's side (fig. 9.1, 9.2)
    cyl("brake_master", (1.00, 0.36, 0.71), "X", 0.022, 0.14, M["alu"])
    cyl("brake_master_reservoir", (1.00, 0.36, 0.765), "Z", 0.035, 0.07, M["translucent"])
    cyl("brake_master_cap", (1.00, 0.36, 0.805), "Z", 0.02, 0.012, M["plastic"])


def build_engine_bay():
    M = mats()
    build_bay(M)
    build_engine(M)
    build_cooling(M)
    build_fuel(M)
    build_ignition(M)
    build_electrics(M)
    build_transmission(M)
    build_brakes(M)
