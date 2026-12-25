"""Under the car: suspension, wheel brakes, drive shafts, steering, handbrake, brake lines, exhaust.

Sources (manual "Autoturismul Dacia 1300", 1975; see reference/local/manual-index.md):
  - front: independent wheels, lower arm on axle 17 through two flexblocs with ball joint 15 to the
    stub axle; upper arm on the front crossmember through a rubber bush, ball joint 16; an oblique
    tie bar (tirant) from the upper arm to the longeron; vertical shock with the coil spring around
    it, lower end on the upper arm; stabilizer bar ahead of the axle on links to the lower arms
    (pp. 132–135, figs. 10.1–10.4)
  - front hub cast in one with the brake disc, two ball bearings; single-piston aluminium caliper
    with hose union and bleed screw (pp. 123, 135, figs. 9.3–9.5)
  - rear: rigid axle with welded stub axles, two lateral lower arms and one central upper arm,
    springs with the shocks inside, spring seats on the axle, stabilizer bar, drums with wheel
    cylinders, pressure limiter on the body worked by a rod from the axle (pp. 125–126, 139–140,
    figs. 9.6–9.8, 10.7)
  - steering: rack and pinion in a die-cast aluminium box on the front crossmember, boots at both
    ends, pressed-steel tie rods with sealed ball joints to the stub axles, column, cardan coupling,
    intermediate shaft and elastic flange to the pinion (pp. 118–120, figs. 8.1–8.2)
  - handbrake: lever on the floor (from 1972, p. 154), main cable 12 and secondary cable 13 to the
    rear drums; rigid lines 4 and hoses 5, limiter 10 near the right longeron, union 11 (fig. 9.1)
  - exhaust: no chapter in the manual; the line is schematic (status `didactic`)
Positions are scaled from the cross-sections (fig. 10.1 a and 10.7 a; the 155-13 tyre gives the
scale) and are approximate. Shapes are simplified: status `didactic` in the catalogue.

Frame: X forward, Y to the car's left, Z up (metres).
"""

from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Vector

from . import params as P
from .engine import box, cyl, mats, tube
from .meshing import material
from .shapes import sweep

XF = P.X_AXLE_F
XR = P.X_AXLE_R
ZW = P.WHEEL_Z
HALF_T = P.TRACK_F / 2

SIDES = ((1, "l"), (-1, "r"))
LIMITER = (XR + 0.20, -0.42, 0.255)
UNION_R = (XR - 0.04, -0.30, ZW + 0.01)  # three-way union on the axle (11)


def rod(name, a, b, r, mat, seg=10):
    """Straight round bar from a to b."""
    return tube(name, [a, b], r, mat, seg=seg)


def coil(name, c, r, wire, z0, z1, turns, mat):
    """Coil spring around a vertical axis through c, from z0 to z1 (closed, flat ends)."""
    n = int(turns * 24)
    pts = []
    for k in range(n + 1):
        t = k / n
        # flat end turns: the pitch tapers to zero over the first and last half turn
        u = t * turns
        e = min(u, turns - u, 0.5) / 0.5
        a = 2 * math.pi * u
        pts.append((t, a, e))
    # integrate the tapered pitch so the coil still spans z0 → z1
    zs = [0.0]
    for k in range(1, len(pts)):
        zs.append(zs[-1] + pts[k][2])
    scale = (z1 - z0 - 2 * wire) / zs[-1]
    path = [Vector((c[0] + r * math.cos(a), c[1] + r * math.sin(a), z0 + wire + z * scale))
            for (_, a, _e), z in zip(pts, zs)]
    prof = [(wire * math.cos(2 * math.pi * k / 8), wire * math.sin(2 * math.pi * k / 8)) for k in range(8)]
    me = sweep(name, prof, path, up=(0, 0, 1), closed_profile=True)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    o.data.shade_smooth()
    return o


