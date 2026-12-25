import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { DIMENSIONS, STATUS_LABEL } from "../data/catalog";

/** Model frame positions of the documented dimensions (see blender/dacia/params.py). */
const X_FRONT = 2.0205;
const X_REAR = -2.3275;
const HALF_W = 0.818;
const AXLE_F = 1.2205;
const AXLE_R = AXLE_F - 2.441;

const fmt = (m: number) =>
  `${Math.round(m * 1000)
    .toLocaleString("ro-RO")
    .replace(/\./g, " ")} mm`;

/**
 * Dimension lines for the documented measurements only (length, width,
 * wheelbase). Nothing estimated is drawn as a dimension.
 */
export class Dimensions {
  readonly group = new THREE.Group();

  constructor() {
    const mat = new THREE.LineBasicMaterial({ color: "#f2a93b", depthTest: false, transparent: true });
    const y = 0.012;
    const byId = new Map(DIMENSIONS.map((d) => [d.id, d]));

    const dim = (a: THREE.Vector3, b: THREE.Vector3, id: string, tick: THREE.Vector3, at = 0.5) => {
      const d = byId.get(id)!;
      const pts = [a, b, a.clone().add(tick), a.clone().sub(tick), b.clone().add(tick), b.clone().sub(tick)];
      const g = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]);
      g.setIndex([0, 1, 2, 3, 4, 5]);
      const l = new THREE.LineSegments(g, mat);
      l.renderOrder = 10;
      this.group.add(l);
      const el = document.createElement("div");
      el.className = "dim-label";
      el.innerHTML = `<b>${d.label}</b> ${fmt(d.value)}<small>${STATUS_LABEL[d.status]}</small>`;
      const lab = new CSS2DObject(el);
      lab.position.lerpVectors(a, b, at);
      this.group.add(lab);
    };

    const zSide = -HALF_W - 0.32;
    dim(
      new THREE.Vector3(X_REAR, y, zSide),
      new THREE.Vector3(X_FRONT, y, zSide),
      "length",
      new THREE.Vector3(0, 0, 0.08),
      0.22,
    );
    dim(
      new THREE.Vector3(X_FRONT + 0.35, y, -HALF_W),
      new THREE.Vector3(X_FRONT + 0.35, y, HALF_W),
      "width",
      new THREE.Vector3(0.08, 0, 0),
    );
    const zWb = -HALF_W - 0.12;
    dim(
      new THREE.Vector3(AXLE_R, y, zWb),
      new THREE.Vector3(AXLE_F, y, zWb),
      "wheelbase",
      new THREE.Vector3(0, 0, 0.06),
    );

    // guide lines from the body edges down to the dimension lines
    const guide = new THREE.LineDashedMaterial({
      color: "#f2a93b",
      dashSize: 0.04,
      gapSize: 0.03,
      transparent: true,
      opacity: 0.7,
    });
    const seg = (a: THREE.Vector3, b: THREE.Vector3) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), guide);
      l.computeLineDistances();
      this.group.add(l);
    };
    seg(new THREE.Vector3(X_FRONT, y, -0.5), new THREE.Vector3(X_FRONT, y, zSide - 0.08));
    seg(new THREE.Vector3(X_REAR, y, -0.5), new THREE.Vector3(X_REAR, y, zSide - 0.08));
    seg(new THREE.Vector3(AXLE_F, 0.284, zWb + 0.05), new THREE.Vector3(AXLE_F, y, zWb));
    seg(new THREE.Vector3(AXLE_R, 0.284, zWb + 0.05), new THREE.Vector3(AXLE_R, y, zWb));

    this.group.traverse((o) => {
      o.userData.noPick = true;
      o.userData.noContactShadow = true;
    });
    this.group.visible = false;
  }

  set visible(v: boolean) {
    this.group.visible = v;
    for (const o of this.group.children) if (o instanceof CSS2DObject) o.element.hidden = !v;
  }

  get visible() {
    return this.group.visible;
  }
}
