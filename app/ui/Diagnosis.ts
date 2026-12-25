import { PART_BY_ID } from "../data/catalog";
import { SYSTEM_LABEL, partsOf, searchSymptoms, type Cause, type Symptom, type System } from "../data/diagnosis";
import { MANUAL, cite } from "../data/workshop";
import { $, h } from "./dom";

export interface DiagnosisHandlers {
  /** a symptom was opened (null: back to the list) */
  symptom(s: Symptom | null): void;
  /** go to a part of a cause */
  part(id: string): void;
  /** outline only these parts while a cause is hovered; null restores the symptom */
  hover(ids: string[] | null): void;
  available(id: string): boolean;
}

/**
 * Fault finding in the sidebar, in place of the component tree: pick a symptom,
 * read its causes (remedy, who can do it, manual page) and jump to the parts.
 */
export class Diagnosis {
  private readonly root = $("#diag");
  private query = "";
  current: Symptom | null = null;

  constructor(private readonly on: DiagnosisHandlers) {}

  show(s: Symptom | null = this.current) {
    this.current = s;
    if (s) this.renderSymptom(s);
    else this.renderList();
    this.root.scrollTop = 0;
  }

  private renderList() {
    const input = h("input", {
      type: "search",
      placeholder: "Ce face mașina? (ex. fierbe, nu pornește)",
      value: this.query,
      autocomplete: "off",
    });
    const list = h("div", { className: "diag-groups" });
    const fill = () => {
      const hits = searchSymptoms(this.query);
      const bySystem = new Map<System, Symptom[]>();
      for (const s of hits) bySystem.set(s.system, [...(bySystem.get(s.system) ?? []), s]);
      list.replaceChildren(
        ...[...bySystem].map(([sys, items]) =>
          h(
            "section",
            {},
            h("h4", { textContent: SYSTEM_LABEL[sys] }),
            ...items.map((s) => {
              const b = h(
                "button",
                { className: "diag-symptom" },
                h("span", { textContent: s.title }),
                h("small", { textContent: `${s.causes.length} cauze` }),
              );
              b.addEventListener("click", () => this.open(s));
              return b;
            }),
          ),
        ),
      );
      if (!hits.length) list.append(h("p", { className: "diag-empty", textContent: "Niciun simptom găsit." }));
    };
    input.addEventListener("input", () => {
      this.query = input.value;
      fill();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const first = searchSymptoms(this.query)[0];
      if (first) this.open(first);
    });
    fill();
    this.root.replaceChildren(
      h("p", {
        className: "diag-intro",
        textContent: `Simptome și cauze din tabelele de defecte ale manualului (cap. 17). Alege ce observi la mașină.`,
      }),
      input,
      list,
    );
    requestAnimationFrame(() => input.focus());
  }

  private open(s: Symptom) {
    this.show(s);
    this.on.symptom(s);
  }

  private renderSymptom(s: Symptom) {
    const back = h("button", { className: "diag-back", textContent: "← Toate simptomele" });
    back.addEventListener("click", () => {
      this.show(null);
      this.on.symptom(null);
    });
    const owner = s.causes.filter((c) => c.owner).length;
    const head = h(
      "div",
      { className: "diag-head" },
      h("small", { textContent: SYSTEM_LABEL[s.system] }),
      h("h3", { textContent: s.title }),
      h("p", {
        textContent:
          owner > 0
            ? `${s.causes.length} cauze posibile, ${owner} le poate rezolva și posesorul. Cauzele sunt în ordinea din manual.`
            : `${s.causes.length} cauze posibile; după manual, toate se rezolvă în atelier.`,
      }),
    );
    const list = h("ol", { className: "diag-causes" }, ...s.causes.map((c) => this.cause(c)));
    const hint = partsOf(s).some((id) => this.on.available(id))
      ? "Piesele implicate sunt conturate cu albastru. Mouse-ul pe o cauză arată doar piesele ei; un clic pe piesă o deschide."
      : "";
    this.root.replaceChildren(
      back,
      head,
      hint && h("p", { className: "diag-hint", textContent: hint }),
      list,
      h("p", { className: "diag-source", textContent: `${MANUAL}, ${cite(s.ref)}.` }),
    );
  }

  private cause(c: Cause) {
    const who = h("span", {
      className: `diag-who ${c.owner ? "owner" : "shop"}`,
      textContent: c.owner ? "Posesor" : "Atelier",
      title: c.owner ? "Manualul spune că o poate face și posesorul" : "Manualul o lasă atelierului",
    });
    const parts = c.parts.filter((id) => this.on.available(id));
    const chips = h(
      "div",
      { className: "diag-parts" },
      ...parts.map((id) => {
        const b = h("button", { textContent: PART_BY_ID.get(id)?.name ?? id, title: "Arată piesa" });
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          this.on.part(id);
        });
        return b;
      }),
    );
    const li = h(
      "li",
      {},
      h("div", { className: "diag-cause" }, h("b", { textContent: c.text }), who),
      h(
        "div",
        { className: "diag-fix" },
        h("span", { textContent: `Remediere: ${c.fix}` }),
        h("small", { textContent: cite(c.ref) }),
      ),
      parts.length ? chips : null,
    );
    if (parts.length) {
      li.addEventListener("mouseenter", () => this.on.hover(parts));
      li.addEventListener("mouseleave", () => this.on.hover(null));
    }
    return li;
  }
}
