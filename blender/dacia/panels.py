"""Cut the lofted shell into real body panels, openings and glass.

Pipeline:
  1. Wheel arches are cut with exact booleans; the cutter walls become the
     wheelhouses.
  2. Every panel boundary is cut into the mesh with segment-limited plane
     bisects, so seams follow the true outline instead of the grid.
  3. Faces are classified into panels by their centroid, then separated.
  4. Each panel's boundary is pulled back by half the shut-line gap and
     given thickness, so shut lines read as real gaps with metal edges.
"""

from __future__ import annotations

import math

import bmesh
import bpy
import numpy as np

from . import params as P
from . import shell
from .meshing import material

GAP = 0.0036  # shut-line width (m)
SEAL = 0.016  # visible width of the windshield / backlight rubber
# door windows sit in a slim channel: the photos show a thin dark edge, not a wide rubber
SEAL_W = {"glass_f": 0.009, "glass_r": 0.009, "glass_ws": SEAL, "glass_bl": SEAL}

# --- small geometry helpers --------------------------------------------------


def point_in_poly(pt, poly) -> bool:
    x, y = pt
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def rounded(poly, radius: float, seg: int = 5):
    """Round the corners of a polygon (list of 2D points, closed)."""
    pts = [np.asarray(p, float) for p in poly]
    out = []
    n = len(pts)
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        a = p0 - p1
        b = p2 - p1
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        if la < 1e-9 or lb < 1e-9:
            out.append(tuple(p1))
            continue
        a, b = a / la, b / lb
        ang = math.acos(max(-1.0, min(1.0, float(a @ b))))
        if ang < 1e-3 or abs(ang - math.pi) < 1e-3:
            out.append(tuple(p1))
            continue
        r = min(radius, 0.45 * la * math.tan(ang / 2), 0.45 * lb * math.tan(ang / 2))
        t = r / math.tan(ang / 2)
        s0, s1 = p1 + a * t, p1 + b * t
        bis = a + b
        bis /= np.linalg.norm(bis)
        c = p1 + bis * (r / math.sin(ang / 2))
        a0 = math.atan2(*(s0 - c)[::-1])
        a1 = math.atan2(*(s1 - c)[::-1])
        da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for k in range(seg + 1):
            aa = a0 + da * k / seg
            out.append((c[0] + r * math.cos(aa), c[1] + r * math.sin(aa)))
    return out


def offset_poly(poly, d: float):
    """Offset a closed polygon inward by d (positive = inward)."""
    p = np.asarray(poly, float)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    sgn = 1.0 if area > 0 else -1.0  # CCW: inward normal is left of the edge
    out = []
    n = len(p)
    for i in range(n):
        e0 = p[i] - p[i - 1]
        e1 = p[(i + 1) % n] - p[i]
        ns = []
        for e in (e0, e1):
            L = np.linalg.norm(e)
            if L > 1e-9:
                ns.append(sgn * np.array([-e[1], e[0]]) / L)
        nv = sum(ns) / max(len(ns), 1)
        L = np.linalg.norm(nv)
        nv = nv / L if L > 1e-9 else nv
        out.append(tuple(p[i] + nv * d))
    return out


def sample(fn, x0: float, x1: float, n: int = 12):
    return [(float(x), float(fn(x))) for x in np.linspace(x0, x1, n)]


# --- outlines -----------------------------------------------------------------

X_DOOR_F = 0.845  # front door leading edge (camera-matched 0.84)
X_B = -0.200  # B-pillar shut line
X_DOOR_R = -1.060  # rear door trailing edge at the beltline
Z_DOOR_BOTTOM = 0.400
ARCH_LIP = 0.030  # REC: strip of rear wing left around the arch; the rear door's cut follows it
X_LIP_END = -0.80  # forward end of the lip / sill split below the rear door


def rear_door_arc(n: int = 12):
    """Lower rear edge of the rear door: an arc concentric with the rear wheel arch."""
    R = P.ARCH_R_R + ARCH_LIP
    a0 = math.atan2(math.sqrt(R**2 - (X_DOOR_R - P.X_AXLE_R) ** 2), X_DOOR_R - P.X_AXLE_R)
    a1 = math.asin((Z_DOOR_BOTTOM + 0.005 - P.ARCH_Z) / R)
    return [(P.X_AXLE_R + R * math.cos(a), P.ARCH_Z + R * math.sin(a)) for a in np.linspace(a0, a1, n)]
