import { CATEGORIES, STATUS_LABEL, type Part } from "../data/catalog";
import { $, h } from "./dom";

export type Level = "incepator" | "avansat";

export interface InfoActions {
  focus(id: string): void;
  hide(id: string): void;
  isolate(id: string): void;
  toggleOpen(id: string): void;
  isOpenable(id: string): boolean;
  isOpen(id: string): boolean;
  close(): void;
}

const LEVEL_KEY = "dacia1310.level";

/** Part card with beginner / advanced text, accuracy status and actions. */
export class InfoCard {
  private el = $("#info");
  private part: Part | null = null;
  level: Level = (localStorage.getItem(LEVEL_KEY) as Level) || "incepator";

  constructor(private actions: InfoActions) {}

  show(part: Part) {
    this.part = part;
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
      a.isOpenable(p.id) && btn(a.isOpen(p.id) ? "Închide" : "Deschide", () => a.toggleOpen(p.id), "E"),
      btn("Izolează", () => a.isolate(p.id), "Arată doar această piesă"),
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
    if (p.opening) {
      meta.append(
        h("dt", { textContent: "Deschidere" }),
        h("dd", { textContent: `${Math.abs(p.opening.angle)}° (${STATUS_LABEL[p.opening.status].toLowerCase()})` }),
      );
    }

    const sources =
      this.level === "avansat" && p.sources?.length
        ? h("div", { className: "sources" }, h("b", { textContent: "Surse: " }), p.sources.join(" "))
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
      h("p", { textContent: this.level === "avansat" ? p.advanced : p.beginner }),
      meta,
      actions,
      sources,
    ];
    this.el.replaceChildren(...children.filter((c): c is Node => c !== null));
  }
}

const STATUS_HINT = {
  documentat: "Confirmat de un document tehnic citat",
  reconstituit: "Estimat din fotografii calibrate și date de referință",
  didactic: "Simplificat intenționat pentru explicație",
  neverificat: "Necesită documentare suplimentară",
} as const;
