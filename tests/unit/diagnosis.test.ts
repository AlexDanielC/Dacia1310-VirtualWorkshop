import { describe, expect, it } from "vitest";
import { PART_BY_ID } from "../../app/data/catalog";
import { PLANNED, SYMPTOMS, searchSymptoms, symptomsOf } from "../../app/data/diagnosis";

describe("diagnosis (manual Tab. 17)", () => {
  it("has unique symptom ids", () => {
    const ids = SYMPTOMS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("names only parts that exist or that v0.3 plans to model", () => {
    const planned = new Set<string>(PLANNED);
    for (const s of SYMPTOMS)
      for (const c of s.causes)
        for (const id of c.parts) expect(PART_BY_ID.has(id) || planned.has(id), `${s.id}: ${id}`).toBe(true);
  });

  it("does not list a planned part that is already in the catalogue", () => {
    for (const id of PLANNED) expect(PART_BY_ID.has(id), id).toBe(false);
  });

  it("cites a page of Chapter 17 for every symptom and cause", () => {
    for (const s of SYMPTOMS) {
      expect(s.causes.length, s.id).toBeGreaterThan(0);
      for (const r of [s.ref, ...s.causes.map((c) => c.ref)]) {
        expect(r.p, s.id).toBeGreaterThanOrEqual(182);
        expect(r.p, s.id).toBeLessThanOrEqual(220);
      }
    }
  });

  it("finds symptoms by plain words, without diacritics", () => {
    expect(searchSymptoms("se supraincalzeste").map((s) => s.id)).toContain("supraincalzire");
    expect(searchSymptoms("nu porneste").length).toBeGreaterThan(2);
    expect(symptomsOf("filtru_aer").map((s) => s.id)).toContain("lipsa_putere");
  });
});
