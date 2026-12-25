"""Generic mesh generators used by the detail builders."""

from __future__ import annotations

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

from .meshing import mesh_from


def rounded_rect(w: float, h: float, r: float, seg: int = 6):
    """Closed 2D outline of a rounded rectangle centred at the origin."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def extrude_outline(name: str, outline, depth: float, bevel: float = 0.0, bevel_seg: int = 2):
    """Prism from a 2D outline in the local XY plane, extruded along +Z."""
    n = len(outline)
    verts = [(x, y, 0.0) for x, y in outline] + [(x, y, depth) for x, y in outline]
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    me = mesh_from(name, verts, faces)
    if bevel > 0:
        bm = bmesh.new()
        bm.from_mesh(me)
        cap_edges = [e for e in bm.edges if all(abs(v.co.z) < 1e-9 or abs(v.co.z - depth) < 1e-9 for v in e.verts)
                     and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-9]
        bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=bevel_seg, affect="EDGES", profile=0.5)
        bm.to_mesh(me)
        bm.free()
    return me


def sweep(name: str, profile, path, closed_path: bool = False, up=(0, 0, 1), cap: bool = True,
          closed_profile: bool = False):
    """Sweep a 2D profile (u along the path normal, v along 'up') along a 3D path.

    closed_profile joins the last profile point back to the first, so a solid
    section (bumper, strip, handle) becomes a closed, manifold mesh.
    """
    path = [Vector(p) for p in path]
    upv = Vector(up)
    n = len(path)
    m = len(profile)
    verts = []
    for i, p in enumerate(path):
        if closed_path:
            t = path[(i + 1) % n] - path[i - 1]
        else:
            t = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]
        t.normalize()
        nrm = t.cross(upv)
        if nrm.length < 1e-9:
            nrm = Vector((0, 1, 0))
        nrm.normalize()
        u2 = nrm.cross(t).normalized()
        for pu, pv in profile:
            verts.append(tuple(p + nrm * pu + u2 * pv))
    faces = []
    rows = n if closed_path else n - 1
    for i in range(rows):
        i2 = (i + 1) % n
        for k in range(m if closed_profile else m - 1):
            k2 = (k + 1) % m
            faces.append((i * m + k, i * m + k2, i2 * m + k2, i2 * m + k))
    if cap and not closed_path:
        faces.append(tuple(range(m - 1, -1, -1)))
        faces.append(tuple((n - 1) * m + k for k in range(m)))
    return mesh_from(name, verts, faces)


def lathe_mesh(name: str, profile, segments: int = 64, close_center: bool = False):
    """Revolve (radius, axial) profile around local +Z."""
    verts, faces = [], []
    m = len(profile)
    for i in range(segments):
        a = 2 * math.pi * i / segments
        for r, h in profile:
            verts.append((r * math.cos(a), r * math.sin(a), h))
    for i in range(segments):
        j = (i + 1) % segments
        for k in range(m - 1):
            faces.append((i * m + k, j * m + k, j * m + k + 1, i * m + k + 1))
    return mesh_from(name, verts, faces)


def place(obj: bpy.types.Object, loc, rot_euler=(0, 0, 0)):
    obj.location = loc
    obj.rotation_euler = rot_euler
    return obj


def text_mesh(name: str, body: str, size: float, depth: float, font_path: str | None = None,
              align: str = "CENTER") -> bpy.types.Mesh:
    """Convert a text string into a mesh (letters in local XY, extruded +Z)."""
    cu = bpy.data.curves.new(name + "_txt", "FONT")
    cu.body = body
    cu.size = size
    cu.extrude = depth / 2
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.resolution_u = 4
    if font_path:
        try:
            cu.font = bpy.data.fonts.load(font_path, check_existing=True)
        except RuntimeError:
            pass
    tmp = bpy.data.objects.new(name + "_tmp", cu)
    bpy.context.scene.collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), depsgraph=dg)
    me.name = name
    bpy.data.objects.remove(tmp)
    bpy.data.curves.remove(cu)
    # shift so the back face sits at z = 0
    me.transform(Matrix.Translation((0, 0, depth / 2)))
    return me


def transform_mesh(me: bpy.types.Mesh, mat: Matrix) -> bpy.types.Mesh:
    me.transform(mat)
    me.update()
    return me


def frame_to_surface(normal, up=(0, 0, 1)) -> Matrix:
    """Rotation taking local +Z to `normal` and local +Y toward `up`."""
    n = Vector(normal).normalized()
    u = Vector(up)
    x = u.cross(n)
    if x.length < 1e-6:
        x = Vector((1, 0, 0))
    x.normalize()
    y = n.cross(x).normalized()
    return Matrix((x, y, n)).transposed().to_4x4()


def arr(*a):
    return np.array(a, dtype=float)
