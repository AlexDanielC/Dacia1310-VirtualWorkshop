import { CATEGORIES, PART_BY_ID, STATUS_LABEL, type Part, type Status } from "../data/catalog";
import { LINK_LABEL, MANUAL, cite, workshopOf, type ManualRef, type Workshop } from "../data/workshop";
import { $, h } from "./dom";

export type Level = "incepator" | "avansat";

export interface InfoActions {
  focus(id: string): void;
  hide(id: string): void;
  isolate(id: string): void;
  /** the part is isolated: the button then brings everything back */
  isIsolated(id: string): boolean;
  toggleOpen(id: string): void;
  isOpenable(id: string): boolean;
  isOpen(id: string): boolean;
  /** share of the glass a window winds down, undefined for other parts */
  windFraction(id: string): number | undefined;
  /** open another part's card (from a link) */
  goTo(id: string): void;
  /** outline only this linked part while hovered; null restores all links */
  hoverLink(id: string | null): void;
  /** the part exists in the loaded model */
  available(id: string): boolean;
  close(): void;
}

const LEVEL_KEY = "dacia1310.level";
const OPEN_KEY = "dacia1310.sections";

export type SectionId = "acces" | "legaturi" | "verificari";

/** Which workshop sections are expanded; access starts open. */
function openSections(): Set<SectionId> {
  try {
    const v = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "null");
    if (Array.isArray(v)) return new Set(v as SectionId[]);
  } catch {
    /* default below */
  }
  return new Set(["acces"]);
}

function ref(r?: ManualRef, status?: Status) {
  if (!r && !status) return null;
  return h(
    "span",
    { className: "ref" },
    status ? h("i", { className: `dot ${status}`, title: STATUS_LABEL[status] }) : null,
    r ? h("span", { textContent: cite(r), title: `${MANUAL}, ${cite(r)}` }) : null,
  );
}

export function actionLabel(p: Part, open: boolean) {
  if (p.winding) return open ? "Ridică geamul" : "Coboară geamul";
  return open ? "Închide" : "Deschide";
}

/** Part card with beginner / advanced text, accuracy status and actions. */
export class InfoCard {
  private el = $("#info");
  private part: Part | null = null;
  level: Level = (localStorage.getItem(LEVEL_KEY) as Level) || "incepator";

  constructor(private actions: InfoActions) {}

  private reveal?: SectionId;

  /** A revealed section (search: access, maintenance: checks) opens whatever was saved. */
  show(part: Part, reveal?: SectionId) {
    this.part = part;
    this.reveal = reveal;
    this.render();
    this.el.hidden = false;
  }

  hide() {
    this.part = null;
    this.el.hidden = true;
  }

  get current() {
    return this.part;
  }

  refresh() {
    if (this.part) this.render();
  }

  private render() {
    const p = this.part!;
    const a = this.actions;
    const close = h("button", { className: "close", title: "Închide (Esc)", textContent: "✕" });
    close.addEventListener("click", () => a.close());

    const level = h("div", { className: "level", role: "group" });
    for (const [id, label] of [
      ["incepator", "Începător"],
      ["avansat", "Avansat"],
    ] as const) {
      const b = h("button", { textContent: label, className: this.level === id ? "active" : "" });
      b.addEventListener("click", () => {
        this.level = id;
        localStorage.setItem(LEVEL_KEY, id);
        this.render();
      });
      level.append(b);
    }

    const btn = (label: string, fn: () => void, title = "") => {
      const b = h("button", { textContent: label, title });
      b.addEventListener("click", fn);
      return b;
    };
    const actions = h(
      "div",
      { className: "actions" },
      btn("Centrează", () => a.focus(p.id), "F"),
      a.isOpenable(p.id) && btn(actionLabel(p, a.isOpen(p.id)), () => a.toggleOpen(p.id), "E"),
      a.isIsolated(p.id)
        ? btn("Arată tot", () => a.isolate(p.id), "Readuce toate piesele")
        : btn("Izolează", () => a.isolate(p.id), "Arată doar această piesă; încă un clic readuce tot"),
      btn("Ascunde", () => a.hide(p.id), "H"),
    );

    const cat = CATEGORIES.find((c) => c.id === p.category)?.name ?? "";
    const meta = h(
      "dl",
      { className: "meta" },
      h("dt", { textContent: "Locație" }),
      h("dd", { textContent: p.location }),
      h("dt", { textContent: "Grupă" }),
      h("dd", { textContent: cat }),
    );
    const wind = a.windFraction(p.id);
    if (p.winding && wind !== undefined) {
      meta.append(
        h("dt", { textContent: "Coborâre" }),
        h("dd", {
          textContent: `${wind >= 0.995 ? "completă" : `${Math.round(wind * 100)}% din geam`} (${STATUS_LABEL[p.winding.status].toLowerCase()})`,
        }),
      );
    }
    if (p.opening) {
      meta.append(
        h("dt", { textContent: "Deschidere" }),
        h("dd", { textContent: `${Math.abs(p.opening.angle)}° (${STATUS_LABEL[p.opening.status].toLowerCase()})` }),
      );
    }

    const w = workshopOf(p.id);
    const sourceList = [...(p.sources ?? []), ...(w ? [`${MANUAL} (paginile sunt citate în secțiuni).`] : [])];
    const sources =
      this.level === "avansat" && sourceList.length
        ? h("div", { className: "sources" }, h("b", { textContent: "Surse: " }), sourceList.join(" "))
        : null;

    const children: (Node | null)[] = [
      h(
        "header",
        {},
        h(
          "div",
          {},
          h("h3", { textContent: p.name }),
          h("div", { className: "aka", textContent: p.aliases.slice(0, 4).join(" · ") }),
        ),
        close,
      ),
      h(
        "div",
        { className: "badges" },
        h("span", {
          className: `badge ${p.status}`,
          textContent: STATUS_LABEL[p.status],
          title: STATUS_HINT[p.status],
        }),
        level,
      ),
      h("p", { className: "desc", textContent: this.level === "avansat" ? p.advanced : p.beginner }),
      meta,
      actions,
      w ? this.workshop(w) : null,
      sources,
    ];
    this.el.replaceChildren(...children.filter((c): c is Node => c !== null));
  }

