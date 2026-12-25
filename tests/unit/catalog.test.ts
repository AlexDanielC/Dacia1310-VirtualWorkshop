import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATEGORIES, PARTS } from "../../app/data/catalog";

/** Part ids exported by blender/export.py (PARTS dict keys and WHEELS keys). */
function exportedIds(): string[] {
  const src = readFileSync(new URL("../../blender/export.py", import.meta.url), "utf8");
  const ids = [...src.matchAll(/^\s+"([a-z_]+)": \(\[/gm)].map((m) => m[1]);
  const wheels = src.match(/WHEELS = \{([^}]*)\}/)![1];
  ids.push(...[...wheels.matchAll(/"(roata_[a-z]+)"/g)].map((m) => m[1]));
  return ids;
}

describe("catalogue", () => {
  it("has unique ids", () => {
    const ids = PARTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("matches the parts exported from Blender one to one", () => {
    expect(new Set(exportedIds())).toEqual(new Set(PARTS.map((p) => p.id)));
  });

  it("gives every part texts at both levels and a known category", () => {
    const cats = new Set(CATEGORIES.map((c) => c.id));
    for (const p of PARTS) {
      expect(p.beginner.length, p.id).toBeGreaterThan(10);
      expect(p.advanced.length, p.id).toBeGreaterThan(10);
      expect(cats.has(p.category), p.id).toBe(true);
    }
  });

  it("marks every opening travel with an accuracy status", () => {
    for (const p of PARTS.filter((x) => x.opening)) {
      expect(p.opening!.status, p.id).toMatch(/documentat|reconstituit|didactic|neverificat/);
    }
  });
});
