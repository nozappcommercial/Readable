import { describe, expect, it } from "vitest";
import { altezzaPila, costruisciElementi, larghezzaElemento, misureLibro, nomeLibro, puoImpilare, sfalsamento } from "./elementi";
import type { LibroInScaffale, ShelfItem } from "./types";

let n = 0;
function libro(p: Partial<LibroInScaffale> & { pagine?: number; altezza?: number; titolo?: string } = {}): LibroInScaffale {
  n++;
  return {
    id: p.id ?? `l${n}`,
    status: p.status ?? "to_read",
    shelf_id: "s1",
    position: p.position ?? n,
    disposizione: p.disposizione ?? "verticale",
    inclinazione: p.inclinazione ?? null,
    pila_id: p.pila_id ?? null,
    pila_ordine: p.pila_ordine ?? null,
    book: { id: `b${n}`, title: p.titolo ?? `Libro ${n}`, authors: ["Ada Rossi"], cover_url: null, cover_thumb_url: null, page_count: p.pagine ?? 200, height_cm: p.altezza ?? 21 },
  };
}

const elemento = (l: LibroInScaffale): ShelfItem => costruisciElementi([l])[0];

describe("larghezzaElemento", () => {
  // 21 cm → h = 176,4 px; 200 pagine → w = 8 + 12 = 20 → clamp a 24 px.
  const h = 21 * 8.4;
  const w = 24;

  it("in piedi: lo spessore del dorso", () => {
    expect(larghezzaElemento(elemento(libro()))).toBeCloseTo(w);
    expect(misureLibro({ page_count: 1000, height_cm: 21 }).w).toBe(64);
    expect(misureLibro({ page_count: 500, height_cm: 24 })).toEqual({ h: 24 * 8.4, w: 38 });
    expect(misureLibro({ page_count: 200, height_cm: 240 }).h).toBeCloseTo(21 * 8.4); // millimetri per errore: fuori misura
  });

  it("inclinato: w·cos θ + h·sin θ (default 12°, limiti 8–16°)", () => {
    const t = (12 * Math.PI) / 180;
    expect(larghezzaElemento(elemento(libro({ disposizione: "inclinato" })))).toBeCloseTo(w * Math.cos(t) + h * Math.sin(t));
    const t16 = (16 * Math.PI) / 180;
    expect(larghezzaElemento(elemento(libro({ disposizione: "inclinato", inclinazione: -16 })))).toBeCloseTo(w * Math.cos(t16) + h * Math.sin(t16));
  });

  it("sdraiato: largo quanto l'altezza del libro", () => {
    expect(larghezzaElemento(elemento(libro({ disposizione: "sdraiato" })))).toBeCloseTo(h);
  });

  it("in vetrina: copertina 2:3 alta h − 4", () => {
    expect(larghezzaElemento(elemento(libro({ disposizione: "vetrina" })))).toBeCloseTo(((h - 4) * 2) / 3);
  });

  it("pila: il libro più lungo più lo sfalsamento", () => {
    const pila = costruisciElementi([
      libro({ disposizione: "pila", pila_id: "p1", pila_ordine: 0, position: 1, altezza: 18 }),
      libro({ disposizione: "pila", pila_id: "p1", pila_ordine: 1, position: 1, altezza: 24 }),
    ])[0];
    const atteso = Math.max(0 + 0, sfalsamento("p1", 0) + 18 * 8.4, sfalsamento("p1", 1) + 24 * 8.4) - Math.min(0, sfalsamento("p1", 0), sfalsamento("p1", 1));
    expect(larghezzaElemento(pila)).toBeCloseTo(atteso);
    expect(Math.abs(sfalsamento("p1", 0))).toBeGreaterThanOrEqual(2);
    expect(Math.abs(sfalsamento("p1", 0))).toBeLessThanOrEqual(6);
    expect(sfalsamento("p1", 0)).toBe(sfalsamento("p1", 0));
  });
});

describe("costruisciElementi", () => {
  it("raggruppa le pile in un solo posto, ordinate dall'alto", () => {
    const righe = [
      libro({ id: "a", position: 1 }),
      libro({ id: "base", position: 2, disposizione: "pila", pila_id: "p", pila_ordine: 1 }),
      libro({ id: "cima", position: 2, disposizione: "pila", pila_id: "p", pila_ordine: 0 }),
      libro({ id: "c", position: 3, disposizione: "sdraiato" }),
    ];
    const el = costruisciElementi(righe);
    expect(el.map((e) => e.id)).toEqual(["a", "pila:p", "c"]);
    const pila = el[1];
    expect(pila.type === "pila" && pila.libri.map((l) => l.id)).toEqual(["cima", "base"]);
    expect(el[2].type === "book" && el[2].disposizione).toBe("sdraiato");
  });
});

describe("pile e nomi", () => {
  it("puoImpilare rispetta 6 libri e il ripiano", () => {
    const sotto = libro({ disposizione: "sdraiato" });
    expect(puoImpilare(elemento(sotto), libro())).toBe(true);
    expect(puoImpilare(elemento(libro()), libro())).toBe(false); // in piedi: non si impila
    const sei = costruisciElementi(Array.from({ length: 6 }, (_, i) => libro({ disposizione: "pila", pila_id: "q", pila_ordine: i, position: 1 })))[0];
    expect(puoImpilare(sei, libro())).toBe(false);
    const alti = costruisciElementi(Array.from({ length: 3 }, (_, i) => libro({ disposizione: "pila", pila_id: "r", pila_ordine: i, position: 1, pagine: 900 })))[0];
    expect(altezzaPila(alti.type === "pila" ? alti.libri : [])).toBe(186);
    expect(puoImpilare(alti, libro({ pagine: 900 }))).toBe(false);
  });

  it("il nome include la disposizione", () => {
    expect(nomeLibro(libro({ titolo: "Sale", disposizione: "inclinato" }))).toBe("Sale, Ada Rossi, inclinato");
    expect(nomeLibro(libro({ titolo: "Sale", disposizione: "vetrina" }))).toBe("Sale, Ada Rossi, in vetrina");
    expect(nomeLibro(libro({ titolo: "Sale" }), { indice: 1, totale: 4 })).toBe("Sale, Ada Rossi, in pila, 2 di 4 dall'alto");
  });
});