HOOD_HALF = 0.712
X_HOOD_REAR = P.X_COWL + 0.065
TRUNK_HALF = 0.690
X_TRUNK_FRONT = P.X_BL_BASE - 0.045
Z_TRUNK_REAR = 0.805


UNDER_DROP = 0.005  # paint / underbody split, just below the sill crease
END_PANEL_HALF = 0.70  # front / rear panel half-width where they meet the wings


def z_underbody(x: float) -> float:
    """Height of the paint / underbody split at station x.

    Follows the sill, and rises through the rounded end caps the way the
    section itself does there (shell.apply_inset lifts the bottom by ~d).
    """
    rf, rr = P.END_RADIUS_F, P.END_RADIUS_R
    x0, x1 = P.X_FACE_R + rr, P.X_FACE_F - rf
    d = 0.0
    if x > x1:
        d = rf * (1 - math.cos(math.asin(min(1.0, (x - x1) / rf))))
    elif x < x0:
        d = rr * (1 - math.cos(math.asin(min(1.0, (x0 - x) / rr))))
    return float(P.sill_z(min(max(x, x0), x1))) - UNDER_DROP + 0.9 * d


def zt_of(x):
    return shell.corner(x)[3]


def zbelt_of(x):
    return shell.corner(x)[1]


def yt_of(x):
    return shell.corner(x)[2]


def outlines():
    """Return dict name -> (projection, polygon). Projection: 'xz' side, 'xy' top, 'yz' rear."""
    o = {}
    top = 1.9
    o["door_f"] = ("xz", rounded([(X_DOOR_F, Z_DOOR_BOTTOM), (X_DOOR_F - 0.012, top), (X_B, top),
                                   (X_B, Z_DOOR_BOTTOM)], 0.035))
    o["door_r"] = ("xz", rounded([(X_B, Z_DOOR_BOTTOM), (X_B, top), (X_DOOR_R + 0.01, top),
                                   ] + rear_door_arc(), 0.035))
    # Side glass: below the roof corner, above the beltline, inside the frames.
    m_top, m_belt = 0.036, 0.014
    xa = P.X_COWL - 0.12
    front_top = sample(lambda x: zt_of(x) - m_top, X_B + 0.032, xa, 16)
    front_low = sample(lambda x: zbelt_of(x) + m_belt, xa, X_B + 0.032, 8)
    o["glass_f"] = ("xz", rounded(front_top + front_low, 0.045, 4))
    xr_top, xr_belt = X_DOOR_R + 0.085, X_DOOR_R + 0.035
    rear_top = sample(lambda x: zt_of(x) - m_top, xr_top, X_B - 0.032, 12)
    rear_low = sample(lambda x: zbelt_of(x) + m_belt, X_B - 0.032, xr_belt, 8)
    o["glass_r"] = ("xz", rounded(rear_top + rear_low, 0.05, 4))
    # Windshield / backlight in plan view.
    ws_x0, ws_x1 = P.X_WS_TOP + 0.035, P.X_COWL - 0.030
    edge = sample(lambda x: yt_of(x) - 0.052, ws_x1, ws_x0, 10)
    o["glass_ws"] = ("xy", rounded(edge + [(x, -y) for x, y in reversed(edge)], 0.05, 4))
    bl_x0, bl_x1 = P.X_BL_BASE + 0.035, P.X_BL_TOP - 0.035
    edge = sample(lambda x: yt_of(x) - 0.075, bl_x1, bl_x0, 10)
    o["glass_bl"] = ("xy", rounded(edge + [(x, -y) for x, y in reversed(edge)], 0.06, 4))
    for k in ("glass_f", "glass_r", "glass_ws", "glass_bl"):
        o[k + "_in"] = (o[k][0], offset_poly(o[k][1], SEAL_W[k]))
    return o


# --- bisect ---------------------------------------------------------------------

AX = {"x": 0, "y": 1, "z": 2}


