"""Assemble the full car in the current Blender scene."""

from __future__ import annotations

import bpy

from . import params as P
from . import shell
from .meshing import cleanup, grid_mesh, material, new_object, shade_smooth


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_shell() -> bpy.types.Object:
    grid, tags, sts = shell.build_grid()
    mesh = grid_mesh("body_shell", grid, closed_ring=True, face_tags=tags,
                     station_tags=shell.row_codes(sts))
    cleanup(mesh)
    return new_object("body_shell", mesh)


def build_body():
    from . import panels

    return panels.build_body(build_shell())


def build_wheels_preview() -> None:
    from .meshing import lathe, mesh_from

    r = P.TIRE_DIAMETER / 2
    w = P.TIRE_WIDTH
    prof = [(0.17, -w / 2), (r - 0.02, -w / 2), (r, -w / 2 + 0.03), (r, w / 2 - 0.03),
            (r - 0.02, w / 2), (0.17, w / 2)]
    v, f = lathe(prof, 48, "Y")
    mat = material("tire", (0.03, 0.03, 0.03, 1), roughness=0.9)
    for x, t in ((P.X_AXLE_F, P.TRACK_F), (P.X_AXLE_R, P.TRACK_R)):
        for side in (1, -1):
            m = mesh_from("tire", v, f)
            o = new_object(f"tire_{'f' if x > 0 else 'r'}{'l' if side > 0 else 'r'}", m)
            o.location = (x, side * t / 2, P.WHEEL_Z)
            m.materials.append(mat)


def build_car(preview: bool = False) -> None:
    from . import details

    build_body()
    details.build_details()
