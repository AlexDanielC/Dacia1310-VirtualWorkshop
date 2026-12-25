import "./styles.css";
import * as THREE from "three";
import { Viewer } from "./core/Viewer";
import { CarModel } from "./core/CarModel";
import { Dimensions } from "./core/Dimensions";
import { ENV_LABEL, ENV_ORDER, type EnvId } from "./core/Environments";
import { PHOTOS, VIEWS, photoPose, type ViewId } from "./core/views";
import { searchParts } from "./core/search";
import { saveCapture } from "./core/capture";
import { CATEGORIES, PARTS, PART_BY_ID, type Part } from "./data/catalog";
import { Tree } from "./ui/Tree";
import { InfoCard } from "./ui/InfoCard";
import { initHelp, toggleHelp } from "./ui/help";
import { $, $$, h, toast } from "./ui/dom";
import { VERSION } from "./version";

type ViewName = ViewId | "photo" | "compare";

interface Undo {
  label: string;
  undo(): void;
}

/** Automation hook used by the capture spec (tests/e2e/captures.spec.ts). */
export interface WorkshopApi {
  ready: Promise<void>;
  /** the application instance, for debugging and tests */
  app: unknown;
  view(name: ViewName): Promise<void>;
  select(id: string | null): void;
  openAll(open: boolean): Promise<void>;
  setMode(mode: "realist" | "tehnic"): void;
  setEnv(id: EnvId): Promise<void>;
  setXray(on: boolean): void;
  setLights(on: boolean): void;
  search(q: string): void;
  idle(): Promise<void>;
}

class App {
  readonly viewer = new Viewer($<HTMLCanvasElement>("#viewport"));
  readonly car = new CarModel();
  readonly dims = new Dimensions();
  tree!: Tree;
  info!: InfoCard;
  selected: string | null = null;
  view: ViewName = "perspective";
  photoIndex = 0;
  private undo: Undo[] = [];
  private envIndex = 0;

  async start() {
    $("#version").textContent = `v${VERSION}`;
    initHelp();
    const bar = $("#loading .bar span");
    await Promise.all([
      this.viewer.envs.set("studio"),
      this.car.load((f) => (bar.style.width = `${Math.round(f * 100)}%`)),
    ]);
    this.viewer.scene.add(this.car.root, this.dims.group);
    this.car.root.traverse((o) => (o.castShadow = true));

    this.tree = new Tree({
      select: (id) => this.goTo(id),
      toggleVisible: (id) => this.setVisible([id], !this.car.isVisible(id)),
      toggleCategory: (ids) => this.setVisible(ids, !ids.some((id) => this.car.isVisible(id))),
      available: (id) => this.car.parts.has(id),
    });
    this.info = new InfoCard({
      focus: (id) => this.focus(id),
      hide: (id) => this.setVisible([id], false),
      isolate: (id) => this.isolate(id),
      toggleOpen: (id) => this.toggleOpen(id),
      isOpenable: (id) => this.car.isOpenable(id),
      isOpen: (id) => this.car.isOpen(id),
      close: () => this.select(null),
    });

    this.bindPicking();
    this.bindToolbar();
    this.bindSearch();
    this.bindKeys();
    this.applyView("perspective", 0);
    this.viewer.invalidate(true);
    $("#loading").classList.add("done");
  }

  // ------------------------------------------------------------------ selection

  select(id: string | null) {
    this.selected = id;
    const meshes = id ? this.car.meshesOf(id).filter((m) => m.visible) : [];
    this.viewer.outline.selectedObjects = meshes;
    this.tree.setSelected(id);
    const part = id ? PART_BY_ID.get(id) : undefined;
    if (part) this.info.show(part);
    else this.info.hide();
    $("#crumbs").textContent = part ? `Model 3D / ${this.catName(part)} / ${part.name}` : "Model 3D / Reconstituire";
    if (this.car.xray) this.car.setXray(true, id ? [id] : []);
    this.viewer.invalidate();
  }

  private catName(p: Part) {
    return CATEGORIES.find((c) => c.id === p.category)?.name ?? "";
  }

