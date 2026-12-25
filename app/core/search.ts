import type { Part } from "../data/catalog";

/** Lower-case and strip Romanian diacritics (ă â î ș ț, including cedilla forms). */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[şș]/g, "s")
    .replace(/[ţț]/g, "t")
    .trim();
}

export interface Hit {
  part: Part;
  score: number;
  matched: string;
}

/**
 * Rank parts against a query. Technical names and popular aliases count the
 * same; prefix matches beat substring matches, and every query word must hit.
 */
export function searchParts(parts: Part[], query: string, limit = 8): Hit[] {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const hits: Hit[] = [];
  for (const part of parts) {
    const names = [part.name, ...part.aliases];
    let best = 0;
    let matched = part.name;
    for (const n of names) {
      const f = fold(n);
      let s = 0;
      let all = true;
      for (const w of words) {
        if (f === w) s += 10;
        else if (f.startsWith(w)) s += 6;
        else if (f.split(/\s+/).some((t) => t.startsWith(w))) s += 4;
        else if (f.includes(w)) s += 2;
        else {
          all = false;
          break;
        }
      }
      if (all && s > best) {
        best = s + (n === part.name ? 0.5 : 0);
        matched = n;
      }
    }
    if (best > 0) hits.push({ part, score: best, matched });
  }
  hits.sort((a, b) => b.score - a.score || a.part.name.localeCompare(b.part.name, "ro"));
  return hits.slice(0, limit);
}
