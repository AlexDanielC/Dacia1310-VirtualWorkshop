import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutlinePass } from "three/examples/jsm/postprocessing/OutlinePass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { Environments } from "./Environments";
import { ContactShadow } from "./ContactShadow";

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov?: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Owns the renderer, scene, camera, controls and post-processing.
 * Rendering is on demand: a frame is drawn only when something changed
 * (camera motion, a tween, an animation or an explicit invalidate()).
 */
export class Viewer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly envs: Environments;
  readonly shadow = new ContactShadow();
  readonly labels = new CSS2DRenderer();
  readonly outline: OutlinePass;
  /** parts linked to the selected one (blue) */
  readonly linkOutline: OutlinePass;
  /** part under the mouse (thin, white); disabled while nothing is hovered */
  readonly hoverOutline: OutlinePass;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private dirty = true;
  private shadowDirty = true;
  private tween?: { from: CameraPose; to: CameraPose; t0: number; dur: number; done?: () => void };
  private animators = new Set<(dt: number) => boolean>();
  private keys = new Set<string>();
  private timer = new THREE.Timer();
  /** Fixed drawing-buffer aspect used by the photo-comparison view; null = follow the canvas. */
  photoAspect: number | null = null;
  photoFov = 0;
  /** Exact orientation (with roll) held while the photo view is active; controls are off then. */
  locked: THREE.Quaternion | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = r;

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 120);
    this.camera.position.set(6.2, 1.9, -5.2);

    this.controls = new OrbitControls(this.camera, canvas);
    const c = this.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.target.set(0, 0.62, 0);
    c.minDistance = 0.4;
    c.maxDistance = 22;
    c.maxPolarAngle = Math.PI * 0.495;
    c.screenSpacePanning = true;
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };
    c.autoRotateSpeed = 0.8;
    c.addEventListener("change", () => this.invalidate());
    c.addEventListener("start", () => (this.tween = undefined));

    this.envs = new Environments(r, this.scene);
    this.scene.add(this.envs.group, this.shadow.group);

    const size = new THREE.Vector2(1, 1);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.outline = new OutlinePass(size, this.scene, this.camera);
    this.outline.edgeStrength = 4;
    this.outline.edgeGlow = 0;
    this.outline.edgeThickness = 1.2;
    this.outline.visibleEdgeColor.set("#ffb330");
    this.outline.hiddenEdgeColor.set("#a8641a");
    this.composer.addPass(this.outline);
    this.linkOutline = new OutlinePass(size, this.scene, this.camera);
    this.linkOutline.edgeStrength = 3;
    this.linkOutline.edgeGlow = 0;
    this.linkOutline.edgeThickness = 1;
    this.linkOutline.visibleEdgeColor.set("#3d8fe0");
    this.linkOutline.hiddenEdgeColor.set("#25598c");
    this.composer.addPass(this.linkOutline);
    this.hoverOutline = new OutlinePass(size, this.scene, this.camera);
    this.hoverOutline.edgeStrength = 2.5;
    this.hoverOutline.edgeGlow = 0;
    this.hoverOutline.edgeThickness = 1;
    this.hoverOutline.visibleEdgeColor.set("#ffffff");
    this.hoverOutline.hiddenEdgeColor.set("#9aa3ad");
    this.hoverOutline.enabled = false;
    this.composer.addPass(this.hoverOutline);
    // bloom only matters for lit lamps; it is off otherwise so paint highlights stay crisp
    this.bloom = new UnrealBloomPass(size, 0, 0.35, 2.5);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.labels.domElement.className = "labels-layer";
    canvas.parentElement!.appendChild(this.labels.domElement);

    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
    this.bindKeys();
    r.setAnimationLoop(() => this.frame());
  }

  invalidate(shadow = false) {
    this.dirty = true;
    if (shadow) this.shadowDirty = true;
  }

  /** Register a per-frame callback; return false from it when finished. */
  animate(fn: (dt: number) => boolean) {
    this.animators.add(fn);
    this.invalidate();
  }

  resize() {
    const el = this.canvas.parentElement!;
    const w = el.clientWidth;
    const h = el.clientHeight;
    this.setSize(w, h);
  }

  private setSize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    const pr = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.applyPhotoFov();
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  /**
   * In the photo view the reference image is fitted inside the stage
   * ("contain"); the camera must cover exactly the same picture area.
   */
  applyPhotoFov() {
    if (!this.photoAspect) return;
    const a = this.camera.aspect;
    const half = THREE.MathUtils.degToRad(this.photoFov / 2);
    if (a >= this.photoAspect) this.camera.fov = this.photoFov;
    else this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(half) * this.photoAspect) / a));
  }

  pose(): CameraPose {
    return { position: this.camera.position.clone(), target: this.controls.target.clone(), fov: this.camera.fov };
  }

  flyTo(to: CameraPose, dur = 0.9, done?: () => void) {
    this.tween = { from: this.pose(), to, t0: performance.now(), dur: dur * 1000, done };
    this.invalidate();
  }

  /** Fit a box in view from the current viewing direction. */
  frameBox(box: THREE.Box3, dur = 0.8, margin = 1.35) {
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * this.camera.aspect));
    const dist = Math.max((sphere.radius * margin) / Math.sin(fit / 2), this.controls.minDistance + 0.2);
    this.flyTo({ position: sphere.center.clone().addScaledVector(dir, dist), target: sphere.center.clone() }, dur);
  }

  private bindKeys() {
    const movement = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyZ"]);
    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (movement.has(e.code)) {
        this.keys.add(e.code);
        this.invalidate();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
  }

  /** WASD walk in the horizontal plane, Q/Z up and down. */
  private walk(dt: number) {
    if (!this.keys.size || this.locked) return false;
    const speed = 2.2 * dt * (this.keys.has("ShiftLeft") ? 2.5 : 1);
    const fwd = this.controls.target.clone().sub(this.camera.position);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP);
    const d = new THREE.Vector3();
    if (this.keys.has("KeyW")) d.add(fwd);
    if (this.keys.has("KeyS")) d.sub(fwd);
    if (this.keys.has("KeyD")) d.add(right);
    if (this.keys.has("KeyA")) d.sub(right);
    if (this.keys.has("KeyQ")) d.y += 1;
    if (this.keys.has("KeyZ")) d.y -= 1;
    if (d.lengthSq() === 0) return false;
    d.normalize().multiplyScalar(speed);
    this.camera.position.add(d);
    this.controls.target.add(d);
    return true;
  }

  private frame() {
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.1);
    let active = false;

    if (this.tween) {
      const { from, to, t0, dur } = this.tween;
      const k = Math.min(1, (performance.now() - t0) / dur);
      const e = easeInOut(k);
      this.camera.position.lerpVectors(from.position, to.position, e);
      this.controls.target.lerpVectors(from.target, to.target, e);
      if (to.fov !== undefined && from.fov !== undefined) {
        this.camera.fov = THREE.MathUtils.lerp(from.fov, to.fov, e);
        this.camera.updateProjectionMatrix();
      }
      if (k >= 1) {
        const done = this.tween.done;
        this.tween = undefined;
        done?.();
      }
      active = true;
    }
    if (this.walk(dt)) active = true;
    for (const fn of this.animators) {
      if (!fn(dt)) this.animators.delete(fn);
      active = true;
      this.shadowDirty = true;
    }
    if (this.locked) {
      if (!this.tween) this.camera.quaternion.copy(this.locked);
      else this.camera.lookAt(this.controls.target);
    } else {
      if (this.controls.update(dt)) active = true;
      if (this.controls.autoRotate) active = true;
    }

    if (!active && !this.dirty) return;
    this.dirty = false;
    if (this.shadowDirty) {
      this.shadow.update(this.renderer, this.scene);
      this.shadowDirty = false;
    }
    this.composer.render();
    this.labels.render(this.scene, this.camera);
  }

  /** Render one frame at a fixed resolution and return it as a PNG blob. */
  async capture(width = 1920, height = 1080): Promise<Blob> {
    const el = this.canvas.parentElement!;
    const pr = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.setSize(width, height);
    this.shadow.update(this.renderer, this.scene);
    this.composer.render();
    const blob = await new Promise<Blob>((res, rej) =>
      this.canvas.toBlob((b) => (b ? res(b) : rej(new Error("capture failed"))), "image/png"),
    );
    this.renderer.setPixelRatio(pr);
    this.setSize(el.clientWidth, el.clientHeight);
    return blob;
  }

  setBloom(strength: number) {
    this.bloom.strength = strength;
    this.invalidate();
  }
}
