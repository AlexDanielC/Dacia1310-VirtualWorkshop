"""Build the car and export it as a compressed glTF binary for the app.

blender -b --factory-startup -P blender/export.py -- <out.glb>

Objects are grouped under one empty per catalogue part (the app's part id).
Opening panels get their empty on the hinge axis, so the app animates them
by rotating that node.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from dacia import build  # noqa: E402
from dacia import params as P  # noqa: E402

# part id -> (object-name prefixes, hinge location or None)
PARTS: dict[str, tuple[list[str], tuple[float, float, float] | None]] = {
    "caroserie": (["body", "front_panel", "rear_panel", "cowl_vent"], None),
    "pavilion": (["roof"], None),
    "podea": (["underbody", "wheelhouse"], None),
    "aripa_fs": (["fender_fl", "side_repeater_l"], None),
    "aripa_fd": (["fender_fr", "side_repeater_r"], None),
    "aripa_ss": (["quarter_rl", "side_reflector_l", "c_pillar_vent_l"], None),
    "aripa_sd": (["quarter_rr", "side_reflector_r", "c_pillar_vent_r"], None),
    # hinged at the front, by the grille: it lifts at the windscreen end (owner; DaciaClub forum)
    "capota": (["hood"], (P.X_FACE_F - 0.035, 0.0, float(P.deck_z(P.X_FACE_F - 0.035)) - 0.012)),
    "portbagaj": (["trunk", "badge_rear"], (P.X_BL_BASE - 0.055, 0.0, 0.985)),
    "portiera_fs": (["door_fl", "glass_fl", "mirror_l"], (0.838, 0.805, 0.62)),
    "portiera_fd": (["door_fr", "glass_fr", "mirror_r"], (0.838, -0.805, 0.62)),
    "portiera_ss": (["door_rl", "glass_rl"], (-0.207, 0.81, 0.62)),
    "portiera_sd": (["door_rr", "glass_rr"], (-0.207, -0.81, 0.62)),
    # nested in their doors (see NESTED): they swing with the door
    "geam_fs": (["window_fl"], None),
    "geam_fd": (["window_fr"], None),
    "geam_ss": (["window_rl"], None),
    "geam_sd": (["window_rr"], None),
    "panou_usa_fs": (["trim_fl"], None),
    "panou_usa_fd": (["trim_fr"], None),
    "panou_usa_ss": (["trim_rl"], None),
    "panou_usa_sd": (["trim_rr"], None),
    "parbriz": (["glass_ws"], None),
    "luneta": (["glass_bl"], None),
    "stergatoare": (["wiper"], None),
    "panou_faruri": (["headlamp_panel"], None),
    "grila": (["grille_", "emblem_front"], None),
    "far_si": (["headlamp_li_"], None),
    "far_se": (["headlamp_lo_"], None),
    "far_di": (["headlamp_ri_"], None),
    "far_de": (["headlamp_ro_"], None),
    "semnalizare_fs": (["indicator_fl"], None),
    "semnalizare_fd": (["indicator_fr"], None),
    "bara_fata": (["bumper_front", "bumper_guard_f"], None),
    "numar_fata": (["plate_front"], None),
    "bara_spate": (["bumper_rear"], None),
    "numar_spate": (["plate_rear"], None),
    "stop_s": (["taillight_l"], None),
    "stop_d": (["taillight_r"], None),
    "buson_rezervor": (["fuel_cap"], None),
    "toba_finala": (["exhaust"], None),
    "bord": (["dashboard"], None),
    "volan": (["steering_wheel"], None),
    "scaune": (["seat_"], None),
    "mocheta": (["floor_carpet"], None),
    # engine bay (blender/dacia/engine.py)
    "compartiment_motor": (["bay_"], None),
    "bloc_motor": (["eng_block"], None),
    "chiulasa": (["eng_head"], None),
    "capac_culbutori": (["eng_rocker_cover"], None),
    "buson_ulei": (["eng_oil_cap"], None),
    "baie_ulei": (["eng_sump"], None),
    "dop_golire_ulei": (["eng_drain_plug"], None),
    "pompa_ulei": (["eng_oil_pump"], None),
    "filtru_ulei": (["eng_oil_filter"], None),
    "joja_ulei": (["eng_dipstick"], None),
    "manocontact": (["eng_oil_switch"], None),
    "galerie": (["eng_manifold"], None),
    "curea_ventilator": (["eng_belt"], None),
    "pompa_apa": (["cool_pump"], None),
    "termostat": (["cool_thermostat"], None),
    "ventilator": (["cool_fan"], None),
    "radiator": (["cool_radiator"], None),
    "furtunuri_racire": (["cool_hose"], None),
    "vas_expansiune": (["cool_tank"], None),
    "termocontact": (["cool_temp_switch"], None),
    "pompa_benzina": (["fuel_pump"], None),
    "carburator": (["fuel_carb"], None),
    "filtru_aer": (["fuel_air"], None),
    "distribuitor": (["ign_distributor"], None),
    "bujii": (["ign_plug_"], None),
    "fise_bujii": (["ign_lead"], None),
    "bobina": (["ign_coil"], None),
    "alternator": (["el_alternator"], None),
    "demaror": (["el_starter"], None),
    "baterie": (["el_battery"], None),
    "cutie_sigurante": (["el_fusebox"], None),
    "ambreiaj": (["trans_clutch"], None),
    "cutie_viteze": (["trans_gearbox"], None),
    "pompa_frana": (["brake_master"], None),
    # under the car (blender/dacia/chassis.py)
    "brat_inf_fs": (["susp_fl_lower_arm"], None),
    "brat_inf_fd": (["susp_fr_lower_arm"], None),
    "brat_sup_fs": (["susp_fl_upper_arm"], None),
    "brat_sup_fd": (["susp_fr_upper_arm"], None),
    "fuzeta_fs": (["susp_fl_knuckle"], None),
    "fuzeta_fd": (["susp_fr_knuckle"], None),
    "amortizor_fs": (["susp_fl_shock"], None),
    "amortizor_fd": (["susp_fr_shock"], None),
    "arc_fs": (["susp_fl_spring"], None),
    "arc_fd": (["susp_fr_spring"], None),
    "disc_frana_fs": (["brake_fl_disc"], None),
    "disc_frana_fd": (["brake_fr_disc"], None),
    "etrier_fs": (["brake_fl_caliper"], None),
    "etrier_fd": (["brake_fr_caliper"], None),
    "bara_stab_fata": (["susp_stab_f"], None),
    "axe_planetare": (["trans_shaft_"], None),
    "punte_spate": (["rear_axle"], None),
    "brate_punte": (["rear_arms"], None),
    "arc_ss": (["susp_rl_spring"], None),
    "arc_sd": (["susp_rr_spring"], None),
    "amortizor_ss": (["susp_rl_shock"], None),
    "amortizor_sd": (["susp_rr_shock"], None),
    "tambur_ss": (["brake_rl_drum", "brake_rl_backplate"], None),
    "tambur_sd": (["brake_rr_drum", "brake_rr_backplate"], None),
    "cilindru_roata_ss": (["brake_rl_wheel_cyl"], None),
    "cilindru_roata_sd": (["brake_rr_wheel_cyl"], None),
    "bara_stab_spate": (["susp_stab_r"], None),
    "limitator_presiune": (["brake_limiter"], None),
    "caseta_directie": (["steer_rack"], None),
    "bielete_directie": (["steer_tierod"], None),
    "coloana_directie": (["steer_column"], None),
    "frana_mana": (["hbrake_"], None),
    "conducte_frana": (["bline_"], None),
    "esapament": (["exh_"], None),
}
NESTED = {
    "geam_fs": "portiera_fs", "geam_fd": "portiera_fd", "geam_ss": "portiera_ss", "geam_sd": "portiera_sd",
    "panou_usa_fs": "portiera_fs", "panou_usa_fd": "portiera_fd",
    "panou_usa_ss": "portiera_ss", "panou_usa_sd": "portiera_sd",
}
WINDOW_KEY = {"geam_fs": "fl", "geam_fd": "fr", "geam_ss": "rl", "geam_sd": "rr"}
WHEELS = {"roata_fs": "wheel_fl", "roata_fd": "wheel_fr", "roata_ss": "wheel_rl", "roata_sd": "wheel_rr"}


def world_center(objs):
    pts = []
    for o in objs:
        if o.type == "MESH" and len(o.data.vertices):
            for c in o.bound_box:
                pts.append(o.matrix_world @ Vector(c))
    if not pts:
        return Vector((0, 0, 0))
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (lo + hi) / 2


def parent_keep(child, parent):
    mw = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    child.matrix_world = mw


def fix_normals():
    """Recalculate outward normals on closed detail meshes."""
    for o in bpy.data.objects:
        if o.type != "MESH" or o.name.startswith(("glass", "body", "roof", "hood", "trunk", "door", "fender",
                                                    "quarter", "front_panel", "rear_panel", "underbody",
                                                    "wheelhouse")):
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        if all(len(e.link_faces) == 2 for e in bm.edges):
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(o.data)
        bm.free()


def organize():
    from dacia.doors import window_extras

    windows = window_extras()
    root = bpy.data.objects.new("Dacia1310", None)
    bpy.context.scene.collection.objects.link(root)
    bpy.context.view_layer.update()
    loose = [o for o in bpy.context.scene.objects if o.parent is None and o is not root]
    used = set()
    empties = {}
    for pid, (prefixes, hinge) in PARTS.items():
        members = [o for o in loose if o not in used and any(o.name.startswith(p) for p in prefixes)]
        if not members:
            print(f"WARN no objects for part {pid}")
            continue
        e = bpy.data.objects.new(pid, None)
        bpy.context.scene.collection.objects.link(e)
        e.location = Vector(hinge) if hinge else world_center(members)
        e["part"] = pid
        if pid in WINDOW_KEY and WINDOW_KEY[pid] in windows:
            w = windows[WINDOW_KEY[pid]]
            # winding motion for the app: turn by angle_deg about an X-parallel axis through pivot
            # scalars: the glTF exporter drops array properties from the extras
            e["pivot_x"], e["pivot_y"], e["pivot_z"] = (float(c) for c in w["pivot"])
            e["angle_deg"] = w["angle_deg"]
            e["fraction"] = w["fraction"]
        bpy.context.view_layer.update()
        for o in members:
            parent_keep(o, e)
            used.add(o)
        parent_keep(e, empties[NESTED[pid]] if pid in NESTED else root)
        empties[pid] = e
    for pid, wname in WHEELS.items():
        w = bpy.data.objects.get(wname)
        if w:
            w.name = pid
            w["part"] = pid
            parent_keep(w, root)
            used.add(w)
    rest = [o for o in loose if o not in used]
    for o in rest:
        if o.parent is None and o is not root:
            print(f"WARN unassigned object {o.name}")
            parent_keep(o, root)


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = Path(argv[0] if argv else "public/models/dacia1310.glb").resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    build.reset_scene()
    build.build_car()
    fix_normals()
    organize()
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_extras=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_cameras=False,
        export_lights=False,
    )
    print(f"EXPORTED {out} {out.stat().st_size / 1e6:.1f} MB")


main()
