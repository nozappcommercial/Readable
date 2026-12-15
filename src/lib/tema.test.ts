import { describe, expect, it } from "vitest";
import { cookieTema, leggiCookie, normalizza, risolviLuna } from "./tema";

describe("tema", () => {
  it("scrive e rilegge il cookie", () => {
    const c = cookieTema({ tema: "eclissi", luna: "scura" });
    expect(c).toMatch(/^readable-tema=/);
    expect(c).toContain("Max-Age=31536000");
    expect(c).toContain("SameSite=Lax");
    const valore = c.split(";")[0];
    expect(leggiCookie(`altro=1; ${valore}; ultimo=2`)).toEqual({ tema: "eclissi", luna: "scura" });
  });

  it("ignora cookie mancanti o non validi", () => {
    expect(leggiCookie("")).toBeNull();
    expect(leggiCookie("readable-tema=%7Bnon-json")).toBeNull();
    expect(leggiCookie(`readable-tema=${encodeURIComponent(JSON.stringify({ tema: "sole", luna: "scura" }))}`)).toBeNull();
  });

  it("normalizza ai predefiniti Raccolto · sistema", () => {
    expect(normalizza(null)).toEqual({ tema: "raccolto", luna: "sistema" });
    expect(normalizza({ tema: "argento", luna: "boh" })).toEqual({ tema: "argento", luna: "sistema" });
  });

  it("risolve sistema dal media query", () => {
    expect(risolviLuna("sistema", true)).toBe("scura");
    expect(risolviLuna("sistema", false)).toBe("chiara");
    expect(risolviLuna("chiara", true)).toBe("chiara");
  });
});
