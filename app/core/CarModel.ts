import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { PARTS, PART_BY_ID, type Part } from "../data/catalog";
import { createMaterials, TECH_COLORS, type MatName } from "./materials";

const BASE = import.meta.env.BASE_URL;

interface PartNode {
  part: Part;
  node: THREE.Object3D;
  meshes: THREE.Mesh[];
  /** rest orientation of the hinge node */
  q0: THREE.Quaternion;
  /** 0 = closed, 1 = fully open */
  open: number;
  target: number;
  /** winding windows: rest position, pivot and axis in the parent frame, full angle */
  wind?: {
    p0: THREE.Vector3;
    pivot: THREE.Vector3;
    axis: THREE.Vector3;
    angle: number;
    fraction: number;
    crank?: { node: THREE.Object3D; q0: THREE.Quaternion };
  };
}

/** Crank turns for a full window travel (didactic: the regulator ratio is not documented). */
const CRANK_TURNS = 4;

type Mode = "realist" | "tehnic";

/**
 * The car: loads the glTF, swaps Blender materials for physical ones and
 * exposes per-part operations (open, hide, isolate, X-ray, technical colours).
 */
export class CarModel {
  readonly root = new THREE.Group();
  readonly parts = new Map<string, PartNode>();
  readonly box = new THREE.Box3();
  private mats = createMaterials();
  private real = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private tech = new Map<string, THREE.MeshStandardMaterial>();
  private edges = new Map<THREE.Mesh, THREE.LineSegments>();
  private ghost: THREE.MeshPhysicalMaterial;
  private lightMats: THREE.MeshPhysicalMaterial[] = [];
  mode: Mode = "realist";
  xray = false;
  lightsOn = false;
  private xrayKeep = new Set<string>();

