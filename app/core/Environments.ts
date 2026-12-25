import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GroundedSkybox } from "three/examples/jsm/objects/GroundedSkybox.js";

export type EnvId = "studio" | "garaj" | "tehnic";

export const ENV_ORDER: EnvId[] = ["studio", "garaj", "tehnic"];
export const ENV_LABEL: Record<EnvId, string> = {
  studio: "Studio",
  garaj: "Garaj",
  tehnic: "Spațiu tehnic",
};

const BASE = import.meta.env.BASE_URL;

/**
 * Three looks for the scene. Each one owns its lighting (an HDRI used for
 * image-based lighting), its background and its floor.
 *  studio  neutral soft-box HDRI, light grey sweep floor (default)
 *  garaj   workshop HDRI projected on a ground-anchored dome
 *  tehnic  dark blueprint grid, neutral lighting
 */
export class Environments {
  readonly group = new THREE.Group();
  current: EnvId = "studio";
  private pmrem: THREE.PMREMGenerator;
  private loader = new HDRLoader();
  private hdr = new Map<string, Promise<THREE.DataTexture>>();
  private env = new Map<string, THREE.Texture>();
  private studioFloor: THREE.Mesh;
  private grid: THREE.Group;
  private skybox?: GroundedSkybox;

  constructor(
    renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
  ) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.studioFloor = this.makeStudioFloor();
    this.grid = this.makeGrid();
    this.group.add(this.studioFloor, this.grid);
  }

  private loadHdr(file: string) {
    let p = this.hdr.get(file);
    if (!p) {
      p = this.loader.loadAsync(`${BASE}env/${file}`).then((t) => {
        t.mapping = THREE.EquirectangularReflectionMapping;
        return t;
      });
      this.hdr.set(file, p);
    }
    return p;
  }

  private async envMap(file: string) {
    const cached = this.env.get(file);
    if (cached) return cached;
    const tex = await this.loadHdr(file);
    const rt = this.pmrem.fromEquirectangular(tex);
    this.env.set(file, rt.texture);
    return rt.texture;
  }

  /** Radial-gradient floor that fades into the background, like a photo cyclorama. */
  private makeStudioFloor() {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.85)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    const alpha = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshStandardMaterial({
      color: "#d9dbde",
      roughness: 0.62,
      metalness: 0,
      alphaMap: alpha,
      transparent: true,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.CircleGeometry(30, 128).rotateX(-Math.PI / 2), mat);
    m.renderOrder = 0;
    m.userData.noContactShadow = true;
    m.userData.noPick = true;
    return m;
  }

  private makeGrid() {
    const g = new THREE.Group();
    const minor = new THREE.GridHelper(40, 400, "#1f3d5c", "#1f3d5c");
    (minor.material as THREE.Material).transparent = true;
    (minor.material as THREE.Material).opacity = 0.35;
    const major = new THREE.GridHelper(40, 40, "#3f77ad", "#2d5a85");
    (major.material as THREE.Material).transparent = true;
    (major.material as THREE.Material).opacity = 0.8;
    major.position.y = 0.0005;
    // axes: red = X (forward), blue = Z (car's right)
    const axes = new THREE.Group();
    const line = (a: THREE.Vector3, b: THREE.Vector3, color: string) =>
      new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color }));
    axes.add(line(new THREE.Vector3(-20, 0.001, 0), new THREE.Vector3(20, 0.001, 0), "#c8553d"));
    axes.add(line(new THREE.Vector3(0, 0.001, -20), new THREE.Vector3(0, 0.001, 20), "#4f8fd6"));
    g.add(minor, major, axes);
    g.traverse((o) => {
      o.userData.noContactShadow = true;
      o.userData.noPick = true;
    });
    return g;
  }

  async set(id: EnvId) {
    this.current = id;
    const s = this.scene;
    this.studioFloor.visible = id === "studio";
    this.grid.visible = id === "tehnic";
    if (this.skybox) this.skybox.visible = id === "garaj";
    s.backgroundBlurriness = 0;
    s.backgroundIntensity = 1;

    if (id === "studio") {
      s.environment = await this.envMap("studio_small_09_2k.hdr");
      s.environmentIntensity = 1.0;
      s.environmentRotation.set(0, Math.PI * 0.35, 0);
      s.background = new THREE.Color("#e4e6e9");
      s.fog = new THREE.Fog("#e4e6e9", 11, 27);
    } else if (id === "garaj") {
      s.environment = await this.envMap("autoshop_01_2k.hdr");
      s.environmentIntensity = 1.0;
      s.environmentRotation.set(0, 0, 0);
      s.background = null;
      s.fog = null;
      if (!this.skybox) {
        const tex = await this.loadHdr("autoshop_01_2k.hdr");
        // height = camera height of the HDRI above its floor, radius = dome size
        this.skybox = new GroundedSkybox(tex, 1.7, 22);
        this.skybox.position.y = 1.7 - 0.002;
        this.skybox.userData.noContactShadow = true;
        this.skybox.userData.noPick = true;
        this.group.add(this.skybox);
      }
      this.skybox.visible = this.current === "garaj";
    } else {
      s.environment = await this.envMap("studio_small_09_2k.hdr");
      s.environmentIntensity = 0.85;
      s.environmentRotation.set(0, 0, 0);
      s.background = new THREE.Color("#0e1a27");
      s.fog = new THREE.Fog("#0e1a27", 16, 40);
    }
  }
}