def bisect_polyline(bm, poly2d, proj: str, pred, closed=True, margin=0.03):
    a, b = AX[proj[0]], AX[proj[1]]
    pts = list(poly2d) + ([poly2d[0]] if closed else [])
    for p, q in zip(pts[:-1], pts[1:]):
        p, q = np.asarray(p), np.asarray(q)
        d = q - p
        L = np.linalg.norm(d)
        if L < 1e-6:
            continue
        n2 = np.array([-d[1], d[0]]) / L
        lo = np.minimum(p, q) - margin
        hi = np.maximum(p, q) + margin
        faces = []
        for f in bm.faces:
            c = f.calc_center_median()
            # Test the face's own extent, not its centre: the boolean arch cuts leave long
            # slivers whose centre lies away from the line they cross.
            ca = [v.co[a] for v in f.verts]
            cb = [v.co[b] for v in f.verts]
            if max(ca) < lo[0] or min(ca) > hi[0] or max(cb) < lo[1] or min(cb) > hi[1]:
                continue
            if pred(f, c):
                faces.append(f)
        if not faces:
            continue
        verts = {v for f in faces for v in f.verts}
        edges = {e for f in faces for e in f.edges}
        no = [0.0, 0.0, 0.0]
        co = [0.0, 0.0, 0.0]
        no[a], no[b] = float(n2[0]), float(n2[1])
        co[a], co[b] = float(p[0]), float(p[1])
        bmesh.ops.bisect_plane(bm, geom=list(verts) + list(edges) + faces, dist=1e-7,
                               plane_co=co, plane_no=no)


# --- main entry -------------------------------------------------------------------

PANELS = [
    "body", "roof", "front_panel", "rear_panel", "underbody", "wheelhouse",
    "hood", "trunk",
    "fender_fl", "fender_fr", "quarter_rl", "quarter_rr",
    "door_fl", "door_fr", "door_rl", "door_rr",
    "glass_ws", "glass_bl", "glass_fl", "glass_fr", "glass_rl", "glass_rr",
]
REGION_WHEELHOUSE = 9


