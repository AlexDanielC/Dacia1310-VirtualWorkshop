import { describe, expect, it } from "vitest";
import { fold, searchParts } from "../../app/core/search";
import { PARTS } from "../../app/data/catalog";

describe("fold", () => {
  it("strips Romanian diacritics in both comma and cedilla forms", () => {
    expect(fold("Ștergătoare Țeavă")).toBe("stergatoare teava");
    expect(fold("Şurub ţeavă")).toBe("surub teava");
    expect(fold("  CAPOTĂ ")).toBe("capota");
  });
});

describe("searchParts", () => {
  it("finds parts by popular names without diacritics", () => {
    expect(searchParts(PARTS, "capota")[0].part.id).toBe("capota");
    expect(searchParts(PARTS, "buson")[0].part.id).toBe("buson_rezervor");
    expect(searchParts(PARTS, "stergatoare")[0].part.id).toBe("stergatoare");
    expect(searchParts(PARTS, "filtru ulei")[0].part.id).toBe("filtru_ulei");
    expect(searchParts(PARTS, "carburator")[0].part.id).toBe("carburator");
  });

  it("requires every query word to match", () => {
    const ids = searchParts(PARTS, "far stanga", 10).map((h) => h.part.id);
    expect(ids).toEqual(expect.arrayContaining(["far_si", "far_se"]));
    expect(ids).not.toContain("far_di");
  });

  it("returns nothing for an empty query or an unknown part", () => {
    expect(searchParts(PARTS, "   ")).toEqual([]);
    expect(searchParts(PARTS, "turbocompresor")).toEqual([]);
  });
});
