import * as THREE from "three";
import type { CameraPose } from "./Viewer";

/** Model frame (three.js): X forward, Y up, Z toward the car's right side. */
const CX = -0.153; // middle of the body length (front bumper 2.02, rear bumper -2.33)
const TY = 0.62;

export type ViewId = "perspective" | "front" | "side" | "rear" | "top" | "bottom" | "cabin" | "engine";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const VIEWS: Record<ViewId, CameraPose & { label: string; below?: boolean }> = {
  perspective: { label: "Perspectivă", position: v(5.9, 1.85, -5.1), target: v(CX, TY, 0), fov: 32 },
  front: { label: "Față", position: v(8.2, 0.95, 0), target: v(CX, TY, 0), fov: 32 },
  side: { label: "Profil", position: v(CX, 0.85, -8.6), target: v(CX, TY, 0), fov: 32 },
  rear: { label: "Spate", position: v(-8.4, 1.2, 0), target: v(CX, TY, 0), fov: 32 },
  top: { label: "Sus", position: v(CX, 11.5, -0.001), target: v(CX, 0.4, 0), fov: 32 },
  bottom: { label: "Dedesubt", position: v(CX + 0.001, -7.5, 0), target: v(CX, 0.3, 0), fov: 32, below: true },
  // driver's eye: left-hand drive, steering wheel at z = -0.36
  cabin: { label: "Habitaclu", position: v(-0.22, 1.12, -0.36), target: v(0.6, 1.0, -0.3), fov: 62 },
  // from above the left wing: the hood is hinged at the front and stands over the bay
  engine: { label: "Compartiment motor", position: v(1.5, 2.6, -2.4), target: v(1.42, 0.62, 0), fov: 36 },
};

export interface PhotoRef {
  id: string;
  label: string;
  /** web-sized copy served by the app */
  src: string;
  /** solved camera: Blender world frame, Euler XYZ in degrees */
  position: [number, number, number];
  euler: [number, number, number];
  focalPx: number;
  size: [number, number];
  credit: string;
}

/**
 * Reference photographs with cameras solved by tools/camera_match.py
 * (values copied from reference/camera/*.solved.json).
 */
export const PHOTOS: PhotoRef[] = [
  {
    id: "tlx_front_right",
    label: "TLX 1986, față-dreapta",
    src: "reference/tlx_front_right.jpg",
    position: [4.0052, -3.6494, 1.344],
    euler: [82.662, -0.018, 44.713],
    focalPx: 5078.6,
    size: [3840, 2432],
    credit: "Foto: Mr.choppers, CC BY-SA 3.0, Wikimedia Commons",
  },
  {
    id: "tlx_rear_right",
    label: "TLX 1986, spate-dreapta",
    src: "reference/tlx_rear_right.jpg",
    position: [-5.1741, -3.7517, 1.4759],
    euler: [82.397, 1.299, -50.982],
    focalPx: 6333.7,
    size: [3840, 2394],
    credit: "Foto: Mr.choppers, CC BY-SA 3.0, Wikimedia Commons",
  },
];

/** Convert a solved Blender camera to a three.js pose (position, exact orientation, vertical FOV). */
export function photoPose(p: PhotoRef) {
  const d = THREE.MathUtils.degToRad;
  // Blender "XYZ" Euler is extrinsic X→Y→Z, i.e. three's intrinsic "ZYX".
  const mb = new THREE.Matrix4().makeRotationFromEuler(
    new THREE.Euler(d(p.euler[0]), d(p.euler[1]), d(p.euler[2]), "ZYX"),
  );
  mb.setPosition(p.position[0], p.position[1], p.position[2]);
  const toThree = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  const m = toThree.multiply(mb);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  m.decompose(position, quaternion, new THREE.Vector3());
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
  // orbit target: point on the optical axis nearest the car centre
  const centre = new THREE.Vector3(CX, TY, 0);
  const t = centre.clone().sub(position).dot(fwd);
  const target = position.clone().addScaledVector(fwd, t);
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(p.size[1] / 2 / p.focalPx));
  return { position, quaternion, target, fov, aspect: p.size[0] / p.size[1] };
}