def cut_arches(obj):
    """Exact boolean wheel-arch cuts. Cutter faces become the wheelhouses."""
    cutters = []
    for x, r in ((P.X_AXLE_F, P.ARCH_R_F), (P.X_AXLE_R, P.ARCH_R_R)):
        for side in (1, -1):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=96, radius1=r, radius2=r, depth=0.42)
            bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0),
                             matrix=__import__("mathutils").Matrix.Rotation(math.pi / 2, 3, "X"))
            bmesh.ops.translate(bm, verts=bm.verts, vec=(x, side * (0.60 + 0.21), P.ARCH_Z))
            me = bpy.data.meshes.new("arch_cutter")
            bm.to_mesh(me)
            bm.free()
            attr = me.attributes.new("region", "INT", "FACE")
            attr.data.foreach_set("value", [REGION_WHEELHOUSE] * len(me.polygons))
            attr = me.attributes.new("station", "INT", "FACE")
            attr.data.foreach_set("value", [0] * len(me.polygons))
            co = bpy.data.objects.new("arch_cutter", me)
            bpy.context.scene.collection.objects.link(co)
            cutters.append(co)
    from .meshing import apply_modifiers

    for c in cutters:
        mod = obj.modifiers.new("arch", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT"
        mod.object = c
    apply_modifiers(obj)
    for c in cutters:
        bpy.data.objects.remove(c)


def classify(bm) -> None:
    reg = bm.faces.layers.int.get("region")
    sta = bm.faces.layers.int.get("station")
    pan = bm.faces.layers.int.get("panel") or bm.faces.layers.int.new("panel")
    seal = bm.faces.layers.int.get("seal") or bm.faces.layers.int.new("seal")
    ol = outlines()

    def side_of(c):
        return "l" if c.y > 0 else "r"

    for f in bm.faces:
        c = f.calc_center_median()
        r, s = f[reg], f[sta]
        x, y, z = c.x, c.y, c.z
        ay = abs(y)
        name = "body"
        if r == REGION_WHEELHOUSE:
            name = "wheelhouse"
        elif r == shell.REGION_LOWER and s in (shell.CAP_FILLET_F, shell.CAP_FILLET_R) and z < z_underbody(x):
            name = "underbody"
        elif s == shell.CAP_FACE_F or (s == shell.CAP_FILLET_F and r == shell.REGION_LOWER and ay < END_PANEL_HALF):
            name = "front_panel"
        elif s == shell.CAP_FILLET_R and r == shell.REGION_LOWER and ay < END_PANEL_HALF:
            name = "rear_panel"
        elif s == shell.CAP_FACE_R:
            name = "trunk" if (z > Z_TRUNK_REAR and ay < TRUNK_HALF) else "rear_panel"
        elif r == shell.REGION_TOP:
            if point_in_poly((x, y), ol["glass_ws"][1]):
                name = "glass_ws"
            elif point_in_poly((x, y), ol["glass_bl"][1]):
                name = "glass_bl"
            elif x > X_HOOD_REAR and ay < HOOD_HALF:
                name = "hood"
            elif x < X_TRUNK_FRONT and ay < TRUNK_HALF:
                name = "trunk"
            elif x > X_HOOD_REAR - 0.02 and ay >= HOOD_HALF:
                name = "fender_f" + side_of(c)
            elif x < X_TRUNK_FRONT + 0.02 and ay >= TRUNK_HALF:
                name = "quarter_r" + side_of(c)
            else:
                name = "roof"
        else:
            if r == shell.REGION_LOWER and z < z_underbody(x):
                name = "underbody"
            elif point_in_poly((x, z), ol["glass_f"][1]) and r == shell.REGION_SIDE:
                name = "glass_f" + side_of(c)
            elif point_in_poly((x, z), ol["glass_r"][1]) and r == shell.REGION_SIDE:
                name = "glass_r" + side_of(c)
            elif point_in_poly((x, z), ol["door_f"][1]):
                name = "door_f" + side_of(c)
            elif point_in_poly((x, z), ol["door_r"][1]):
                name = "door_r" + side_of(c)
            elif x >= X_DOOR_F - 0.02:
                name = "fender_f" + side_of(c)
            elif (x <= X_DOOR_R + 0.02 and z > 0.0) or (x < X_LIP_END and z > Z_DOOR_BOTTOM):
                name = "quarter_r" + side_of(c)
            else:
                name = "body"
        f[pan] = PANELS.index(name)
        f[seal] = 0
        if name.startswith("glass"):
            key = {"glass_ws": "glass_ws", "glass_bl": "glass_bl"}.get(name, name[:7])
            proj, poly = ol[key + "_in"]
            pt = (x, y) if proj == "xy" else (x, z)
            f[seal] = 0 if point_in_poly(pt, poly) else 1


def cut_panels(bm) -> None:
    reg = bm.faces.layers.int.get("region")
    sta = bm.faces.layers.int.get("station")
    ol = outlines()

    def sidep(f, c):
        return f[reg] in (shell.REGION_LOWER, shell.REGION_SIDE) and abs(c.y) > 0.45

    def sidegl(f, c):
        return f[reg] == shell.REGION_SIDE

    def topp(f, c):
        return f[reg] == shell.REGION_TOP and f[sta] in (shell.CAP_MAIN, shell.CAP_FILLET_F, shell.CAP_FILLET_R)

    for key in ("door_f", "door_r"):
        bisect_polyline(bm, ol[key][1], "xz", sidep)
    # rear wing lip around the arch against the sill, under the rear door's corner
    x_arch = P.X_AXLE_R + math.sqrt(P.ARCH_R_R**2 - (Z_DOOR_BOTTOM - P.ARCH_Z) ** 2)
    bisect_polyline(bm, [(x_arch - 0.02, Z_DOOR_BOTTOM), (X_LIP_END, Z_DOOR_BOTTOM)], "xz", sidep,
                    closed=False, margin=0.01)

    # paint / underbody split: a clean line instead of a per-face staircase
    def lowp(f, c):
        return f[reg] == shell.REGION_LOWER and f[sta] not in (shell.CAP_FACE_F, shell.CAP_FACE_R)

    under = sample(z_underbody, P.X_FACE_R, P.X_FACE_F, 90)
    bisect_polyline(bm, under, "xz", lowp, closed=False, margin=0.02)

    # front / rear panel against the wings, across the rounded corners
    def filletp(f, c):
        return f[reg] == shell.REGION_LOWER and f[sta] in (shell.CAP_FILLET_F, shell.CAP_FILLET_R)

    xf1 = P.X_FACE_F - P.END_RADIUS_F - 0.02
    xr1 = P.X_FACE_R + P.END_RADIUS_R + 0.02
    for sgn in (1, -1):
        bisect_polyline(bm, [(xf1, sgn * END_PANEL_HALF), (P.X_FACE_F + 0.02, sgn * END_PANEL_HALF)], "xy",
                        filletp, closed=False)
        bisect_polyline(bm, [(P.X_FACE_R - 0.02, sgn * END_PANEL_HALF), (xr1, sgn * END_PANEL_HALF)], "xy",
                        filletp, closed=False)
    for key in ("glass_f", "glass_r", "glass_f_in", "glass_r_in"):
        bisect_polyline(bm, ol[key][1], "xz", sidegl)
    for key in ("glass_ws", "glass_bl", "glass_ws_in", "glass_bl_in"):
        bisect_polyline(bm, ol[key][1], "xy", topp)
    # hood: rear edge + both side edges; trunk likewise
    xf = P.X_FACE_F + 0.01
    bisect_polyline(bm, [(X_HOOD_REAR, -HOOD_HALF), (X_HOOD_REAR, HOOD_HALF)], "xy", topp, closed=False)
    for sgn in (1, -1):
        bisect_polyline(bm, [(X_HOOD_REAR, sgn * HOOD_HALF), (xf, sgn * HOOD_HALF)], "xy", topp, closed=False)
        bisect_polyline(bm, [(X_TRUNK_FRONT, sgn * TRUNK_HALF), (P.X_FACE_R - 0.01, sgn * TRUNK_HALF)], "xy",
                        topp, closed=False)
    bisect_polyline(bm, [(X_TRUNK_FRONT, -TRUNK_HALF), (X_TRUNK_FRONT, TRUNK_HALF)], "xy", topp, closed=False)

    # trunk lid's lower edge on the rear panel
    def rearp(f, c):
        return f[sta] == shell.CAP_FACE_R

    bisect_polyline(bm, [(-TRUNK_HALF, Z_TRUNK_REAR), (TRUNK_HALF, Z_TRUNK_REAR)], "yz", rearp, closed=False,
                    margin=0.05)
    for sgn in (1, -1):
        bisect_polyline(bm, [(sgn * TRUNK_HALF, Z_TRUNK_REAR), (sgn * TRUNK_HALF, 1.2)], "yz", rearp,
                        closed=False, margin=0.05)


def shrink_boundary(bm, dist: float) -> None:
    """Pull open boundaries back along the surface by dist (half the gap)."""
    moves = {}
    for v in bm.verts:
        bedges = [e for e in v.link_edges if e.is_boundary]
        if len(bedges) != 2:
            continue
        a = bedges[0].other_vert(v).co
        b = bedges[1].other_vert(v).co
        t = (b - a)
        if t.length < 1e-9:
            continue
        t.normalize()
        n = v.normal
        inward = n.cross(t)
        fc = sum((f.calc_center_median() for f in v.link_faces), v.co * 0) / max(1, len(v.link_faces))
        if inward.dot(fc - v.co) < 0:
            inward = -inward
        moves[v] = inward.normalized() * dist
    for v, d in moves.items():
        v.co += d


def separate(obj) -> dict[str, bpy.types.Object]:
    """Split obj by its 'panel' face attribute into named objects."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    pan = bm.faces.layers.int.get("panel")
    ids = sorted({f[pan] for f in bm.faces})
    out = {}
    for pid in ids:
        sub = bm.copy()
        lay = sub.faces.layers.int.get("panel")
        bmesh.ops.delete(sub, geom=[f for f in sub.faces if f[lay] != pid], context="FACES")
        bmesh.ops.delete(sub, geom=[v for v in sub.verts if not v.link_faces], context="VERTS")
        name = PANELS[pid]
        m = bpy.data.meshes.new(name)
        sub.to_mesh(m)
        sub.free()
        o = bpy.data.objects.new(name, m)
        bpy.context.scene.collection.objects.link(o)
        out[name] = o
    bm.free()
    bpy.data.objects.remove(obj)
    return out


THICKNESS = {
    "door": 0.085, "hood": 0.035, "trunk": 0.035, "fender": 0.012, "quarter": 0.012,
    "roof": 0.010, "body": 0.010, "front_panel": 0.010, "rear_panel": 0.010,
}


def finish_panel(o: bpy.types.Object, name: str) -> None:
    """Gap, thickness, rounded edges and materials for one panel."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    if not name.startswith(("glass", "wheelhouse", "underbody")):
        shrink_boundary(bm, GAP / 2)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()

    if name.startswith("glass"):
        glass_with_seal(o)
        return
    if name == "wheelhouse":
        o.data.materials.append(material("plastic_black", (0.02, 0.02, 0.02, 1), roughness=0.8))
        return
    if name == "underbody":
        o.data.materials.append(material("underbody", (0.05, 0.05, 0.055, 1), roughness=0.85))
        return

    key = name.split("_")[0] if name.split("_")[0] in THICKNESS else name
    th = THICKNESS.get(key, 0.010)
    if name in ("front_panel", "rear_panel"):
        o.data.materials.append(material("paint_body", (0.50, 0.62, 0.74, 1), roughness=0.25))
        return
    sol = o.modifiers.new("thickness", "SOLIDIFY")
    sol.thickness = th
    sol.offset = -1.0
    sol.use_even_offset = False
    sol.use_quality_normals = True
    sol.thickness_clamp = 2.0
    sol.use_rim = True
    sol.use_rim_only = name.startswith("door")  # doors keep an open back for the trim panel
    bev = o.modifiers.new("edges", "BEVEL")
    bev.width = 0.0018
    bev.segments = 2
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(55)
    bev.harden_normals = False
    o.data.materials.append(material("paint_body", (0.50, 0.62, 0.74, 1), roughness=0.25))


def glass_with_seal(o: bpy.types.Object) -> None:
    """Glass pane with its rubber surround (faces flagged 'seal' at classification)."""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    lay = bm.faces.layers.int.get("seal")
    bm.normal_update()
    moved = set()
    for f in bm.faces:
        f.material_index = 1 if (lay and f[lay]) else 0
    # the pane sits slightly behind the rubber lip
    for f in bm.faces:
        if f.material_index == 0:
            for v in f.verts:
                if v not in moved and all(lf.material_index == 0 for lf in v.link_faces):
                    v.co -= v.normal * 0.003
                    moved.add(v)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material("glass", (0.6, 0.7, 0.72, 0.25), roughness=0.02, alpha=0.25))
    me.materials.append(material("rubber_black", (0.015, 0.015, 0.015, 1), roughness=0.7))
    me.shade_smooth()
    if o.name in DOOR_GLASS:
        split_window(o)