def chassis_mats():
    M = mats()
    M["spring"] = material("spring_steel", (0.10, 0.10, 0.11, 1), metallic=0.7, roughness=0.45)
    M["shock"] = material("shock_body", (0.20, 0.21, 0.22, 1), metallic=0.6, roughness=0.5)
    M["chrome_rod"] = material("chrome_rod", (0.8, 0.8, 0.8, 1), metallic=1.0, roughness=0.15)
    M["disc"] = material("brake_disc", (0.33, 0.32, 0.31, 1), metallic=0.8, roughness=0.35)
    M["rust"] = material("cast_iron_drum", (0.20, 0.17, 0.15, 1), metallic=0.5, roughness=0.75)
    M["red"] = material("brake_cylinder", (0.45, 0.47, 0.48, 1), metallic=0.7, roughness=0.4)
    return M


# ---------------------------------------------------------------- body changes


def kick_rear_floor(z_top=0.33) -> None:
    """The floor rises over the rear axle (kick-up); the shell's floor is flat there, so lift it."""
    o = bpy.data.objects.get("underbody")
    if o is None:
        print("WARN underbody missing")
        return
    mw = o.matrix_world
    inv = mw.inverted()

    def ramp(v, a, b):
        return max(0.0, min(1.0, (v - a) / (b - a)))

    moved = 0
    for v in o.data.vertices:
        p = mw @ v.co
        wx = ramp(p.x, XR - 0.30, XR - 0.18) * (1 - ramp(p.x, XR + 0.18, XR + 0.30))
        wy = 1 - ramp(abs(p.y), 0.52, 0.62)
        w = wx * wy
        if w > 0 and p.z < z_top:
            p.z += (z_top - p.z) * w
            v.co = inv @ p
            moved += 1
    o.data.update()
    print(f"INFO rear floor kick-up: {moved} vertices")


# ---------------------------------------------------------------- front


def y_out(s, d):
    """Y of a point d metres inboard of the front wheel's centre plane."""
    return s * (HALF_T - d)


