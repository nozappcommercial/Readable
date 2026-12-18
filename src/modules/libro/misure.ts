/** «24.00 cm», «9.5 in», «240 mm» → cm; null se manca o non è un'altezza plausibile di libro. */
export function altezzaCm(testo?: string): number | null {
  const m = testo?.trim().match(/^([\d.,]+)\s*(cm|mm|in|inches)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  const unita = (m[2] ?? "cm").toLowerCase();
  const cm = unita === "mm" ? n / 10 : unita.startsWith("in") ? n * 2.54 : n;
  return cm >= 10 && cm <= 35 ? Math.round(cm * 10) / 10 : null;
}
