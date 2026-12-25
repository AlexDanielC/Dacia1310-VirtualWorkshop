"""Blender mesh helpers shared by the body and detail builders."""

from __future__ import annotations

import bmesh
import bpy
import numpy as np


def material(name: str, color=(0.8, 0.8, 0.8, 1.0), metallic=0.0, roughness=0.5,
             emission=None, alpha=1.0) -> bpy.types.Material:
    """Get or create a Principled material. The app replaces these by name;
    the values here only drive Blender preview renders and the glTF fallback."""
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Alpha"].default_value = alpha
        if emission is not None:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 1.0
    mat.diffuse_color = color
    if alpha < 1.0:
        mat.surface_render_method = "BLENDED"
    return mat


def new_object(name: str, mesh: bpy.types.Mesh, collection=None, parent=None) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, mesh)
    (collection or bpy.context.scene.collection).objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def grid_mesh(name: str, grid: np.ndarray, closed_ring: bool = True,
              face_tags: np.ndarray | None = None,
              station_tags: np.ndarray | None = None) -> bpy.types.Mesh:
    """Quad mesh from a [S, R, 3] lattice. Rings wrap around if closed_ring.

    face_tags (length R) is stored as the int face attribute 'region', taken
    from the ring index of each face. station_tags (length S) is stored as
    'station', taken from the station index of each face.
    """
    S, R, _ = grid.shape
    verts = grid.reshape(-1, 3)
    faces = []
    tags = []
    stags = []
    cols = R if closed_ring else R - 1
    for s in range(S - 1):
        for r in range(cols):
            r2 = (r + 1) % R
            a, b = s * R + r, s * R + r2
            c, d = (s + 1) * R + r2, (s + 1) * R + r
            faces.append((a, b, c, d))
            if face_tags is not None:
                tags.append(int(face_tags[r]))
            if station_tags is not None:
                stags.append(int(station_tags[s]))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts.tolist(), [], faces)
    if face_tags is not None:
        attr = mesh.attributes.new("region", "INT", "FACE")
        attr.data.foreach_set("value", tags)
    if station_tags is not None:
        attr = mesh.attributes.new("station", "INT", "FACE")
        attr.data.foreach_set("value", stags)
    mesh.update()
    return mesh


def cleanup(mesh: bpy.types.Mesh, merge_dist: float = 1e-5) -> None:
    """Merge collapsed vertices, drop degenerate faces, fix normals outward."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge_dist)
    bmesh.ops.dissolve_degenerate(bm, dist=merge_dist, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def shade_smooth(mesh: bpy.types.Mesh, angle_deg: float = 40.0) -> None:
    """Smooth shading with sharp edges above angle_deg (Blender 4.1+ API)."""
    mesh.shade_smooth()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    lim = np.radians(angle_deg)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim:
            e.smooth = False
    bm.to_mesh(mesh)
    bm.free()


def apply_modifiers(obj: bpy.types.Object) -> None:
    """Bake the evaluated modifier stack into the object's mesh."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    mesh = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    old = obj.data
    obj.modifiers.clear()
    obj.data = mesh
    if old.users == 0:
        bpy.data.meshes.remove(old)


def lathe(profile: list[tuple[float, float]], segments: int = 64, axis: str = "Y") -> tuple[list, list]:
    """Revolve a (radius, height) profile around an axis. Returns (verts, faces)."""
    verts, faces = [], []
    n = len(profile)
    for i in range(segments):
        a = 2 * np.pi * i / segments
        c, s = np.cos(a), np.sin(a)
        for r, h in profile:
            if axis == "Y":
                verts.append((r * c, h, r * s))
            elif axis == "Z":
                verts.append((r * c, r * s, h))
            else:
                verts.append((h, r * c, r * s))
    for i in range(segments):
        j = (i + 1) % segments
        for k in range(n - 1):
            faces.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    return verts, faces


def mesh_from(name: str, verts, faces) -> bpy.types.Mesh:
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    mesh.update()
    return mesh
