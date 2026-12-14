/** Percorsi visibili senza accesso. */
const PUBBLICI = ["/login", "/auth", "/blog", "/offline", "/api/copertina", "/sw.js"];

export function isPublicPath(path: string) {
  return path === "/" || PUBBLICI.some((p) => path === p || path.startsWith(`${p}/`));
}

/** Aree riservate a ruoli specifici, con il toast mostrato a chi non può entrare. */
export const AREE_RISERVATE = [
  { prefisso: "/redazione", ruoli: ["editor", "admin"], messaggio: "Questa area è riservata alla redazione." },
  { prefisso: "/admin", ruoli: ["admin"], messaggio: "Questa area è riservata agli admin." },
] as const;

export function areaRiservata(path: string) {
  return AREE_RISERVATE.find((a) => path === a.prefisso || path.startsWith(`${a.prefisso}/`));
}
