import * as THREE from "three";

/**
 * Physically based replacements for the Blender material names.
 * Colours are sRGB hex values; three converts them to linear.
 */
export type MatName =
  | "paint_body"
  | "glass"
  | "rubber_black"
  | "plastic_black"
  | "plastic_black_matte"
  | "chrome"
  | "reflector"
  | "lens_clear"
  | "lens_flute"
  | "lens_amber"
  | "lens_red"
  | "tire"
  | "steel_rim"
  | "plate_white"
  | "plate_ink"
  | "plate_blue"
  | "grille_back"
  | "interior_fabric"
  | "interior_dark"
  | "metal_dark"
  | "underbody"
  | "cast_iron"
  | "aluminium_cast"
  | "radiator_core"
  | "ceramic_white"
  | "plastic_translucent";

/** Light blue solid paint, sampled from the reference photographs under daylight. */
export const PAINT_COLOR = "#9bb0c6";

function phys(p: THREE.MeshPhysicalMaterialParameters) {
  return new THREE.MeshPhysicalMaterial(p);
}

export function createMaterials(): Record<MatName, THREE.MeshPhysicalMaterial> {
  return {
    paint_body: phys({
      color: PAINT_COLOR,
      metalness: 0.0,
      roughness: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.045,
      specularIntensity: 0.6,
      envMapIntensity: 1.0,
    }),
    // Period glass is lightly green-tinted; with an empty cabin a bright reflection reads as milky,
    // so the reflection is kept moderate and the tint carries the look.
    glass: phys({
      color: "#0f1a1a",
      metalness: 0,
      roughness: 0.015,
      transparent: true,
      opacity: 0.5,
      specularIntensity: 0.8,
      ior: 1.52,
      envMapIntensity: 0.75,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    rubber_black: phys({ color: "#0c0c0d", roughness: 0.78, metalness: 0 }),
    plastic_black: phys({ color: "#111214", roughness: 0.48, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
    plastic_black_matte: phys({ color: "#18191b", roughness: 0.72, metalness: 0 }),
    chrome: phys({ color: "#f2f3f5", metalness: 1, roughness: 0.055, envMapIntensity: 1.2 }),
    reflector: phys({ color: "#f7f7f8", metalness: 1, roughness: 0.03, envMapIntensity: 1.8 }),
    lens_clear: phys({
      color: "#f4f8ff",
      metalness: 0,
      roughness: 0.03,
      transparent: true,
      opacity: 0.12,
      specularIntensity: 1,
      envMapIntensity: 1.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    // vertical flutes moulded into the headlamp glass: barely visible, they only break up the reflection
    lens_flute: phys({
      color: "#f4f8ff",
      metalness: 0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.06,
      specularIntensity: 0.5,
      envMapIntensity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    lens_amber: phys({
      color: "#ff8a12",
      metalness: 0,
      roughness: 0.08,
      transmission: 0.75,
      thickness: 0.004,
      ior: 1.49,
      transparent: true,
      attenuationColor: new THREE.Color("#ff7a00"),
      attenuationDistance: 0.01,
      side: THREE.DoubleSide,
    }),
    lens_red: phys({
      color: "#c0101a",
      metalness: 0,
      roughness: 0.08,
      transmission: 0.7,
      thickness: 0.004,
      ior: 1.49,
      transparent: true,
      attenuationColor: new THREE.Color("#b00010"),
      attenuationDistance: 0.008,
      side: THREE.DoubleSide,
    }),
    tire: phys({ color: "#161617", roughness: 0.92, metalness: 0, sheen: 0.2, sheenRoughness: 0.9 }),
    steel_rim: phys({ color: "#a3a8ad", metalness: 0.65, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.25 }),
    plate_white: phys({ color: "#f1f0ea", roughness: 0.35, metalness: 0.1 }),
    plate_ink: phys({ color: "#0b0b0d", roughness: 0.4 }),
    plate_blue: phys({ color: "#1d3f99", roughness: 0.4 }),
    grille_back: phys({ color: "#050506", roughness: 0.95 }),
    // beige-brown cloth of the period interiors (agreed palette; owner's reference photos)
    interior_fabric: phys({ color: "#8a6a46", roughness: 1, sheen: 0.6, sheenColor: new THREE.Color("#c29e70") }),
    interior_dark: phys({ color: "#1b1c1e", roughness: 0.8 }),
    metal_dark: phys({ color: "#3b3c3e", metalness: 0.8, roughness: 0.45 }),
    underbody: phys({ color: "#1d1e20", roughness: 0.9 }),
    // engine bay: neutral factory finishes (colours are generic, not documented)
    cast_iron: phys({ color: "#4a4d50", metalness: 0.55, roughness: 0.62 }),
    aluminium_cast: phys({ color: "#a9adb0", metalness: 0.85, roughness: 0.42 }),
    radiator_core: phys({ color: "#262728", metalness: 0.5, roughness: 0.7 }),
    ceramic_white: phys({ color: "#ecebe6", roughness: 0.3 }),
    plastic_translucent: phys({
      color: "#e9e6da",
      roughness: 0.35,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  };
}

/** Flat colours for the technical view, one per catalogue category. */
export const TECH_COLORS: Record<string, string> = {
  caroserie: "#b9c6d3",
  deschideri: "#7fa6cf",
  geamuri: "#8fd3df",
  iluminare: "#f2c14e",
  fata_spate: "#5b6470",
  roti: "#3d4249",
  habitaclu: "#d98c5f",
  motor: "#8d6fb8",
  racire: "#4aa3c9",
  alimentare: "#c9a24a",
  aprindere: "#d35f5f",
  transmisie: "#6f9b6a",
  frane: "#b85f9a",
};
