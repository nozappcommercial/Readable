import { describe, expect, it } from "vitest";
import { conNavigazione } from "./NavigazionePersistente";

describe("conNavigazione", () => {
  it("c'è nelle sezioni del lettore e nel Blog", () => {
    for (const p of ["/libreria", "/libro/1", "/statistiche", "/consigli", "/blog", "/blog/un-articolo", "/profilo/impostazioni"]) expect(conNavigazione(p)).toBe(true);
  });
  it("non c'è su landing, accesso, onboarding e redazione", () => {
    for (const p of ["/", "/login", "/onboarding", "/redazione", "/admin", "/blogger"]) expect(conNavigazione(p)).toBe(false);
  });
});
