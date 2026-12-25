"""Reference dimensions and body-line keyframes for the Dacia 1310 sedan.

Units are metres. Frame: X forward, Y to the car's left, Z up. The origin is
on the ground, halfway between the axles.

Status of each value (see docs/FIDELITY.md):
  DOC  documented: FIA homologation A-5151 (1983), pp. 1–2
  REF  reference data for the Renault 12 platform, cross-checked
  REC  reconstructed from photographs (camera-matched overlays)
"""

from __future__ import annotations

from .curves import Pchip

# --- Documented / reference dimensions -------------------------------------
LENGTH = 4.348  # DOC overall length, bumpers included
WIDTH = 1.636  # DOC overall body width
WHEELBASE = 2.441  # DOC
HEIGHT = 1.440  # REF unladen height 1.430–1.435; photo match suggests ≈1.44
TRACK_F = 1.312  # REF
TRACK_R = 1.312  # REF
TIRE_DIAMETER = 0.580  # REF 155 SR 13 (≈ 155/80 R13)
TIRE_WIDTH = 0.157
RIM_DIAMETER = 13 * 0.0254
WHEEL_Z = TIRE_DIAMETER / 2 - 0.006  # loaded radius

X_AXLE_F = WHEELBASE / 2
X_AXLE_R = -WHEELBASE / 2

# --- Reconstructed overall layout ------------------------------------------
FRONT_OVERHANG = 0.800  # REC axle → front bumper face
X_BUMPER_F = X_AXLE_F + FRONT_OVERHANG
X_BUMPER_R = X_BUMPER_F - LENGTH
X_FACE_F = X_BUMPER_F - 0.065  # front body face behind the bumper
X_FACE_R = X_BUMPER_R + 0.055  # rear panel behind the bumper
HALF_W = WIDTH / 2

X_COWL = 0.900  # REC windshield base on the centre line (A-pillar base ≈ 0.83 at the side)
X_WS_TOP = 0.500  # REC windshield top on the centre line (corners ≈ 0.47)
X_BL_TOP = -1.200  # REC backlight top on the centre line (corners ≈ -1.24)
X_BL_BASE = -1.570  # REC backlight base / trunk front (corners ≈ -1.61)

ARCH_R_F = 0.355
ARCH_R_R = 0.350
ARCH_Z = WHEEL_Z + 0.025

FLOOR_Z = 0.165  # underbody plane (ground clearance ≈ 0.12 at the lowest points)

# --- Body-line keyframes (x → value) ---------------------------------------
# Height of the shoulder (top of the body side, beltline at the cabin).
belt_z = Pchip([
    (X_FACE_F, 0.775),
    (1.55, 0.832),
    (1.00, 0.885),
    (0.50, 0.910),
    (-0.30, 0.925),
    (-1.10, 0.945),
    (-1.60, 0.950),
    (-2.00, 0.922),
    (X_FACE_R, 0.862),
])

# Centre-line height of the deck surfaces (hood, cowl, trunk lid).
# The trunk lid falls toward the rear spoiler lip (camera-matched, REC).
deck_z = Pchip([
    (X_FACE_F, 0.797),
    (1.60, 0.862),
    (1.20, 0.897),
    (X_COWL, 0.925),
    (0.0, 0.940),
    (X_BL_BASE, 1.000),
    (-1.90, 0.978),
    (-2.20, 0.935),
    (X_FACE_R, 0.905),
])

# Lowest edge of the body side (sill / valances).
sill_z = Pchip([
    (X_FACE_F, 0.375),
    (1.75, 0.360),
    (1.30, 0.330),
    (0.70, 0.310),
    (-0.90, 0.310),
    (-1.40, 0.335),
    (-1.95, 0.375),
    (X_FACE_R, 0.400),
])

# Maximum half width of the body side.
side_y = Pchip([
    (X_FACE_F, 0.802),
    (1.70, 0.812),
    (1.20, 0.817),
    (0.0, HALF_W),
    (-1.40, 0.817),
    (-1.95, 0.812),
    (X_FACE_R, 0.800),
])

# Height of the widest point of the side section.
side_mid_z = Pchip([(X_FACE_F, 0.560), (0.0, 0.600), (X_FACE_R, 0.640)])

# Roof / glasshouse. The roof centre line between the windshield and backlight.
roof_z = Pchip([
    (X_WS_TOP, 1.420),
    (0.00, 1.437),
    (-0.40, HEIGHT),
    (-0.80, 1.430),
    (X_BL_TOP, 1.405),
])

# Half width of the glasshouse at the top (roof side / drip rail) and at the
# beltline (side glass base). Their difference is the tumblehome.
gh_top_y = Pchip([
    (X_COWL, 0.700),
    (X_WS_TOP, 0.655),
    (-0.40, 0.645),
    (X_BL_TOP, 0.635),
    (X_BL_BASE, 0.690),
])
gh_base_y = Pchip([(1.0, 0.765), (0.0, 0.770), (-1.5, 0.765)])

ROOF_CROWN = 0.036  # roof centre above its side edges
WS_CROWN = 0.050  # windshield centre above the A-pillars
BL_CROWN = 0.045
HOOD_CROWN = 0.022
TRUNK_CROWN = 0.018

# Rounded corners where the side meets the front face and the rear panel.
END_RADIUS_F = 0.060
END_RADIUS_R = 0.055
