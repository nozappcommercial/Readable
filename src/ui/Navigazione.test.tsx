import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/statistiche" }));

import { AppNav, AppNavVista, sezionePrincipale } from "./Navigazione";

describe("AppNav", () => {
  it("è la navigazione principale e la voce corrente ha aria-current", () => {
    render(<AppNav />);
    const nav = screen.getByRole("navigation", { name: "Navigazione principale" });
    const correnti = within(nav).getAllByRole("link", { current: "page" });
    expect(correnti.length).toBeGreaterThan(0);
    correnti.forEach((l) => expect(l).toHaveAttribute("href", "/statistiche"));
    expect(within(nav).getByRole("link", { name: /La tua libreria|Libreria/ })).not.toHaveAttribute("aria-current");
  });

  it("ordine nel DOM: libreria, statistiche, +, consigli, blog, con un «+» per presentazione e senza profilo", () => {
    render(<AppNavVista path="/libreria" />);
    const lista = screen.getByRole("list");
    const voci = within(lista).getAllByRole("link").map((l) => l.getAttribute("aria-label") ?? l.getAttribute("href"));
    expect(voci).toEqual(["/libreria", "/statistiche", "Aggiungi un libro", "/consigli", "/blog"]);
    expect(screen.getAllByRole("link", { name: "Aggiungi un libro" })).toHaveLength(2);
    expect(screen.queryByRole("link", { name: /Profilo/ })).toBeNull();
  });

  it("l'avatar mobile in alto a destra c'è solo nelle sezioni principali", () => {
    expect(sezionePrincipale("/libreria")).toBe(true);
    expect(sezionePrincipale("/aggiungi")).toBe(true);
    expect(sezionePrincipale("/libro/123")).toBe(false);
    expect(sezionePrincipale("/profilo")).toBe(false);
  });
});