def build_front(M):
    # suspension crossmember (12) above the gearbox, brackets down to the upper-arm bushes
    box("bay_susp_crossmember", (XF, 0.0, 0.47), (0.07, 0.62, 0.04), M["under"], 0.008)
    for s, k in SIDES:
        box(f"bay_susp_bracket_{k}", (XF, s * 0.29, 0.43), (0.06, 0.03, 0.06), M["under"], 0.004)
        # spring turret top in the engine bay
        cyl(f"bay_turret_{k}", (XF, y_out(s, 0.21), 0.805), "Z", 0.11, 0.012, M["paint"], seg=40)

    for s, k in SIDES:
        sid = f"f{k}"
        lo_in, lo_ball = (s * 0.26, 0.200), (y_out(s, 0.048), 0.158)
        up_in, up_ball = (s * 0.278, 0.410), (y_out(s, 0.108), 0.398)
        ys = y_out(s, 0.21)  # shock and spring axis

        # lower arm (3): wishbone on axle 17 through two flexblocs, ball joint 15 to the stub axle
        for dx, e in ((0.13, "f"), (-0.13, "r")):
            rod(f"susp_{sid}_lower_arm_{e}", (XF + dx, lo_in[0], lo_in[1]), (XF, lo_ball[0], lo_ball[1]), 0.013,
                M["dark"])
            cyl(f"susp_{sid}_lower_arm_bush_{e}", (XF + dx, lo_in[0], lo_in[1]), "X", 0.024, 0.05, M["rubber"])
        rod(f"susp_{sid}_lower_arm_axle", (XF - 0.17, lo_in[0], lo_in[1]), (XF + 0.17, lo_in[0], lo_in[1]), 0.008,
            M["iron"])
        cyl(f"susp_{sid}_lower_arm_ball", (XF, lo_ball[0], lo_ball[1]), "Z", 0.02, 0.03, M["iron"])

        # upper arm (4): rubber bush on the crossmember bracket, ball joint 16; tie bar (6) to the longeron
        cyl(f"susp_{sid}_upper_arm_bush", (XF, up_in[0], up_in[1]), "X", 0.022, 0.06, M["rubber"])
        rod(f"susp_{sid}_upper_arm", (XF, up_in[0], up_in[1]), (XF, up_ball[0], up_ball[1]), 0.016, M["dark"])
        cyl(f"susp_{sid}_upper_arm_ball", (XF, up_ball[0], up_ball[1]), "Z", 0.018, 0.028, M["iron"])
        rod(f"susp_{sid}_upper_arm_tie", (XF, y_out(s, 0.16), 0.40), (XF + 0.30, s * 0.40, 0.31), 0.009,
            M["dark"])
        cyl(f"susp_{sid}_upper_arm_tie_pad", (XF + 0.30, s * 0.40, 0.31), "X", 0.02, 0.03, M["rubber"])

        # stub axle (8) between the ball joints, spindle and steering arm to the tie rod
        rod(f"susp_{sid}_knuckle", (XF, lo_ball[0], lo_ball[1] + 0.01), (XF, up_ball[0], up_ball[1] - 0.01),
            0.022, M["iron"])
        cyl(f"susp_{sid}_knuckle_spindle", (XF, y_out(s, 0.04), ZW), "Y", 0.034, 0.05, M["iron"])
        rod(f"susp_{sid}_knuckle_arm", (XF, y_out(s, 0.08), 0.34), (XF - 0.13, y_out(s, 0.10), 0.36), 0.011,
            M["iron"])

        # hub cast in one with the disc (9), on two ball bearings
        cyl(f"brake_{sid}_disc", (XF, y_out(s, 0.006), ZW), "Y", 0.115, 0.011, M["disc"], seg=48)
        cyl(f"brake_{sid}_disc_hub", (XF, s * (HALF_T + 0.018), ZW), "Y", 0.05, 0.034, M["disc"], seg=32)
        # single-piston caliper over the rear upper part of the disc, hose union and bleed screw
        a = math.radians(40)
        cx, cz = XF - 0.105 * math.sin(a), ZW + 0.105 * math.cos(a)
        box(f"brake_{sid}_caliper", (cx, y_out(s, 0.012), cz), (0.07, 0.05, 0.045), M["alu"], 0.008)
        cyl(f"brake_{sid}_caliper_piston", (cx, y_out(s, 0.045), cz), "Y", 0.022, 0.03, M["alu"])
        cyl(f"brake_{sid}_caliper_bleed", (cx - 0.02, y_out(s, 0.03), cz + 0.03), "Z", 0.005, 0.018, M["dark"],
            seg=8)

        # shock absorber (2), vertical: eye on the upper arm, top through rubber pads in the turret
        cyl(f"susp_{sid}_shock_eye", (XF, ys, 0.425), "X", 0.016, 0.03, M["rubber"])
        cyl(f"susp_{sid}_shock_body", (XF, ys, 0.545), "Z", 0.023, 0.23, M["shock"])
        cyl(f"susp_{sid}_shock_rod", (XF, ys, 0.73), "Z", 0.007, 0.14, M["chrome_rod"], seg=16)
        cyl(f"susp_{sid}_shock_top", (XF, ys, 0.79), "Z", 0.025, 0.014, M["rubber"])

        # coil spring (1) round the shock, seat cup on the shock body
        cyl(f"susp_{sid}_spring_seat", (XF, ys, 0.598), "Z", 0.095, 0.008, M["dark"], seg=40)
        coil(f"susp_{sid}_spring", (XF, ys), 0.083, 0.010, 0.602, 0.799, 5.5, M["spring"])

        # drive shaft (10): inner joint at the gearbox output, outer joint at the wheel
        y0, y1 = s * 0.215, y_out(s, 0.065)
        rod(f"trans_shaft_{sid}", (XF, y0, ZW), (XF, y1, ZW), 0.013, M["dark"])
        cyl(f"trans_shaft_{sid}_inner", (XF, s * 0.25, ZW), "Y", 0.042, 0.06, M["rubber"], r2=0.022)
        cyl(f"trans_shaft_{sid}_outer", (XF, y_out(s, 0.10), ZW), "Y", 0.022, 0.06, M["rubber"], r2=0.040)

    # front stabilizer bar (5) ahead of the axle, on rubber pads and brackets, links to the lower arms
    xb = XF + 0.24
    pts = [(XF + 0.04, 0.50, 0.215), (XF + 0.18, 0.47, 0.20), (xb, 0.33, 0.19), (xb, -0.33, 0.19),
           (XF + 0.18, -0.47, 0.20), (XF + 0.04, -0.50, 0.215)]
    tube("susp_stab_f_bar", pts, 0.011, M["spring"])
    for s, k in SIDES:
        rod(f"susp_stab_f_link_{k}", (XF + 0.04, s * 0.50, 0.218), (XF + 0.04, s * 0.50, 0.168), 0.006, M["dark"])
        box(f"susp_stab_f_clamp_{k}", (xb, s * 0.33, 0.212), (0.04, 0.035, 0.045), M["rubber"], 0.006)


