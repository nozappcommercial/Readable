/** Percorsi visibili senza accesso. Aggiungi qui le pagine pubbliche di nuovi moduli. */
const PUBLIC_PREFIXES = ["/login", "/auth", "/blog"];

export function isPublicPath(path: string) {
  return path === "/" || PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}