  private workshop(w: Workshop) {
    const open = openSections();
    const section = (id: SectionId, title: string, count: number, body: Node) => {
      const d = h(
        "details",
        { className: "ws", open: open.has(id) || id === this.reveal },
        h("summary", {}, title, h("small", { textContent: ` ${count}` })),
        body,
      );
      d.dataset.section = id;
      d.addEventListener("toggle", () => {
        const now = openSections();
        if (d.open) now.add(id);
        else now.delete(id);
        localStorage.setItem(OPEN_KEY, JSON.stringify([...now]));
      });
      return d;
    };
    const out = h("div", { className: "workshop" });

    if (w.access) {
      const x = w.access;
      const body = h(
        "div",
        {},
        h("p", { className: "lead" }, x.summary, " ", ref(x.ref, x.status)),
        x.steps?.length ? h("ol", {}, ...x.steps.map((t) => h("li", { textContent: t }))) : null,
        x.tools?.length || x.owner
          ? h(
              "div",
              { className: "tags" },
              ...(x.tools ?? []).map((t) => h("span", { className: "tag", textContent: t })),
              x.owner ? h("span", { className: "tag own", textContent: "se poate face acasă" }) : null,
            )
          : null,
      );
      out.append(section("acces", "Acces", x.steps?.length ?? 1, body));
    }

    if (w.links?.length) {
      const ul = h("ul", { className: "links" });
      for (const l of w.links) {
        const target = PART_BY_ID.get(l.to);
        const ok = !!target && this.actions.available(l.to);
        const name = h(ok ? "button" : "span", { className: "to", textContent: target?.name ?? l.to });
        if (ok) {
          name.addEventListener("click", () => this.actions.goTo(l.to));
          name.addEventListener("mouseenter", () => this.actions.hoverLink(l.to));
          name.addEventListener("mouseleave", () => this.actions.hoverLink(null));
        }
        ul.append(
          h(
            "li",
            {},
            h("span", { className: `kind ${l.kind}`, textContent: LINK_LABEL[l.kind] }),
            name,
            h("div", { className: "why" }, l.text, " ", ref(l.ref)),
          ),
        );
      }
      out.append(section("legaturi", "Legături", w.links.length, ul));
    }

    if (w.checks?.length) {
      const ul = h("ul", { className: "checks" });
      for (const c of w.checks) {
        ul.append(
          h(
            "li",
            {},
            h("div", { className: "what" }, c.what, " ", ref(c.ref, c.status)),
            c.value ? h("div", { className: "val", textContent: c.value }) : null,
            c.interval || c.tool
              ? h(
                  "div",
                  { className: "tags" },
                  c.interval ? h("span", { className: "tag when", textContent: c.interval }) : null,
                  c.tool ? h("span", { className: "tag", textContent: c.tool }) : null,
                )
              : null,
          ),
        );
      }
      out.append(section("verificari", "Verificări", w.checks.length, ul));
    }

    if (w.note) out.append(h("p", { className: "ws-note", textContent: w.note }));
    return out;
  }
}

const STATUS_HINT = {
  documentat: "Confirmat de un document tehnic citat",
  reconstituit: "Estimat din fotografii calibrate și date de referință",
  didactic: "Simplificat intenționat pentru explicație",
  neverificat: "Necesită documentare suplimentară",
} as const;
