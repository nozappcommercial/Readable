/** «24.00 cm», «9.5 in», «240 mm» → cm; null se manca o non è un'altezza plausibile di libro. */
export function altezzaCm(testo?: string): number | null {
  const m = testo?.trim().match(/^([\d.,]+)\s*(cm|mm|in|inches)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  const unita = (m[2] ?? "cm").toLowerCase();
  const cm = unita === "mm" ? n / 10 : unita.startsWith("in") ? n * 2.54 : n;
  return cm >= 10 && cm <= 35 ? Math.round(cm * 10) / 10 : null;
}

/**
 * Open Library: «20 x 13 x 2 centimeters», «8.5 x 5.5 x 1 inches» → altezza in cm.
 * Il lato più lungo tra i primi due è l'altezza (l'ordine non è sempre lo stesso).
 */
export function altezzaDaDimensioni(testo?: string): number | null {
  const m = testo?.trim().match(/^([\d.,]+)\s*x\s*([\d.,]+)(?:\s*x\s*[\d.,]+)?\s*(centimeters|cm|millimeters|mm|inches|in)\b/i);
  if (!m) return null;
  const lato = Math.max(parseFloat(m[1].replace(",", ".")), parseFloat(m[2].replace(",", ".")));
  const u = m[3].toLowerCase();
  const unita = u.startsWith("mil") || u === "mm" ? "mm" : u.startsWith("in") ? "in" : "cm";
  return altezzaCm(`${lato} ${unita}`);
}
