/** Voci troppo generiche nelle categorie di Google Books («Fiction / Fantasy / General»). */
const GENERICHE = new Set(["general", "fiction", "nonfiction", "non-fiction", "juvenile fiction", "young adult fiction", "literary collections", "narrativa", "generale"]);

/**
 * Generi leggibili da categorie gerarchiche: «Fiction / Fantasy / Romance» e «Fiction / Romance / Fantasy»
 * diventano «Fantasy», «Romance», senza doppioni e senza le voci generiche. Se resta solo il generico, lo tiene.
 */
export function generiLeggibili(categorie: string[], max = 4): string[] {
  const visti = new Map<string, string>();
  for (const c of categorie) {
    const parti = c.split("/").map((p) => p.trim()).filter(Boolean);
    const utili = parti.filter((p) => !GENERICHE.has(p.toLowerCase()));
    for (const p of utili.length ? utili : parti.slice(0, 1)) {
      const k = p.toLowerCase();
      if (!visti.has(k)) visti.set(k, p);
    }
  }
  return [...visti.values()].slice(0, max);
}
