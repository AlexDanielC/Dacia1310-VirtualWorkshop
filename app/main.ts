import "./styles.css";
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { Viewer } from "./core/Viewer";
import { CarModel } from "./core/CarModel";
import { Dimensions } from "./core/Dimensions";
import { ENV_LABEL, ENV_ORDER, type EnvId } from "./core/Environments";
import { PHOTOS, VIEWS, photoPose, type ViewId } from "./core/views";
import { searchParts } from "./core/search";
import { saveCapture } from "./core/capture";
import { CATEGORIES, PARTS, PART_BY_ID, isUnderHood, type Part } from "./data/catalog";
import { linkedIds, maintenanceOf, workshopOf, type Approach } from "./data/workshop";
import { Tree } from "./ui/Tree";
import { Diagnosis } from "./ui/Diagnosis";
import { SYMPTOM_BY_ID, partsOf, type Symptom } from "./data/diagnosis";
import { InfoCard, actionLabel, type SectionId } from "./ui/InfoCard";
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
  maintenance(on: boolean): void;
  /** open the diagnosis panel on a symptom (null closes it) */
  diagnose(symptom: string | null): void;
  /** page coordinates of a part's centre (for tests that click in the scene) */
  screenOf(id: string): { x: number; y: number };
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
  /** name tag floating above the selected part */
  private tag = new CSS2DObject(h("div", { className: "part-tag" }));
  /** maintenance filter: the parts with intervals and the text of those intervals */
  private maint: Map<string, { badge: string; title: string }> | null = null;
  /** X-ray was switched on by search, so search may switch it off again */
  private autoXray = false;
  diagnosis!: Diagnosis;
  private diagOn = false;
  /** the symptom open in the diagnosis panel; its parts stay outlined and solid in X-ray */
  private symptom: Symptom | null = null;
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
    this.tag.center.set(0.5, 1);
    this.tag.visible = false;
    this.viewer.scene.add(this.car.root, this.dims.group, this.tag);
    this.car.root.traverse((o) => (o.castShadow = true));

    this.tree = new Tree({
      select: (id) => this.goTo(id),
      toggleVisible: (id) => this.setVisible([id], !this.car.isVisible(id)),
      toggleCategory: (ids) => this.setVisible(ids, !ids.some((id) => this.car.isVisible(id))),
      available: (id) => this.car.parts.has(id),
    });
    this.info = new InfoCard({
      focus: (id) => this.focus(id),
      hide: (id) => this.hide(id),
      isolate: (id) => this.isolate(id),
      isIsolated: (id) => this.isIsolated(id),
      toggleOpen: (id) => this.toggleOpen(id),
      isOpenable: (id) => this.car.isOpenable(id),
      isOpen: (id) => this.car.isOpen(id),
      windFraction: (id) => this.car.windFraction(id),
      goTo: (id) => this.goTo(id),
      hoverLink: (to) => this.showLinks(this.selected, to ?? undefined),
      available: (id) => this.car.parts.has(id),
      close: () => this.select(null),
    });

    this.diagnosis = new Diagnosis({
      symptom: (sym) => this.showSymptom(sym),
      part: (id) => this.goTo(id),
      hover: (ids) => this.showLinks(this.selected, undefined, ids ?? undefined),
      available: (id) => this.car.parts.has(id),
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

  select(id: string | null, reveal?: SectionId) {
    this.selected = id;
    const meshes = id ? this.car.meshesOf(id).filter((m) => m.visible) : [];
    this.viewer.outline.selectedObjects = meshes;
    this.showLinks(id);
    this.tree.setSelected(id);
    const part = id ? PART_BY_ID.get(id) : undefined;
    if (part) this.info.show(part, this.maint ? "verificari" : reveal);
    else this.info.hide();
    this.renderTag();
    $("#crumbs").textContent = part ? `Model 3D / ${this.catName(part)} / ${part.name}` : "Model 3D / Reconstituire";
    if (this.car.xray) this.car.setXray(true, this.xrayKeep());
    this.viewer.invalidate();
  }

  /** Show only the parts the manual gives a maintenance interval for. */
  setMaintenance(on: boolean) {
    if (on === !!this.maint) return;
    if (on) this.setDiagnosis(false);
    if (on) {
      const notes = new Map<string, { badge: string; title: string }>();
      for (const p of PARTS) {
        const checks = this.car.parts.has(p.id) ? maintenanceOf(p.id) : [];
        if (!checks.length) continue;
        // the badge is the interval up to its first qualifier: "la 15 000 km (prima …)" → "la 15 000 km"
        const badge = checks[0].interval!.split(/[(;/]/)[0].trim();
        notes.set(p.id, { badge, title: checks.map((c) => `${c.what}: ${c.interval}`).join("\n") });
      }
      this.maint = notes;
      this.setOpen("capota", true);
      if (!this.car.xray) {
        this.setXray(true);
        this.autoXray = true;
      }
      toast(`${notes.size} piese cu intervale de întreținere`);
    } else {
      this.maint = null;
      if (this.autoXray && this.car.xray) this.setXray(false);
    }
    this.tree.setMaintenance(this.maint);
    $("#maint-count").textContent = this.maint ? String(this.maint.size) : "";
    const btn = $("#btn-maint");
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
    this.showLinks(this.selected);
    if (this.selected && this.info.current) this.info.show(this.info.current, on ? "verificari" : undefined);
  }

  /** Fault finding in the sidebar in place of the component tree. */
  setDiagnosis(on: boolean) {
    if (on === this.diagOn) return;
    this.diagOn = on;
    if (on) this.setMaintenance(false);
    $("#tree").hidden = on;
    $("#diag").hidden = !on;
    const btn = $("#btn-diag");
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
    if (on) this.diagnosis.show(null);
    else this.showSymptom(null);
  }

  /** Outline every part a symptom involves, keep them solid in X-ray and bring them into view. */
  showSymptom(sym: Symptom | null) {
    this.symptom = sym;
    if (!sym) {
      if (this.autoXray && this.car.xray && !this.selected) this.setXray(false);
      this.showLinks(this.selected);
      return;
    }
    const ids = partsOf(sym).filter((id) => this.car.parts.has(id));
    this.select(null);
    this.leavePhoto();
    const hidden = ids.filter((id) => this.car.isVisible(id) === false);
    if (hidden.length) this.setVisible(hidden, true);
    const approaches = ids.map((id) => this.approachOf(id)).filter(Boolean);
    if (approaches.includes("sus")) this.setOpen("capota", true);
    if (approaches.length && !this.car.xray) {
      this.setXray(true);
      this.autoXray = true;
    }
    this.car.setXray(this.car.xray, this.xrayKeep());
    this.showLinks(null);
    if (!ids.length) return;
    const box = new THREE.Box3();
    for (const id of ids) box.union(this.car.partBox(id));
    const below = approaches.filter((a) => a === "jos").length;
    this.focusBox(box, !approaches.length ? undefined : below > approaches.length / 2 ? "jos" : "sus");
  }

  /**
   * The tag above the selected part: its name and the actions for it, right in
   * the scene, so nothing has to be looked for in the sidebar.
   */
  private renderTag() {
    const id = this.selected;
    const part = id ? PART_BY_ID.get(id) : undefined;
    const el = this.tag.element;
    if (!id || !part) {
      el.replaceChildren();
      this.placeTag();
      return;
    }
    const act = (label: string, title: string, run: () => void, primary = false) => {
      const b = h("button", { className: primary ? "primary" : "", textContent: label, title });
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        run();
      });
      return b;
    };
    const actions = h("span", { className: "acts" });
    if (this.car.isOpenable(id))
      actions.append(
        act(actionLabel(part, this.car.isOpen(id)), "Tasta E sau dublu-clic pe piesă", () => this.toggleOpen(id), true),
      );
    actions.append(
      act("Centrează", "Tasta F", () => this.focus(id)),
      this.isIsolated(id)
        ? act("Arată tot", "Readuce toate piesele", () => this.isolate(id))
        : act("Izolează", "Doar piesa aceasta rămâne vizibilă; încă un clic readuce tot", () => this.isolate(id)),
      act("Ascunde", "Tasta H; „Arată tot” din panoul lateral o readuce", () => this.hide(id)),
    );
    el.replaceChildren(h("span", { className: "name", textContent: part.name }), actions);
    this.placeTag();
  }

  /** Keep the name tag on top of the selected part (it follows opening panels). */
  private placeTag() {
    const id = this.selected;
    const box = id && this.car.isVisible(id) ? this.car.partBox(id) : null;
    this.tag.visible = !!box && !box.isEmpty();
    if (!box || box.isEmpty()) return;
    const c = box.getCenter(new THREE.Vector3());
    this.tag.position.set(c.x, box.max.y + 0.02, c.z);
  }

  /** The selected part and the parts linked to it stay solid in X-ray. */
  private xrayKeep() {
    if (this.selected) return [this.selected, ...linkedIds(this.selected)];
    return this.symptom ? partsOf(this.symptom) : [];
  }

  /**
   * Outline the parts linked to the selected one (or only the hovered link);
   * with nothing selected in the maintenance filter, every maintenance point.
   */
  showLinks(id: string | null, only?: string, many?: string[]) {
    const ids =
      many ??
      (only
        ? [only]
        : id
          ? linkedIds(id)
          : this.symptom
            ? partsOf(this.symptom)
            : this.maint
              ? [...this.maint.keys()]
              : []);
    this.viewer.linkOutline.selectedObjects = ids.flatMap((l) => this.car.meshesOf(l).filter((m) => m.visible));
    this.viewer.invalidate();
  }

  private catName(p: Part) {
    return CATEGORIES.find((c) => c.id === p.category)?.name ?? "";
  }

  /**
   * The search flow: select the part, open what hides it, fade blockers,
   * orient the camera toward it and show its card. Parts under the hood are
   * shown in X-ray from the side the job is done from, with the access open.
   */
  goTo(id: string) {
    const part = PART_BY_ID.get(id);
    if (!part) return;
    if (!this.car.isVisible(id)) this.setVisible([id], true);
    this.leavePhoto();
    const hidden = isUnderHood(part);
    const from = this.approachOf(id) ?? "sus";
    if (part.category === "habitaclu") {
      // the cabin is seen best through the open driver's door
      this.setOpen("portiera_fs", true);
    }
    if (hidden && from === "sus") this.setOpen("capota", true);
    if (hidden && !this.car.xray) {
      this.setXray(true);
      this.autoXray = true;
    } else if (!hidden && !this.maint && !this.symptom && this.autoXray && this.car.xray) {
      this.setXray(false);
    }
    this.select(id, hidden ? "acces" : undefined);
    this.focus(id);
  }

  /** Parts under the hood are looked at from where the job is done. */
  private approachOf(id: string | null): Approach | undefined {
    const part = id ? PART_BY_ID.get(id) : undefined;
    if (!part || !isUnderHood(part)) return undefined;
    return workshopOf(part.id)?.access?.from ?? "sus";
  }

  /**
   * Fly to a part. Without an approach the camera looks from the part's side of
   * the car; "sus" looks down over the front and the part's side, "jos" from below.
   */
  focus(id: string | null = this.selected, approach = this.approachOf(id)) {
    this.focusBox(id ? this.car.partBox(id) : this.car.box, approach, !id);
  }

  private focusBox(box: THREE.Box3, approach?: Approach, whole = false) {
    this.leavePhoto();
    this.markView(null); // a part view is none of the named views
    if (box.isEmpty()) return;
    const carCentre = this.car.box.getCenter(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const dir = c.clone().sub(carCentre);
    const below = approach === "jos";
    if (approach) {
      // +x is forward, z is across the car: lean toward the part's side
      // parts on the centre line are looked at from the left (driver's) side, z < 0;
      // from above the camera stays beside the bay, as the hood rises over its front
      const side = Math.abs(dir.z) < 0.08 ? -1 : Math.sign(dir.z);
      dir.set(below ? 0.25 : 0.1, below ? -1 : 1, side * (below ? 0.35 : 0.85));
    } else {
      dir.y = 0;
      if (whole || dir.length() < 0.35) dir.copy(VIEWS.perspective.position).sub(VIEWS.perspective.target).setY(0);
      dir.normalize();
      dir.y = 0.42;
    }
    dir.normalize();
    const controls = this.viewer.controls;
    controls.maxPolarAngle = below ? Math.PI : Math.PI * 0.495;
    this.viewer.envs.group.visible = !below;
    const size = box.getBoundingSphere(new THREE.Sphere()).radius;
    const fov = THREE.MathUtils.degToRad(this.viewer.camera.fov);
    // under the hood keep the engine around the part in view
    const near = approach ? 1.9 : 1.1;
    const dist = THREE.MathUtils.clamp((size * 1.6) / Math.sin(fov / 2), near, 14);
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
    canvas.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
      this.hover(null);
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!down || e.button !== 0) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 4) return;
      this.select(pick(e));
    });
    // double-click opens what opens (doors, hood, boot, windows); anything else is framed
    canvas.addEventListener("dblclick", (e) => {
      const id = pick(e);
      if (id && this.car.isOpenable(id)) {
        this.select(id);
        this.toggleOpen(id);
      } else if (id) {
        this.select(id);
        this.focus(id);
      } else this.focus(null);
    });

    // hover: outline and name next to the cursor, one raycast per frame at most
    let pending: PointerEvent | null = null;
    canvas.addEventListener("pointermove", (e) => {
      if (e.buttons || e.pointerType === "touch") return;
      if (!pending)
        requestAnimationFrame(() => {
          const ev = pending!;
          pending = null;
          this.hover(pick(ev), ev.clientX, ev.clientY);
        });
      pending = e;
    });
    canvas.addEventListener("pointerleave", () => {
      pending = null;
      this.hover(null);
    });
  }

  private hovered: string | null = null;
  private tip = h("div", { className: "hover-tip", hidden: true });

  /** Outline the part under the mouse and show its name and what a double-click does. */
  private hover(id: string | null, x = 0, y = 0) {
    const canvas = this.viewer.renderer.domElement;
    if (!this.tip.isConnected) canvas.parentElement!.append(this.tip);
    const part = id ? PART_BY_ID.get(id) : undefined;
    if (part && id) {
      const r = canvas.parentElement!.getBoundingClientRect();
      this.tip.style.transform = `translate(${x - r.left + 14}px, ${y - r.top + 16}px)`;
    }
    if (id === this.hovered) return;
    this.hovered = id;
    canvas.style.cursor = id ? "pointer" : "";
    this.tip.hidden = !part;
    if (part && id) {
      const hint = this.car.isOpenable(id)
        ? `dublu-clic: ${actionLabel(part, this.car.isOpen(id)).toLowerCase()}`
        : "clic: detalii";
      this.tip.replaceChildren(part.name, h("small", { textContent: hint }));
    }
    const o = this.viewer.hoverOutline;
    o.selectedObjects = id && id !== this.selected ? this.car.meshesOf(id).filter((m) => m.visible) : [];
    o.enabled = o.selectedObjects.length > 0;
    this.viewer.invalidate();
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
    ids = [...new Set(ids.flatMap((id) => this.car.withNested(id)))];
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
    if (!this.car.hiddenParts().length) {
      $("#btn-show-all").classList.remove("nudge");
      if (this.isolated) {
        this.isolated = null; // undone: the buttons read "Izolează" again
        this.renderTag();
        this.info.refresh();
      }
    }
    this.placeTag();
    if (this.selected) this.viewer.outline.selectedObjects = this.car.meshesOf(this.selected).filter((m) => m.visible);
    this.showLinks(this.selected);
    this.viewer.invalidate(true);
  }

  /** Second press on the same part brings everything back. */
  isolate(id: string) {
    if (this.isIsolated(id)) {
      this.showAll();
      toast("Toate piesele sunt din nou vizibile");
      return;
    }
    const keep = new Set(this.car.withNested(id));
    const others = [...this.car.parts.keys()].filter((p) => !keep.has(p) && this.car.isVisible(p));
    this.setVisible(others, false);
    for (const k of keep) this.car.setVisible(k, true);
    this.afterVisibility();
    this.isolated = id;
    this.renderTag();
    this.info.refresh();
    toast("Piesă izolată — apasă încă o dată „Arată tot” pentru revenire");
  }

  private isolated: string | null = null;

  /** The part was isolated and the rest is still hidden (undo or "Arată tot" end it). */
  isIsolated(id: string) {
    return this.isolated === id && this.car.hiddenParts().length > 0;
  }

  hide(id: string) {
    this.setVisible([id], false);
    toast("Piesă ascunsă — butonul „Arată tot” din panoul lateral o readuce");
    const btn = $("#btn-show-all");
    btn.classList.remove("nudge");
    void btn.offsetWidth; // restart the animation
    btn.classList.add("nudge");
  }

  showAll() {
    this.isolated = null;
    $("#btn-show-all").classList.remove("nudge");
    const hidden = this.car.hiddenParts();
    if (hidden.length) this.setVisible(hidden, true);
    this.renderTag();
    this.info.refresh();
  }

  private runHinges() {
    this.viewer.animate((dt) => {
      const moving = this.car.step(dt);
      this.placeTag();
      if (!moving) {
        this.info.refresh();
        this.renderTag();
      }
      return moving;
    });
  }

  setOpen(id: string, open: boolean, record = true) {
    if (!this.car.isOpenable(id) || this.car.isOpen(id) === open) return;
    this.car.setOpen(id, open);
    const wind = this.car.windFraction(id) !== undefined;
    const label = wind ? (open ? "coborâre geam" : "ridicare geam") : open ? "deschidere" : "închidere";
    if (record) this.pushUndo({ label, undo: () => this.setOpen(id, !open, false) });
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
    this.autoXray = false;
    this.car.setXray(on, this.xrayKeep());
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
    $("#app").classList.toggle("dark-stage", id === "tehnic");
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
    for (const id of this.car.parts.keys()) if (this.car.isOpenable(id)) this.car.setOpen(id, false);
    this.runHinges();
    for (const id of this.car.parts.keys()) this.car.setVisible(id, true);
    this.afterVisibility();
    this.setMaintenance(false);
    this.setDiagnosis(false);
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
    $("#btn-maint").addEventListener("click", () => this.setMaintenance(!this.maint));
    $("#btn-diag").addEventListener("click", () => this.setDiagnosis(!this.diagOn));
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
          if (this.selected) this.hide(this.selected);
          return;
        case "x":
          return this.setXray(!this.car.xray);
        case "m":
          return this.setMaintenance(!this.maint);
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
  maintenance: (on) => app.setMaintenance(on),
  diagnose: (id) => {
    app.setDiagnosis(!!id);
    const sym = id ? SYMPTOM_BY_ID.get(id) : undefined;
    if (!sym) return;
    app.diagnosis.show(sym);
    app.showSymptom(sym);
  },
  screenOf: (id) => {
    const p = app.car.partBox(id).getCenter(new THREE.Vector3()).project(app.viewer.camera);
    const r = app.viewer.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  },
  setLights: (on) => app.setLights(on),
  search: (q) => {
    const input = $<HTMLInputElement>("#search");
    input.focus();
    input.value = q;
    input.dispatchEvent(new Event("input"));
  },
  idle: () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))),
};
