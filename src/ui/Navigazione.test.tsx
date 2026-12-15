import { describe, expect, it } from "vitest";
import { conNavigazione, editorRedazione, schermoIntero, sezionePrincipale, voceAttiva } from "@/lib/navigazione";
import { VOCI } from "./Navigazione";

describe("navigazione: regole comuni", () => {
  it("voci nell'ordine Libreria, Statistiche, Consigli, Blog", () => {
    expect(VOCI.map((v) => v.href)).toEqual(["/libreria", "/statistiche", "/consigli", "/blog"]);
  });

  it("voce attiva dal primo segmento; il dettaglio libro è Libreria", () => {
    expect(voceAttiva("/libro/42", "/libreria")).toBe(true);
    expect(voceAttiva("/blog/un-articolo", "/blog")).toBe(true);
    expect(voceAttiva("/libreria", "/blog")).toBe(false);
  });

  it("schermate a tutto schermo e pagine con la navigazione", () => {
    expect(schermoIntero("/aggiungi/9788804668237/posiziona")).toBe(true);
    expect(conNavigazione("/statistiche")).toBe(true);
    expect(conNavigazione("/login")).toBe(false);
    expect(editorRedazione("/redazione/nuovo")).toBe(true);
    expect(editorRedazione("/redazione/abc")).toBe(true);
    expect(editorRedazione("/redazione")).toBe(false);
  });

  it("l'avatar mobile in alto a destra c'è solo nelle sezioni principali", () => {
    expect(sezionePrincipale("/libreria")).toBe(true);
    expect(sezionePrincipale("/libro/123")).toBe(false);
  });
});
