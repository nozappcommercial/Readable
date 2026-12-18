import { fnv1a } from "@/lib/colori";
import type { LibroVisuale } from "@/modules/libro/types";
import type { Disposizione, LibroInScaffale, ShelfItem } from "./types";

/** Pixel per centimetro del libro vero, sullo scaffale. */
export const PX_CM = 10;
/** Altezza del vano (parete compresa la fascia sopra i libri): ci stanno in piedi libri fino a 26 cm. */
export const ALTEZZA_VANO = 280;
/** Altezza utile del ripiano: una pila non può superarla. */
export const ALTEZZA_RIPIANO = 260;
export const MAX_PILA = 6;
export const INCLINAZIONE_DEFAULT = 12;

/**
 * Misure del libro in px: h = altezza_cm × 10 (21 cm se manca o è fuori misura);
 * w (spessore) = clamp(28, 10 + pagine × 0,07, 76). Il minimo di 28 px tiene leggibile il titolo sul dorso.
 */
export function misureLibro(libro: Pick<LibroVisuale, "height_cm" | "page_count">, scala = 1) {
  const cm = libro.height_cm && libro.height_cm >= 10 && libro.height_cm <= 35 ? libro.height_cm : 21;
  const h = cm * PX_CM * scala;
  const w = Math.min(76, Math.max(28, 10 + (libro.page_count ?? 200) * 0.07)) * scala;
  return { h, w };
}

/** Gradi effettivi: null = 12° verso destra; il segno dice il lato (negativo = sinistra). */
export function gradiInclinazione(inclinazione: number | null) {
  const g = inclinazione ?? INCLINAZIONE_DEFAULT;
  const ass = Math.min(16, Math.max(8, Math.abs(g)));
  return { gradi: ass, lato: g < 0 ? ("sinistra" as const) : ("destra" as const) };
}

/** Sfalsamento orizzontale di un libro in pila: ±2–6 px, fisso per pila e posizione. */
export function sfalsamento(pilaId: string, indice: number) {
  const h = fnv1a(`${pilaId}:${indice}`);
  const ampiezza = 2 + (h % 5); // 2..6
  return (h >> 3) % 2 ? ampiezza : -ampiezza;
}

/** Costruisce i posti dello scaffale: ordine per position, poi pila_ordine (0 = in cima). */
export function costruisciElementi(libri: LibroInScaffale[]): ShelfItem[] {
  const ordinati = [...libri].sort((a, b) => a.position - b.position || (a.pila_ordine ?? 0) - (b.pila_ordine ?? 0));
  const elementi: ShelfItem[] = [];
  const pile = new Map<string, Extract<ShelfItem, { type: "pila" }>>();
  for (const l of ordinati) {
    if (l.disposizione === "pila" && l.pila_id) {
      const esistente = pile.get(l.pila_id);
      if (esistente) {
        esistente.libri.push(l);
        continue;
      }
      const pila = { type: "pila" as const, id: `pila:${l.pila_id}`, pilaId: l.pila_id, libri: [l] };
      pile.set(l.pila_id, pila);
      elementi.push(pila);
      continue;
    }
    const disposizione = (l.disposizione === "pila" ? "sdraiato" : l.disposizione) as Exclude<Disposizione, "pila">;
    elementi.push({ type: "book", id: l.id, libro: l, disposizione, inclinazione: disposizione === "inclinato" ? l.inclinazione : null });
  }
  for (const p of pile.values()) p.libri.sort((a, b) => (a.pila_ordine ?? 0) - (b.pila_ordine ?? 0));
  return elementi;
}

/** Larghezza occupata da un posto sullo scaffale (serve allo scorrimento orizzontale). */
export function larghezzaElemento(item: ShelfItem, scala = 1): number {
  if (item.type === "pila") {
    let min = 0;
    let max = 0;
    item.libri.forEach((l, i) => {
      const { h } = misureLibro(l.book, scala);
      const o = sfalsamento(item.pilaId, i) * scala;
      min = Math.min(min, o);
      max = Math.max(max, o + h);
    });
    return max - min;
  }
  const { h, w } = misureLibro(item.libro.book, scala);
  switch (item.disposizione) {
    case "inclinato": {
      const t = (gradiInclinazione(item.inclinazione).gradi * Math.PI) / 180;
      return w * Math.cos(t) + h * Math.sin(t);
    }
    case "sdraiato":
      return h;
    case "vetrina":
      return ((h - 4) * 2) / 3;
    default:
      return w;
  }
}

/** Altezza totale di una pila (somma degli spessori). */
export function altezzaPila(libri: Pick<LibroInScaffale, "book">[], scala = 1) {
  return libri.reduce((a, l) => a + misureLibro(l.book, scala).w, 0);
}

/** Si può aggiungere questo libro alla pila (o allo sdraiato) senza superare 6 libri e il ripiano? */
export function puoImpilare(bersaglio: ShelfItem, libro: Pick<LibroInScaffale, "book">) {
  const sotto = bersaglio.type === "pila" ? bersaglio.libri : bersaglio.disposizione === "sdraiato" ? [bersaglio.libro] : null;
  if (!sotto) return false;
  return sotto.length < MAX_PILA && altezzaPila([...sotto, libro]) <= ALTEZZA_RIPIANO;
}

export const ETICHETTE_DISPOSIZIONE: Record<Disposizione, string> = {
  verticale: "In piedi",
  inclinato: "Inclinato",
  sdraiato: "Sdraiato",
  pila: "In pila",
  vetrina: "In vetrina",
};

/** Nome accessibile: «{titolo}, {autore}[, sto leggendo], inclinato» o «…, in pila, 2 di 4 dall'alto». */
export function nomeLibro(l: LibroInScaffale, pila?: { indice: number; totale: number }) {
  const base = `${l.book.title}, ${l.book.authors[0] ?? "autore sconosciuto"}${l.status === "reading" ? ", sto leggendo" : ""}`;
  if (pila) return `${base}, in pila, ${pila.indice + 1} di ${pila.totale} dall'alto`;
  switch (l.disposizione) {
    case "inclinato":
      return `${base}, inclinato`;
    case "sdraiato":
      return `${base}, sdraiato`;
    case "vetrina":
      return `${base}, in vetrina`;
    default:
      return base;
  }
}

/** Posizione nella pila a parole (foglio «Pila di {n} libri»). */
export function postoInPila(indice: number, totale: number) {
  if (indice === 0) return "In cima";
  if (indice === totale - 1) return "Alla base";
  return "In mezzo";
}
