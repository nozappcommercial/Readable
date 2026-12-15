import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/statistiche" }));

import { AppNav, AppNavVista, sezionePrincipale, voceAttiva } from "./Navigazione";

describe("AppNav (pannello da 768 px)", () => {
  it("è la navigazione principale e la voce corrente ha aria-current", () => {
    render(<AppNav />);
    const nav = screen.getByRole("navigation", { name: "Navigazione principale", hidden: true });
    const correnti = within(nav).getAllByRole("link", { current: "page", hidden: true });
    expect(correnti).toHaveLength(1);
    expect(correnti[0]).toHaveAttribute("href", "/statistiche");
  });

  it("ha marchio, «Aggiungi un libro» e le quattro voci, senza profilo", () => {
    render(<AppNavVista path="/libreria" />);
    const voci = within(screen.getByRole("list", { hidden: true })).getAllByRole("link", { hidden: true }).map((l) => l.getAttribute("href"));
    expect(voci).toEqual(["/libreria", "/statistiche", "/consigli", "/blog"]);
    expect(screen.getByRole("link", { name: /Aggiungi un libro/, hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Profilo/, hidden: true })).toBeNull();
  });

  it("voce attiva dal primo segmento; il dettaglio libro è Libreria", () => {
    expect(voceAttiva("/libro/42", "/libreria")).toBe(true);
    expect(voceAttiva("/blog/un-articolo", "/blog")).toBe(true);
    expect(voceAttiva("/libreria", "/blog")).toBe(false);
  });

  it("l'avatar mobile in alto a destra c'è solo nelle sezioni principali", () => {
    expect(sezionePrincipale("/libreria")).toBe(true);
    expect(sezionePrincipale("/aggiungi")).toBe(true);
    expect(sezionePrincipale("/libro/123")).toBe(false);
    expect(sezionePrincipale("/profilo")).toBe(false);
  });
});
