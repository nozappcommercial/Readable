/** Colori dei libri: tinte fisse, contrasto del testo, hash deterministico. */

export const TINTE = [
  { fondo: "#8e2f25", testo: "#fff7ef" }, // Ceralacca
  { fondo: "#2f5d50", testo: "#f3f7f1" }, // Bottiglia
  { fondo: "#263a5c", testo: "#f2f5fb" }, // Notte
  { fondo: "#b8862b", testo: "#1d1712" }, // Senape
  { fondo: "#5b3a5e", testo: "#faf3fb" }, // Prugna
  { fondo: "#7d8c6a", testo: "#1d1712" }, // Salvia
  { fondo: "#a3542f", testo: "#fff6ef" }, // Terracotta
  { fondo: "#2b2b33", testo: "#f4f2ee" }, // Inchiostro
] as const;

export const TESTO_CHIARO = "#fff7ef";
export const TESTO_SCURO = "#1d1712";

/** FNV-1a a 32 bit: lo stesso id dà sempre la stessa tinta. */
export function fnv1a(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function tintaLibro(id: string) {
  return TINTE[fnv1a(id) % TINTE.length];
}

function canale(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: [number, number, number]) {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
}

export function luminanza(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * canale(r) + 0.7152 * canale(g) + 0.0722 * canale(b);
}

export function contrasto(a: string, b: string) {
  const [l1, l2] = [luminanza(a), luminanza(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// ---------- OKLCH (per limitare la croma e correggere la luminosità) ----------
type Lch = { l: number; c: number; h: number };

function lin(c: number) {
  return canale(c);
}
function delin(c: number) {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return v * 255;
}

export function rgbToOklch([r, g, b]: [number, number, number]): Lch {
  const lr = lin(r), lg = lin(g), lb = lin(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: Math.atan2(B, A) };
}

export function oklchToRgb({ l, c, h }: Lch): [number, number, number] {
  const A = c * Math.cos(h), B = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    delin(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    delin(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    delin(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ];
}

/**
 * Sceglie il testo (#fff7ef o #1d1712) con contrasto ≥ 4,5:1.
 * Se nessuno dei due ci arriva, scurisce o schiarisce il fondo in OKLCH a passi di 0,04.
 */
export function coppiaLeggibile(fondo: string): { fondo: string; testo: string } {
  let attuale = fondo;
  for (let i = 0; i < 12; i++) {
    const chiaro = contrasto(attuale, TESTO_CHIARO);
    const scuro = contrasto(attuale, TESTO_SCURO);
    if (chiaro >= 4.5 || scuro >= 4.5) return { fondo: attuale, testo: chiaro >= scuro ? TESTO_CHIARO : TESTO_SCURO };
    const lch = rgbToOklch(hexToRgb(attuale));
    lch.l += lch.l > 0.6 ? 0.04 : -0.04;
    attuale = rgbToHex(oklchToRgb(lch));
  }
  return { fondo: attuale, testo: luminanza(attuale) > 0.18 ? TESTO_SCURO : TESTO_CHIARO };
}