  /**
   * The search flow: select the part, open what hides it, fade blockers,
   * orient the camera toward it and show its card.
   */
  goTo(id: string) {
    const part = PART_BY_ID.get(id);
    if (!part) return;
    if (!this.car.isVisible(id)) this.setVisible([id], true);
    this.leavePhoto();
    if (part.category === "habitaclu") {
      // the cabin is seen best through the open driver's door
      this.setOpen("portiera_fs", true);
    }
    this.select(id);
    this.focus(id);
  }

  focus(id: string | null = this.selected) {
    this.leavePhoto();
    const box = id ? this.car.partBox(id) : this.car.box;
    if (box.isEmpty()) return;
    const carCentre = this.car.box.getCenter(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const dir = c.clone().sub(carCentre);
    dir.y = 0;
    if (!id || dir.length() < 0.35) dir.copy(VIEWS.perspective.position).sub(VIEWS.perspective.target).setY(0);
    dir.normalize();
    dir.y = 0.42;
    dir.normalize();
    const size = box.getBoundingSphere(new THREE.Sphere()).radius;
    const fov = THREE.MathUtils.degToRad(this.viewer.camera.fov);
    const dist = THREE.MathUtils.clamp((size * 1.6) / Math.sin(fov / 2), 1.1, 14);
    this.viewer.flyTo({ position: c.clone().addScaledVector(dir, dist), target: c, fov: 32 });
  }

  private bindPicking() {
    const canvas = this.viewer.renderer.domElement;
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const pick = (e: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, this.viewer.camera);
      const hits = ray.intersectObject(this.car.root, true);
      for (const hit of hits) {
        if (!hit.object.visible || hit.object.userData.noPick) continue;
        const mat = (hit.object as THREE.Mesh).material as THREE.Material;
        // let clicks pass through ghosted shells in X-ray mode
        if (this.car.xray && mat.transparent && mat.depthWrite === false && mat.opacity < 0.5) continue;
        const p = this.car.partOf(hit.object);
        if (p) return p.id;
      }
      return null;
    };
    canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
    canvas.addEventListener("pointerup", (e) => {
      if (!down || e.button !== 0) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 4) return;
      this.select(pick(e));
    });
    canvas.addEventListener("dblclick", (e) => {
      const id = pick(e);
      if (id) {
        this.select(id);
        this.focus(id);
      } else this.focus(null);
    });
  }

  // ------------------------------------------------------------------ actions

  private pushUndo(u: Undo) {
    this.undo.push(u);
    if (this.undo.length > 100) this.undo.shift();
  }

  undoLast() {
    const u = this.undo.pop();
    if (!u) return toast("Nimic de anulat");
    u.undo();
    toast(`Anulat: ${u.label}`);
  }

  setVisible(ids: string[], visible: boolean, record = true) {
    const before = ids.map((id) => [id, this.car.isVisible(id)] as const);
    for (const id of ids) this.car.setVisible(id, visible);
    if (record)
      this.pushUndo({
        label: visible ? "afișare" : "ascundere",
        undo: () => {
          for (const [id, v] of before) this.car.setVisible(id, v);
          this.afterVisibility();
        },
      });
    if (!visible && this.selected && ids.includes(this.selected)) this.select(null);
    this.afterVisibility();
  }

  private afterVisibility() {
    this.tree.setVisibility((id) => this.car.isVisible(id));
    if (this.selected) this.viewer.outline.selectedObjects = this.car.meshesOf(this.selected).filter((m) => m.visible);
    this.viewer.invalidate(true);
  }

  isolate(id: string) {
    const others = [...this.car.parts.keys()].filter((p) => p !== id && this.car.isVisible(p));
    this.setVisible(others, false);
    this.car.setVisible(id, true);
    this.afterVisibility();
    toast("Piesă izolată — Ctrl+Z sau „Arată tot” pentru revenire");
  }

  showAll() {
    const hidden = this.car.hiddenParts();
    if (hidden.length) this.setVisible(hidden, true);
  }

  private runHinges() {
    this.viewer.animate((dt) => {
      const moving = this.car.step(dt);
      if (!moving) this.info.refresh();
      return moving;
    });
  }

  setOpen(id: string, open: boolean, record = true) {
    if (!this.car.isOpenable(id) || this.car.isOpen(id) === open) return;
    this.car.setOpen(id, open);
    if (record) this.pushUndo({ label: open ? "deschidere" : "închidere", undo: () => this.setOpen(id, !open, false) });
    this.runHinges();
    this.syncOpenButton();
  }

  toggleOpen(id: string) {
    this.setOpen(id, !this.car.isOpen(id));
  }

  openAll(open?: boolean) {
    const ids = this.car.openables();
    const target = open ?? !ids.some((id) => this.car.isOpen(id));
    const before = ids.map((id) => [id, this.car.isOpen(id)] as const);
    for (const id of ids) this.car.setOpen(id, target);
    this.pushUndo({
      label: target ? "deschidere" : "închidere",
      undo: () => {
        for (const [id, o] of before) this.car.setOpen(id, o);
        this.runHinges();
        this.syncOpenButton();
      },
    });
    this.runHinges();
    this.syncOpenButton();
  }

  private syncOpenButton() {
    this.toolbarState(
      "open",
      this.car.openables().some((id) => this.car.isOpen(id)),
    );
  }

  setXray(on: boolean) {
    this.car.setXray(on, this.selected ? [this.selected] : []);
    this.toolbarState("xray", on);
    $("#xray-slider").hidden = !on;
    this.viewer.invalidate(true);
  }

  setLights(on: boolean) {
    this.car.setLights(on);
    this.viewer.setBloom(on ? 0.6 : 0);
    this.toolbarState("lights", on);
    this.viewer.invalidate();
  }

  setDims(on: boolean) {
    this.dims.visible = on;
    this.toolbarState("dims", on);
    this.viewer.invalidate();
  }

  setRotate(on: boolean) {
    if (on) this.leavePhoto();
    this.viewer.controls.autoRotate = on;
    this.toolbarState("rotate", on);
    this.viewer.invalidate();
  }

  setMode(mode: "realist" | "tehnic") {
    this.car.setMode(mode);
    for (const b of $$("[data-mode]")) {
      const on = b.dataset.mode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", String(on));
    }
    this.setDims(mode === "tehnic");
    this.viewer.invalidate(true);
  }

  async setEnv(id: EnvId) {
    this.envIndex = ENV_ORDER.indexOf(id);
    await this.viewer.envs.set(id);
    $("#env-name").textContent = ENV_LABEL[id];
    $("#app").classList.toggle("dark-stage", id !== "studio");
    this.viewer.invalidate(true);
  }

  async capture() {
    try {
      const where = await saveCapture(await this.viewer.capture(1920, 1080));
      toast(`Captură salvată: ${where}`, 4000);
    } catch (err) {
      console.error(err);
      toast("Captura nu a putut fi salvată");
    }
  }

  // ------------------------------------------------------------------ views

  private leavePhoto() {
    if (this.view !== "photo" && this.view !== "compare") return;
    const v = this.viewer;
    v.photoAspect = null;
    v.locked = null;
    v.controls.enabled = true;
    $("#compare").hidden = true;
    $("#compare-card").hidden = true;
    this.view = "perspective";
    this.markView(null);
  }

  private markView(name: ViewName | null) {
    for (const b of $$("[data-view]")) b.classList.toggle("active", b.dataset.view === name);
  }

  applyView(name: ViewName, dur = 0.9): Promise<void> {
    if (name === "photo" || name === "compare") return this.photoView(name === "compare", dur);
    this.leavePhoto();
    this.view = name;
    this.markView(name);
    const v = VIEWS[name];
    const c = this.viewer.controls;
    c.maxPolarAngle = v.below ? Math.PI : Math.PI * 0.495;
    this.viewer.envs.group.visible = !v.below;
    c.minDistance = name === "cabin" ? 0.01 : 0.4;
    if (name === "engine") this.setOpen("capota", true);
    return new Promise((res) =>
      this.viewer.flyTo({ position: v.position.clone(), target: v.target.clone(), fov: v.fov }, dur, res),
    );
  }

  /** Solved camera of a reference photograph; with compare, the photo is laid over the model. */
  private photoView(compare: boolean, dur: number): Promise<void> {
    const v = this.viewer;
    if (this.view === "photo" && !compare) this.photoIndex = (this.photoIndex + 1) % PHOTOS.length;
    const ref = PHOTOS[this.photoIndex];
    const pose = photoPose(ref);
    this.setRotate(false);
    this.view = compare ? "compare" : "photo";
    this.markView(this.view);
    v.controls.enabled = false;
    v.controls.maxPolarAngle = Math.PI * 0.495;
    v.envs.group.visible = true;
    v.photoAspect = pose.aspect;
    v.photoFov = pose.fov;
    const a = v.camera.aspect;
    const half = THREE.MathUtils.degToRad(pose.fov / 2);
    const fov =
      a >= pose.aspect ? pose.fov : THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(half) * pose.aspect) / a));
    v.locked = pose.quaternion;

    const img = $<HTMLImageElement>("#compare-img");
    img.src = `${import.meta.env.BASE_URL}${ref.src}`;
    $("#compare-credit").textContent = `${ref.label}. ${ref.credit}`;
    $("#compare").hidden = !compare;
    $("#compare-card").hidden = !compare;
    this.layoutCompare();
    toast(compare ? "Comparație cu fotografia de referință" : `Vedere foto: ${ref.label}`);
    return new Promise((res) => v.flyTo({ position: pose.position, target: pose.target, fov }, dur, res));
  }

  /** Place the overlay image exactly where the photo camera frames it ("contain"). */
  layoutCompare() {
    const ref = PHOTOS[this.photoIndex];
    const stage = $(".stage");
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const a = ref.size[0] / ref.size[1];
    const w = W / H >= a ? H * a : W;
    const hh = W / H >= a ? H : W / a;
    const el = $("#compare");
    Object.assign(el.style, { left: `${(W - w) / 2}px`, top: `${(H - hh) / 2}px`, width: `${w}px`, height: `${hh}px` });
  }

  // ------------------------------------------------------------------ UI wiring

  private toolbarState(act: string, on: boolean) {
    $(`[data-act="${act}"]`).classList.toggle("on", on);
  }

  private bindToolbar() {
    const zoom = (k: number) => {
      const v = this.viewer;
      const t = v.controls.target;
      const p = v.camera.position.clone().sub(t).multiplyScalar(k).add(t);
      v.flyTo({ position: p, target: t.clone() }, 0.35);
    };
    const acts: Record<string, () => void> = {
      "zoom-in": () => zoom(0.75),
      "zoom-out": () => zoom(1.33),
      home: () => void this.applyView("perspective"),
      xray: () => this.setXray(!this.car.xray),
      open: () => this.openAll(),
      lights: () => this.setLights(!this.car.lightsOn),
      rotate: () => this.setRotate(!this.viewer.controls.autoRotate),
      dims: () => this.setDims(!this.dims.visible),
      shot: () => void this.capture(),
    };
    for (const b of $$("[data-act]")) b.addEventListener("click", () => acts[b.dataset.act!]?.());
    for (const b of $$("[data-view]"))
      b.addEventListener("click", () => void this.applyView(b.dataset.view as ViewName));
    for (const b of $$("[data-mode]"))
      b.addEventListener("click", () => this.setMode(b.dataset.mode as "realist" | "tehnic"));
    $("#btn-env").addEventListener("click", () => void this.setEnv(ENV_ORDER[(this.envIndex + 1) % ENV_ORDER.length]));
    $("#btn-help").addEventListener("click", toggleHelp);
    $("#btn-full").addEventListener("click", () => this.fullscreen());
    $("#btn-show-all").addEventListener("click", () => this.showAll());
    $("#btn-reset").addEventListener("click", () => this.reset());
    $<HTMLInputElement>("#xray-range").addEventListener("input", (e) => {
      this.car.setXrayOpacity(Number((e.target as HTMLInputElement).value));
      this.viewer.invalidate();
    });
    $<HTMLInputElement>("#compare-range").addEventListener("input", (e) => {
      $("#compare-img").style.opacity = (e.target as HTMLInputElement).value;
    });
    new ResizeObserver(() => this.layoutCompare()).observe($(".stage"));
  }

  reset() {
    this.car.openables().forEach((id) => this.car.setOpen(id, false));
    this.runHinges();
    for (const id of this.car.parts.keys()) this.car.setVisible(id, true);
    this.afterVisibility();
    this.setXray(false);
    this.setLights(false);
    this.setRotate(false);
    this.setMode("realist");
    this.select(null);
    this.undo = [];
    this.syncOpenButton();
    void this.applyView("perspective");
  }

  fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  }

  private bindSearch() {
    const input = $<HTMLInputElement>("#search");
    const list = $("#search-results");
    let active = 0;
    let hits: ReturnType<typeof searchParts> = [];
    const render = () => {
      hits = searchParts(
        PARTS.filter((p) => this.car.parts.has(p.id)),
        input.value,
      );
      active = 0;
      list.replaceChildren(
        ...hits.map((hit, i) => {
          const li = h(
            "li",
            { className: i === active ? "active" : "" },
            hit.part.name,
            hit.matched !== hit.part.name ? h("small", { textContent: ` „${hit.matched}”` }) : null,
          );
          li.addEventListener("mousedown", (e) => {
            e.preventDefault();
            choose(i);
          });
          return li;
        }),
      );
      if (input.value.trim() && !hits.length)
        list.replaceChildren(h("li", { className: "empty" }, "Nicio piesă găsită"));
      list.hidden = !input.value.trim();
    };
    const choose = (i: number) => {
      const hit = hits[i];
      if (!hit) return;
      list.hidden = true;
      input.blur();
      this.goTo(hit.part.id);
    };
    input.addEventListener("input", render);
    input.addEventListener("focus", () => input.value && render());
    input.addEventListener("blur", () => setTimeout(() => (list.hidden = true), 100));
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = (active + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % Math.max(hits.length, 1);
        [...list.children].forEach((li, i) => li.classList.toggle("active", i === active));
      } else if (e.key === "Enter") choose(active);
      else if (e.key === "Escape") {
        input.value = "";
        list.hidden = true;
        input.blur();
      }
    });
  }

  private bindKeys() {
    const views: ViewId[] = ["perspective", "front", "side", "rear", "top", "bottom", "cabin", "engine"];
    window.addEventListener("keydown", (e) => {
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if (e.key === "F1") {
        e.preventDefault();
        return toggleHelp();
      }
      if (e.key === "F8") {
        e.preventDefault();
        return void this.capture();
      }
      if (e.key === "F11") {
        e.preventDefault();
        return this.fullscreen();
      }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        return this.undoLast();
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      switch (k) {
        case "f":
          return this.focus();
        case "e":
          if (this.selected && this.car.isOpenable(this.selected)) this.toggleOpen(this.selected);
          return;
        case "o":
          return this.openAll();
        case "h":
          if (this.selected) this.setVisible([this.selected], false);
          return;
        case "x":
          return this.setXray(!this.car.xray);
        case "l":
          return this.setLights(!this.car.lightsOn);
        case "r":
          return void this.applyView("perspective");
        case " ":
          e.preventDefault();
          return this.setRotate(!this.viewer.controls.autoRotate);
        case "/":
          e.preventDefault();
          return $("#search").focus();
        case "tab":
          e.preventDefault();
          $("#app").classList.toggle("collapsed");
          return;
        case "escape":
          if (this.view === "photo" || this.view === "compare") return void this.applyView("perspective");
          if (this.selected) return this.select(null);
          return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= views.length) void this.applyView(views[n - 1]);
    });
  }
}

const app = new App();
const ready = app.start().catch((err) => {
  console.error(err);
  $("#loading p").textContent = "Modelul nu a putut fi încărcat.";
  throw err;
});

window.__workshop = {
  ready,
  app,
  view: (name) => app.applyView(name, 0.01),
  select: (id) => (id ? app.goTo(id) : app.select(null)),
  openAll: async (open) => {
    app.openAll(open);
    await new Promise((r) => setTimeout(r, 1400));
  },
  setMode: (m) => app.setMode(m),
  setEnv: (id) => app.setEnv(id),
  setXray: (on) => app.setXray(on),
  setLights: (on) => app.setLights(on),
  search: (q) => {
    const input = $<HTMLInputElement>("#search");
    input.focus();
    input.value = q;
    input.dispatchEvent(new Event("input"));
  },
  idle: () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))),
};