DOOR_GLASS = ("glass_fl", "glass_fr", "glass_rl", "glass_rr")


def split_window(o: bpy.types.Object) -> bpy.types.Object:
    """Door glass: the pane becomes its own object (window_xx) so it can wind down;
    the rubber surround stays on the door."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    pane = bm.copy()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 0], context="FACES")
    bmesh.ops.delete(pane, geom=[f for f in pane.faces if f.material_index != 0], context="FACES")
    for b in (bm, pane):
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    m = bpy.data.meshes.new("window_" + o.name[6:])
    pane.to_mesh(m)
    pane.free()
    m.materials.append(o.data.materials[0])
    m.shade_smooth()
    w = bpy.data.objects.new("window_" + o.name[6:], m)
    bpy.context.scene.collection.objects.link(w)
    return w


def build_body(shell_obj: bpy.types.Object) -> dict[str, bpy.types.Object]:
    cut_arches(shell_obj)
    bm = bmesh.new()
    bm.from_mesh(shell_obj.data)
    cut_panels(bm)
    bmesh.ops.dissolve_degenerate(bm, dist=2e-5, edges=bm.edges)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    bm.normal_update()
    classify(bm)
    bm.to_mesh(shell_obj.data)
    bm.free()
    parts = separate(shell_obj)
    for name, o in parts.items():
        finish_panel(o, name)
    return parts
