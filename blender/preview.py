"""Quick shape preview: builds the car and renders orthographic + 3/4 views.

blender -b --factory-startup -P blender/preview.py -- <out_dir> [--blend]
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from dacia import build  # noqa: E402


def look_at(cam, target):
    d = Vector(target) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = Path(argv[0] if argv else "renders")
    out.mkdir(parents=True, exist_ok=True)

    build.reset_scene()
    build.build_car(preview=True)

    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_cavity = True
    sc.display.shading.show_shadows = False
    sc.display.shading.show_specular_highlight = True
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    sc.render.film_transparent = False
    sc.world = sc.world or bpy.data.worlds.new("w")

    cam_data = bpy.data.cameras.new("cam")
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam

    views = {
        "side": ("ORTHO", (0, -10, 0.72), (0, 0, 0.72), 4.7),
        "front": ("ORTHO", (10, 0, 0.72), (0, 0, 0.72), 2.0),
        "rear": ("ORTHO", (-10, 0, 0.72), (0, 0, 0.72), 2.0),
        "top": ("ORTHO", (0, 0, 10), (0, 0, 0), 4.7),
        "persp": ("PERSP", (4.6, -4.4, 1.55), (0.15, 0, 0.62), 0),
        "rear34": ("PERSP", (-4.8, -3.9, 1.7), (-0.2, 0, 0.65), 0),
    }
    for name, (kind, loc, tgt, scale) in views.items():
        cam_data.type = kind
        if kind == "ORTHO":
            cam_data.ortho_scale = scale
            sc.render.resolution_y = 900 if name in ("side", "top") else 1000
            sc.render.resolution_x = 1600 if name in ("side", "top") else 1000
        else:
            cam_data.lens = 50
            sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
        cam.location = loc
        if name == "top":
            cam.rotation_euler = (0, 0, 0)
        else:
            look_at(cam, tgt)
        sc.render.filepath = str(out / f"{name}.png")
        bpy.ops.render.render(write_still=True)

    if "--blend" in argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(out / "preview.blend"))


main()