# ---------------------------------------------------------------- rear


def build_rear(M):
    kick_rear_floor()
    ya = 0.585  # axle beam ends; welded stub axles beyond
    box("rear_axle_beam", (XR, 0.0, ZW), (0.065, 2 * ya, 0.065), M["dark"], 0.012)
    for s, k in SIDES:
        cyl(f"rear_axle_stub_{k}", (XR, s * (ya + 0.03), ZW), "Y", 0.022, 0.06, M["iron"])
    box("rear_axle_bracket_c", (XR, 0.0, ZW + 0.045), (0.06, 0.10, 0.03), M["dark"], 0.006)

    for s, k in SIDES:
        sid = f"r{k}"
        ys = s * 0.466
        # lateral lower arms (3) forward to the body, flexblocs at both ends
        a, b = (XR, s * 0.50, ZW - 0.02), (XR + 0.55, s * 0.52, 0.27)
        rod(f"rear_arms_lower_{k}", a, b, 0.016, M["dark"])
        for p in (a, b):
            cyl(f"rear_arms_lower_{k}_bush", p, "Y", 0.024, 0.04, M["rubber"])
        # spring (1) on its seat (5) on the axle, shock (2) inside the spring
        cyl(f"susp_{sid}_spring_seat", (XR, ys, ZW + 0.038), "Z", 0.092, 0.01, M["dark"], seg=40)
        coil(f"susp_{sid}_spring", (XR, ys), 0.078, 0.011, ZW + 0.043, 0.63, 6.0, M["spring"])
        cyl(f"susp_{sid}_shock_body", (XR, ys, 0.42), "Z", 0.022, 0.20, M["shock"])
        cyl(f"susp_{sid}_shock_rod", (XR, ys, 0.585), "Z", 0.007, 0.13, M["chrome_rod"], seg=16)
        cyl(f"susp_{sid}_shock_top", (XR, ys, 0.655), "Z", 0.025, 0.014, M["rubber"])
        # drum (12) and backing plate, wheel cylinder (1) with its bleed screw on the inner side
        cyl(f"brake_{sid}_drum", (XR, s * 0.631, ZW), "Y", 0.092, 0.046, M["rust"], seg=48)
        cyl(f"brake_{sid}_drum_hub", (XR, s * (HALF_T + 0.018), ZW), "Y", 0.045, 0.034, M["rust"], seg=32)
        cyl(f"brake_{sid}_backplate", (XR, s * 0.605, ZW), "Y", 0.100, 0.004, M["dark"], seg=48)
        cyl(f"brake_{sid}_wheel_cyl", (XR, s * 0.592, ZW + 0.072), "X", 0.012, 0.055, M["red"], seg=16)
        cyl(f"brake_{sid}_wheel_cyl_bleed", (XR - 0.012, s * 0.582, ZW + 0.084), "Y", 0.004, 0.014, M["dark"],
            seg=8)

    # central upper arm (4), a wishbone from the middle of the axle forward to the body
    apex = (XR + 0.02, 0.0, ZW + 0.06)
    for s, k in SIDES:
        end = (XR + 0.40, s * 0.22, 0.27)
        rod(f"rear_arms_upper_{k}", apex, end, 0.014, M["dark"])
        cyl(f"rear_arms_upper_{k}_bush", end, "Y", 0.022, 0.04, M["rubber"])

    # stabilizer bar (6) along the axle, ends on the lateral arms
    xb = XR + 0.07
    tube("susp_stab_r_bar", [(xb, 0.49, 0.26), (xb, 0.0, 0.255), (xb, -0.49, 0.26)], 0.010, M["spring"])
    for s, k in SIDES:
        rod(f"susp_stab_r_link_{k}", (xb, s * 0.49, 0.26), (XR + 0.02, s * 0.50, ZW - 0.02), 0.006, M["dark"])

    # brake pressure limiter (10) on the right longeron ahead of the axle, rod (15) from the axle
    # (fig. 9.1; fig. 10.7 c)
    box("brake_limiter", LIMITER, (0.06, 0.05, 0.04), M["alu"], 0.006)
    rod("brake_limiter_rod", (LIMITER[0] - 0.02, LIMITER[1] + 0.02, 0.24), (XR + 0.02, -0.36, ZW + 0.03), 0.004,
        M["dark"])