  constructor() {
    this.ghost = new THREE.MeshPhysicalMaterial({
      color: "#9fc3e6",
      roughness: 0.3,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  async load(onProgress?: (f: number) => void) {
    const draco = new DRACOLoader().setDecoderPath(`${BASE}draco/`);
    const loader = new GLTFLoader().setDRACOLoader(draco);
    const gltf = await loader.loadAsync(`${BASE}models/dacia1310.glb`, (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    });
    draco.dispose();
    this.root.add(gltf.scene);
    this.root.updateMatrixWorld(true);

    gltf.scene.traverse((o) => {
      const pid = o.userData.part as string | undefined;
      if (pid && !this.parts.has(pid)) {
        const part = PART_BY_ID.get(pid);
        if (!part) {
          console.warn(`model part without catalogue entry: ${pid}`);
          return;
        }
        this.parts.set(pid, { part, node: o, meshes: [], q0: o.quaternion.clone(), open: 0, target: 0 });
      }
    });

    gltf.scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const mesh = o as THREE.Mesh;
      mesh.material = this.convert(mesh);
      this.real.set(mesh, mesh.material);
      const owner = this.ownerOf(mesh);
      if (owner) {
        owner.meshes.push(mesh);
        mesh.userData.partId = owner.part.id;
      }
    });

    this.prepareLights();
    this.prepareWindows(gltf.scene);
    this.box.setFromObject(this.root);
    for (const p of PARTS) if (!this.parts.has(p.id)) console.warn(`catalogue part missing in model: ${p.id}`);
  }

  private ownerOf(o: THREE.Object3D): PartNode | undefined {
    for (let n: THREE.Object3D | null = o; n; n = n.parent) {
      const pid = n.userData.part as string | undefined;
      if (pid && this.parts.has(pid)) return this.parts.get(pid);
    }
    return undefined;
  }

  partOf(o: THREE.Object3D): Part | undefined {
    return this.ownerOf(o)?.part;
  }

  private convert(mesh: THREE.Mesh) {
    const one = (m: THREE.Material) => {
      const name = m.name.replace(/\.\d+$/, "") as MatName;
      const pbr = this.mats[name];
      if (!pbr) {
        console.warn(`no physical material for ${m.name}`);
        return m;
      }
      return pbr;
    };
    return Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
  }

  /** Lamps get their own lens materials so they can light up independently. */
  private prepareLights() {
    const lit: [RegExp, string, number][] = [
      [/^far_/, "#fff3dc", 3.5],
      [/^stop_/, "#ff1a1a", 1.6],
    ];
    for (const [re, color, intensity] of lit) {
      for (const [id, pn] of this.parts) {
        if (!re.test(id)) continue;
        for (const mesh of pn.meshes) {
          const swap = (m: THREE.Material) => {
            if (m !== this.mats.lens_clear && m !== this.mats.lens_red) return m;
            const c = (m as THREE.MeshPhysicalMaterial).clone();
            c.emissive.set(color);
            c.emissiveIntensity = 0;
            c.userData.onIntensity = intensity;
            c.userData.transmission = c.transmission;
            c.userData.opacity = c.opacity;
            this.lightMats.push(c);
            return c;
          };
          mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
          this.real.set(mesh, mesh.material);
        }
      }
    }
  }

  /** Read the winding motion that Blender stored on each window node (model frame). */
  private prepareWindows(scene: THREE.Object3D) {
    for (const pn of this.parts.values()) {
      const w = pn.part.winding;
      const ud = pn.node.userData as {
        pivot_x?: number;
        pivot_y?: number;
        pivot_z?: number;
        angle_deg?: number;
        fraction?: number;
      };
      if (!w || ud.pivot_x === undefined || ud.angle_deg === undefined || !pn.node.parent) continue;
      const parent = pn.node.parent;
      const pivot = parent.worldToLocal(new THREE.Vector3(ud.pivot_x, ud.pivot_y, ud.pivot_z));
      const inv = new THREE.Quaternion();
      parent.getWorldQuaternion(inv).invert();
      const crankNode = scene.getObjectByName(w.crank);
      pn.wind = {
        p0: pn.node.position.clone(),
        pivot,
        axis: new THREE.Vector3(1, 0, 0).applyQuaternion(inv).normalize(),
        angle: THREE.MathUtils.degToRad(ud.angle_deg),
        fraction: ud.fraction ?? 1,
        crank: crankNode ? { node: crankNode, q0: crankNode.quaternion.clone() } : undefined,
      };
      if (!crankNode) console.warn(`crank node not found: ${w.crank}`);
    }
  }

  /** Share of the glass a window can wind down (1 = completely), or undefined. */
  windFraction(id: string) {
    return this.parts.get(id)?.wind?.fraction;
  }

  setLights(on: boolean) {
    this.lightsOn = on;
    for (const m of this.lightMats) {
      m.emissiveIntensity = on ? (m.userData.onIntensity as number) : 0;
      // a lit lamp glows through its lens: make the lens nearly opaque while on
      m.transmission = on ? Math.min(0.2, m.userData.transmission as number) : (m.userData.transmission as number);
      m.opacity = on ? Math.max(0.85, m.userData.opacity as number) : (m.userData.opacity as number);
    }
  }

  /** Box of a part in world space (current pose). */
  partBox(id: string) {
    const pn = this.parts.get(id);
    const b = new THREE.Box3();
    if (pn) for (const m of pn.meshes) b.expandByObject(m);
    return b;
  }

  meshesOf(id: string) {
    return this.parts.get(id)?.meshes ?? [];
  }

  // ---------------------------------------------------------------- openings

  /** Has an action: hinged panels open, windows wind down. */
  isOpenable(id: string) {
    const pn = this.parts.get(id);
    return !!pn && (!!pn.part.opening || !!pn.wind);
  }

  isOpen(id: string) {
    return (this.parts.get(id)?.target ?? 0) > 0.5;
  }

  openables() {
    return [...this.parts.values()].filter((p) => p.part.opening).map((p) => p.part.id);
  }

  setOpen(id: string, open: boolean) {
    const pn = this.parts.get(id);
    if (pn?.part.opening || pn?.wind) pn.target = open ? 1 : 0;
  }

  /** Advance hinge and window animations; returns true while something is still moving. */
  step(dt: number) {
    let moving = false;
    for (const pn of this.parts.values()) {
      const op = pn.part.opening;
      if ((!op && !pn.wind) || pn.open === pn.target) continue;
      // windows wind at a steady hand-crank pace, slower than a door swings
      const speed = dt / (pn.wind ? 2.2 : 1.1);
      pn.open = pn.target > pn.open ? Math.min(pn.target, pn.open + speed) : Math.max(pn.target, pn.open - speed);
      moving = true;
      if (pn.wind) {
        this.applyWind(pn, pn.open);
        continue;
      }
      if (!op) continue;
      const s = pn.open * pn.open * (3 - 2 * pn.open);
      const q = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(...op.axis).normalize(),
        THREE.MathUtils.degToRad(op.angle * s),
      );
      pn.node.quaternion.copy(q).multiply(pn.q0);
    }
    return moving;
  }

