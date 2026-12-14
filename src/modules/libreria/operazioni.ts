import { puoImpilare } from "./elementi";
import type { Disposizione, LibroInScaffale, ShelfItem } from "./types";

/** Operazioni locali sui posti di uno scaffale: anteprima e aggiornamento ottimistico (stesse regole delle RPC). */

type Libro = Extract<ShelfItem, { type: "book" }>;

export const eLibro = (i: ShelfItem | undefined | null): i is Libro => !!i && i.type === "book";
const inPiedi = (i: ShelfItem | undefined) => eLibro(i) && i.disposizione === "verticale";
export const impilabile = (i: ShelfItem | undefined | null) => !!i && (i.type === "pila" || i.disposizione === "sdraiato");

/** Lato in cui pende: inclinazione negativa = sinistra. */
const latoDi = (inclinazione: number | null) => ((inclinazione ?? 12) < 0 ? -1 : 1);

/** Ha un vicino in piedi da quel lato? */
export function haAppoggio(items: ShelfItem[], indice: number, lato: -1 | 1) {
  return inPiedi(items[indice + lato]);
}

/** Un inclinato senza vicino in piedi dal lato in cui pende torna in piedi. */
export function verificaAppoggi(items: ShelfItem[]): ShelfItem[] {
  let cambiato = true;
  let att = items;
  while (cambiato) {
    cambiato = false;
    att = att.map((it, i) => {
      if (eLibro(it) && it.disposizione === "inclinato" && !haAppoggio(att, i, latoDi(it.inclinazione) as -1 | 1)) {
        cambiato = true;
        return conDisposizione(it, "verticale", null);
      }
      return it;
    });
  }
  return att;
}

function conDisposizione(it: Libro, d: Exclude<Disposizione, "pila">, inclinazione: number | null): Libro {
  return { ...it, disposizione: d, inclinazione: d === "inclinato" ? inclinazione : null, libro: { ...it.libro, disposizione: d, inclinazione: d === "inclinato" ? inclinazione : null, pila_id: null, pila_ordine: null } };
}

export function applicaDisposizione(items: ShelfItem[], id: string, d: Exclude<Disposizione, "pila">, inclinazione: number | null) {
  return verificaAppoggi(items.map((it) => (it.id === id && eLibro(it) ? conDisposizione(it, d, inclinazione) : it)));
}

/** Indice del vicino su cui si può impilare (prima a sinistra, poi a destra), o null. */
export function vicinoImpilabile(items: ShelfItem[], indice: number): number | null {
  const it = items[indice];
  if (!eLibro(it)) return null;
  for (const j of [indice - 1, indice + 1]) {
    const v = items[j];
    if (impilabile(v) && puoImpilare(v, it.libro)) return j;
  }
  return null;
}

/** Il libro va in cima alla pila (o sullo sdraiato, creando la pila). Restituisce i posti aggiornati. */
export function impilaLocale(items: ShelfItem[], idLibro: string, idBersaglio: string, nuovaPilaId = `locale-${idBersaglio}`): ShelfItem[] {
  const libro = items.find((i) => i.id === idLibro);
  const bersaglio = items.find((i) => i.id === idBersaglio);
  if (!eLibro(libro) || !bersaglio || !impilabile(bersaglio)) return items;
  const pilaId = bersaglio.type === "pila" ? bersaglio.pilaId : nuovaPilaId;
  const sotto: LibroInScaffale[] = bersaglio.type === "pila" ? bersaglio.libri : [bersaglio.libro];
  const libri = [libro.libro, ...sotto].map((l, i) => ({ ...l, disposizione: "pila" as const, inclinazione: null, pila_id: pilaId, pila_ordine: i, shelf_id: sotto[0].shelf_id }));
  const pila: ShelfItem = { type: "pila", id: `pila:${pilaId}`, pilaId, libri };
  return verificaAppoggi(items.filter((i) => i.id !== idLibro).map((i) => (i.id === idBersaglio ? pila : i)));
}

/** Nuovo ordine della pila (dall'alto). */
export function riordinaLocale(items: ShelfItem[], idPila: string, ordine: string[]): ShelfItem[] {
  return items.map((it) =>
    it.id === idPila && it.type === "pila"
      ? { ...it, libri: ordine.map((id, i) => ({ ...it.libri.find((l) => l.id === id)!, pila_ordine: i })) }
      : it,
  );
}

/** La pila si scioglie: i libri tornano sdraiati uno accanto all'altro, dalla base. */
export function sciogliLocale(items: ShelfItem[], idPila: string): ShelfItem[] {
  return verificaAppoggi(
    items.flatMap((it) =>
      it.id === idPila && it.type === "pila"
        ? [...it.libri].reverse().map((l) => conDisposizione({ type: "book", id: l.id, libro: l, disposizione: "sdraiato", inclinazione: null }, "sdraiato", null))
        : [it],
    ),
  );
}

/** Libri dei posti, per ricostruire lo stato dopo un'operazione. */
export const libriDi = (items: ShelfItem[]) => items.flatMap((i) => (i.type === "pila" ? i.libri : [i.libro]));
