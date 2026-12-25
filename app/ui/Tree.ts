import { CATEGORIES, PARTS, STATUS_COLOR, STATUS_LABEL } from "../data/catalog";
import { $, h } from "./dom";

export interface TreeHandlers {
  select(id: string): void;
  toggleVisible(id: string): void;
  toggleCategory(ids: string[]): void;
  available(id: string): boolean;
}

/** Sidebar component tree, grouped by category, with visibility toggles. */
export class Tree {
  private rows = new Map<string, HTMLElement>();
  private groups = new Map<string, { summary: HTMLElement; ids: string[] }>();

  constructor(handlers: TreeHandlers) {
    const nav = $("#tree");
    nav.replaceChildren();
    let count = 0;
    for (const cat of CATEGORIES) {
      const parts = PARTS.filter((p) => p.category === cat.id && handlers.available(p.id));
      if (!parts.length) continue;
      count += parts.length;
      const ids = parts.map((p) => p.id);
      const eye = h("button", { className: "eye", title: "Arată / ascunde grupul", textContent: "◉" });
      eye.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        handlers.toggleCategory(ids);
      });
      const summary = h("summary", {}, h("span", { className: "grow", textContent: cat.name }), eye);
      const det = h("details", { open: cat.id !== "habitaclu" }, summary);
      for (const p of parts) {
        const dot = h("span", { className: "status-dot", title: STATUS_LABEL[p.status] });
        dot.style.background = STATUS_COLOR[p.status];
        const peye = h("button", { className: "eye", title: "Arată / ascunde (H)", textContent: "◉" });
        peye.addEventListener("click", (e) => {
          e.stopPropagation();
          handlers.toggleVisible(p.id);
        });
        const row = h(
          "div",
          { className: "row", tabIndex: 0, dataset: { id: p.id } },
          dot,
          h("span", { className: "grow", textContent: p.name }),
          peye,
        );
        row.addEventListener("click", () => handlers.select(p.id));
        row.addEventListener("keydown", (e) => {
          if (e.key === "Enter") handlers.select(p.id);
        });
        this.rows.set(p.id, row);
        det.append(row);
      }
      this.groups.set(cat.id, { summary, ids });
      nav.append(det);
    }
    $("#part-count").textContent = String(count);
  }

  setSelected(id: string | null) {
    for (const [pid, row] of this.rows) row.classList.toggle("selected", pid === id);
    if (id) {
      const row = this.rows.get(id);
      const det = row?.closest("details");
      if (det && !det.open) det.open = true;
      row?.scrollIntoView({ block: "nearest" });
    }
  }

  /**
   * Maintenance filter: only the given parts stay listed, each with a short
   * interval badge and the full checks in its tooltip. null lists everything again.
   */
  setMaintenance(notes: Map<string, { badge: string; title: string }> | null) {
    for (const [id, row] of this.rows) {
      row.querySelector(".when")?.remove();
      const n = notes?.get(id);
      row.classList.toggle("filtered", !!notes && !n);
      if (n) {
        const when = h("small", { className: "when", textContent: n.badge, title: n.title });
        row.insertBefore(when, row.querySelector(".eye"));
      }
    }
    for (const { summary, ids } of this.groups.values()) {
      const det = summary.parentElement as HTMLDetailsElement;
      det.classList.toggle("filtered", !!notes && !ids.some((id) => notes.has(id)));
      if (notes && !det.classList.contains("filtered")) det.open = true;
    }
  }

  setVisibility(isVisible: (id: string) => boolean) {
    for (const [id, row] of this.rows) {
      const v = isVisible(id);
      row.classList.toggle("hidden-part", !v);
      row.querySelector(".eye")!.textContent = v ? "◉" : "○";
    }
    for (const { summary, ids } of this.groups.values()) {
      const any = ids.some(isVisible);
      summary.classList.toggle("hidden-part", !any);
      summary.querySelector(".eye")!.textContent = any ? "◉" : "○";
    }
  }
}