  /** Turn the window about its pivot (t: 0 up … 1 down) and the crank with it. */
  private applyWind(pn: PartNode, t: number) {
    const w = pn.wind!;
    const q = new THREE.Quaternion().setFromAxisAngle(w.axis, w.angle * t);
    pn.node.position.copy(w.p0).sub(w.pivot).applyQuaternion(q).add(w.pivot);
    pn.node.quaternion.copy(q).multiply(pn.q0);
    if (w.crank) {
      // Blender's local +Z (the crank axle, toward the cabin) is +Y in the glTF node frame
      const turn = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        2 * Math.PI * CRANK_TURNS * w.fraction * t,
      );
      w.crank.node.quaternion.copy(w.crank.q0).multiply(turn);
    }
  }

  // ---------------------------------------------------------------- visibility

  setVisible(id: string, visible: boolean) {
    const pn = this.parts.get(id);
    if (pn) for (const m of pn.meshes) m.visible = visible;
  }

  /** The part and the parts built into it (a door carries its window and trim panel). */
  withNested(id: string) {
    const pn = this.parts.get(id);
    if (!pn) return [id];
    const out = [id];
    for (const [other, o] of this.parts) {
      if (other === id) continue;
      for (let n = o.node.parent; n; n = n.parent) {
        if (n === pn.node) {
          out.push(other);
          break;
        }
      }
    }
    return out;
  }

  isVisible(id: string) {
    const pn = this.parts.get(id);
    return !!pn && pn.meshes.some((m) => m.visible);
  }

  hiddenParts() {
    return [...this.parts.keys()].filter((id) => !this.isVisible(id));
  }

  // ---------------------------------------------------------------- display modes

  setXray(on: boolean, keep: Iterable<string> = []) {
    this.xray = on;
    this.xrayKeep = new Set(keep);
    this.applyMaterials();
  }

  setXrayOpacity(v: number) {
    this.ghost.opacity = v;
  }

  setMode(mode: Mode) {
    this.mode = mode;
    this.applyMaterials();
  }

  /** Categories that become see-through in X-ray mode. */
  private static readonly SHELL = new Set(["caroserie", "deschideri", "geamuri", "fata_spate"]);

  private techMat(cat: string) {
    let m = this.tech.get(cat);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: TECH_COLORS[cat] ?? "#9aa4ae",
        roughness: 0.75,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      this.tech.set(cat, m);
    }
    return m;
  }

  private edgeLines(mesh: THREE.Mesh) {
    let e = this.edges.get(mesh);
    if (!e) {
      e = new THREE.LineSegments(
        new THREE.EdgesGeometry(mesh.geometry, 32),
        new THREE.LineBasicMaterial({ color: "#10263b", transparent: true, opacity: 0.55 }),
      );
      e.userData.noPick = true;
      e.raycast = () => {};
      mesh.add(e);
      this.edges.set(mesh, e);
    }
    return e;
  }

  private applyMaterials() {
    for (const pn of this.parts.values()) {
      const cat = pn.part.category;
      const ghosted = this.xray && CarModel.SHELL.has(cat) && !this.xrayKeep.has(pn.part.id);
      for (const mesh of pn.meshes) {
        if (ghosted) mesh.material = this.ghost;
        else if (this.mode === "tehnic") mesh.material = this.isGlass(mesh) ? this.ghost : this.techMat(cat);
        else mesh.material = this.real.get(mesh)!;
        mesh.castShadow = !ghosted;
        const showEdges = this.mode === "tehnic" && !ghosted;
        if (showEdges) this.edgeLines(mesh).visible = true;
        else if (this.edges.has(mesh)) this.edges.get(mesh)!.visible = false;
        mesh.userData.noContactShadow = ghosted;
      }
    }
  }

  private isGlass(mesh: THREE.Mesh) {
    return this.real.get(mesh) === this.mats.glass;
  }

  setPaint(color: THREE.ColorRepresentation) {
    this.mats.paint_body.color.set(color);
  }
}
