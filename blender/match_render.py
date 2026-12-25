"""Render the model from a solved photo camera and blend it over the photo.

blender -b --factory-startup -P blender/match_render.py -- <solved.json> <out.png> [scale]

The output shows the photo with the model's silhouette and shading laid on
top at 50 %, which makes proportional differences easy to read.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

from dacia import build  # noqa: E402


def rotvec_matrix(rv):
    v = Vector(rv)
    angle = v.length
    if angle < 1e-12:
        return Matrix.Identity(3)
    return Matrix.Rotation(angle, 3, v.normalized())


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:]
    cam_cfg = json.loads(Path(argv[0]).read_text(encoding="utf-8"))
    out = Path(argv[1])
    scale = float(argv[2]) if len(argv) > 2 else 0.5
    W, H = cam_cfg["size"]

    build.reset_scene()
    build.build_car(preview=True)

    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = int(W * scale), int(H * scale)
    sc.render.film_transparent = True

    cd = bpy.data.cameras.new("match")
    cd.sensor_fit = "HORIZONTAL"
    cd.sensor_width = 36.0
    cd.lens = cam_cfg["focal_px"] * 36.0 / W
    cam = bpy.data.objects.new("match", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    R = rotvec_matrix(cam_cfg["rotvec"])
    cam.matrix_world = Matrix.Translation(Vector(cam_cfg["position"])) @ R.to_4x4()

    tmp = out.with_name(out.stem + "_model.png")
    sc.render.filepath = str(tmp)
    bpy.ops.render.render(write_still=True)

    # Composite with Blender's bundled image API (no PIL inside Blender).
    photo = bpy.data.images.load(str(ROOT / cam_cfg["image"]))
    photo.scale(sc.render.resolution_x, sc.render.resolution_y)
    model = bpy.data.images.load(str(tmp))
    import numpy as np

    p = np.array(photo.pixels[:]).reshape(-1, 4)
    m = np.array(model.pixels[:]).reshape(-1, 4)
    a = m[:, 3:4] * 0.55
    rgb = p[:, :3] * (1 - a) + m[:, :3] * a
    res = bpy.data.images.new("cmp", sc.render.resolution_x, sc.render.resolution_y)
    res.pixels = np.hstack([rgb, np.ones((len(rgb), 1))]).ravel().tolist()
    res.filepath_raw = str(out)
    res.file_format = "PNG"
    res.save()


main()
