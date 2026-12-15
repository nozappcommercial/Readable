import { describe, expect, it } from "vitest";
import { costruisciElementi } from "./elementi";
import { applicaDisposizione, impilaLocale, sciogliLocale, vicinoImpilabile } from "./operazioni";
import type { LibroInScaffale } from "./types";

let n = 0;
const libro = (id: string, disposizione: LibroInScaffale["disposizione"] = "verticale"): LibroInScaffale => ({
  id,
  status: "to_read",
  shelf_id: "s",
  position: ++n,
  disposizione,
  inclinazione: null,
  pila_id: null,
  pila_ordine: null,
  book: { id: `b-${id}`, title: id, authors: ["X"], cover_url: null, cover_thumb_url: null, page_count: 200, height_cm: 21 },
});

describe("operazioni locali", () => {
  it("un inclinato perde l'appoggio quando il vicino si sdraia", () => {
    let items = costruisciElementi([libro("a"), libro("b")]);
    items = applicaDisposizione(items, "a", "inclinato", 12);
    expect(items[0].type === "book" && items[0].disposizione).toBe("inclinato");
    items = applicaDisposizione(items, "b", "sdraiato", null);
    expect(items[0].type === "book" && items[0].disposizione).toBe("verticale");
  });

  it("impila e sciogli", () => {
    let items = costruisciElementi([libro("a"), libro("base", "sdraiato"), libro("c")]);
    expect(vicinoImpilabile(items, 0)).toBe(1);
    items = impilaLocale(items, "c", "base");
    expect(items.map((i) => i.id)).toEqual(["a", "pila:locale-base"]);
    const pila = items[1];
    expect(pila.type === "pila" && pila.libri.map((l) => l.id)).toEqual(["c", "base"]);
    items = sciogliLocale(items, "pila:locale-base");
    expect(items.map((i) => [i.id, i.type === "book" && i.disposizione])).toEqual([
      ["a", "verticale"],
      ["base", "sdraiato"],
      ["c", "sdraiato"],
    ]);
  });
});