# ---------------------------------------------------------------- steering


def build_steering(M):
    xr, zr = XF - 0.09, 0.475  # rack box on the crossmember, behind it
    box("steer_rack_box", (xr, 0.0, zr), (0.06, 0.50, 0.055), M["alu"], 0.02)
    cyl("steer_rack_pinion", (xr + 0.005, 0.20, zr + 0.045), "Z", 0.024, 0.05, M["alu"])
    for s, k in SIDES:
        box(f"steer_rack_mount_{k}", (XF - 0.045, s * 0.15, zr), (0.035, 0.05, 0.04), M["rubber"], 0.006)
        cyl(f"steer_rack_boot_{k}", (xr, s * 0.29, zr), "Y", 0.024, 0.08, M["rubber"], r2=0.016)
        # pressed-steel tie rods (9): rubber bush at the rack end, sealed ball joint at the steering arm
        a, b = (xr, s * 0.33, zr), (XF - 0.13, y_out(s, 0.10), 0.36)
        rod(f"steer_tierod_{k}", a, b, 0.010, M["dark"])
        cyl(f"steer_tierod_{k}_ball", b, "Z", 0.016, 0.026, M["iron"])
        cyl(f"steer_tierod_{k}_bush", a, "Z", 0.018, 0.03, M["rubber"])

    # column from the wheel hub along its axis, cardan and intermediate shaft to the pinion
    hub = Vector((0.42, 0.36, 0.86))
    axis = Vector((math.sin(math.radians(62)), 0.0, -math.cos(math.radians(62))))
    low = hub + axis * 0.52
    rod("steer_column", tuple(hub + axis * 0.03), tuple(low), 0.012, M["dark"])
    cyl("steer_column_cardan", tuple(low), "Y", 0.016, 0.03, M["iron"])
    top_pinion = (xr + 0.005, 0.20, zr + 0.07)
    mid = ((low.x + top_pinion[0]) / 2, (low.y + top_pinion[1]) / 2, (low.z + top_pinion[2]) / 2)
    rod("steer_column_shaft", tuple(low), mid, 0.010, M["dark"])
    cyl("steer_column_flange", mid, "Z", 0.028, 0.012, M["rubber"])
    rod("steer_column_shaft_lower", mid, top_pinion, 0.010, M["dark"])


# ---------------------------------------------------------------- handbrake, brake lines, exhaust


def build_handbrake(M):
    """Lever on the floor between the front seats (p. 154: on the floor from 1972), main cable (12)
    back to the compensator, secondary cable (13) to the levers in both rear drums (fig. 9.1)."""
    box("hbrake_lever_base", (0.16, 0.0, 0.355), (0.12, 0.05, 0.035), M["dark"], 0.008)
    rod("hbrake_lever", (0.20, 0.0, 0.365), (0.00, 0.0, 0.45), 0.011, M["dark"])
    rod("hbrake_lever_grip", (0.06, 0.0, 0.425), (-0.02, 0.0, 0.458), 0.016, M["plastic"])
    comp = (XR + 0.45, 0.10, 0.235)
    tube("hbrake_cable_main", [(0.20, 0.0, 0.34), (0.18, 0.01, 0.26), (-0.20, 0.04, 0.245), comp], 0.0035,
         M["dark"])
    box("hbrake_compensator", comp, (0.05, 0.04, 0.02), M["iron"], 0.004)
    for s, k in SIDES:
        tube(f"hbrake_cable_{k}", [comp, (XR + 0.25, s * 0.38, 0.24), (XR + 0.06, s * 0.56, ZW - 0.035),
                                   (XR + 0.02, s * 0.60, ZW - 0.04)], 0.0035, M["dark"])


def build_brake_lines(M):
    """Rigid steel lines along the floor and rubber hoses to the wheels (fig. 9.1). Routes are
    schematic: the manual gives the scheme, not the exact path."""
    r, rh = 0.0025, 0.005
    m0 = (0.95, 0.36, 0.69)  # outlet under the master cylinder
    drop = (0.955, 0.38, 0.33)
    tube("bline_master_drop", [m0, (0.955, 0.37, 0.55), drop], r, M["iron"])
    # front left: short rigid line and hose to the caliper
    a = math.radians(40)
    for s, k in SIDES:
        cal = (XF - 0.105 * math.sin(a) - 0.02, s * (HALF_T - 0.045), ZW + 0.105 * math.cos(a) - 0.01)
        start = (1.10, s * 0.45, 0.36)
        if s > 0:
            tube("bline_front_l", [drop, (1.03, 0.43, 0.34), start], r, M["iron"])
        else:
            tube("bline_front_r", [drop, (0.96, 0.0, 0.32), (0.97, -0.40, 0.33), start], r, M["iron"])
        tube(f"bline_hose_f{k}", [start, (1.14, s * 0.55, 0.42), cal], rh, M["rubber"])
    # rear: along the left longeron under the floor, across to the limiter, hose to the axle union
    tube("bline_rear", [drop, (0.93, 0.44, 0.25), (0.40, 0.45, 0.25), (-0.60, 0.45, 0.25),
                        (XR + 0.30, 0.30, 0.25), (XR + 0.30, -0.30, 0.25), (LIMITER[0] + 0.03, LIMITER[1], 0.245)],
         r, M["iron"])
    tube("bline_hose_axle", [(LIMITER[0] - 0.03, LIMITER[1], 0.245), (XR + 0.08, -0.36, 0.27), UNION_R], rh,
         M["rubber"])
    box("bline_union", UNION_R, (0.025, 0.03, 0.02), M["iron"], 0.003)
    for s, k in SIDES:
        tube(f"bline_axle_{k}", [UNION_R, (XR - 0.04, s * 0.30, ZW + 0.01),
                                 (XR - 0.04, s * 0.56, ZW + 0.02), (XR - 0.01, s * 0.59, ZW + 0.072)], r, M["iron"])


def build_exhaust(M):
    """Schematic exhaust line from the manifold downpipe to the tailpipe: intermediate pipe,
    middle silencer, pipe under the rear axle, rear silencer. The manual has no exhaust chapter."""
    r = 0.021
    start = (0.90, -0.215, 0.185)  # end of the manifold downpipe (engine.py)
    mid0, mid1 = -0.10, -0.55
    tube("exh_pipe_front", [start, (0.55, -0.13, 0.19), (0.10, -0.08, 0.20), (mid0 + 0.02, -0.08, 0.20)], r,
         M["dark"])
    cyl("exh_silencer_mid", ((mid0 + mid1) / 2, -0.08, 0.20), "X", 0.058, mid0 - mid1, M["dark"], seg=32)
    xs = -1.72
    tube("exh_pipe_rear", [(mid1 - 0.02, -0.08, 0.20), (-0.80, -0.02, 0.20), (-1.05, 0.06, 0.20),
                           (XR, 0.12, 0.20), (-1.50, 0.12, 0.215), (xs + 0.06, 0.10, 0.22)], r, M["dark"])
    for x, y in ((0.30, -0.11), (-0.80, -0.02), (-1.50, 0.12)):
        box(f"exh_hanger_{int(x * 100)}", (x, y, 0.245), (0.02, 0.02, 0.05), M["rubber"], 0.004)
    # rear silencer across the car, its outlet to the tailpipe on the left (details.py)
    cyl("exhaust_silencer_rear", (xs, 0.27, 0.225), "Y", 0.065, 0.40, M["dark"], seg=32)
    tube("exhaust_silencer_outlet", [(xs, 0.47, 0.225), (-1.86, 0.52, 0.255), (-1.975, 0.52, 0.27)], 0.0195,
         M["dark"])


def build_chassis():
    M = chassis_mats()
    build_front(M)
    build_rear(M)
    build_steering(M)
    build_handbrake(M)
    build_brake_lines(M)
    build_exhaust(M)
