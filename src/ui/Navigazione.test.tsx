import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/statistiche" }));

import { AppNav, AppNavVista } from "./Navigazione";

describe("AppNav", () => {
  it("è la navigazione principale e la voce corrente ha aria-current", () => {
    render(<AppNav nome="Marco Prencipe" />);
    const nav = screen.getByRole("navigation", { name: "Navigazione principale" });
    const correnti = within(nav).getAllByRole("link", { current: "page" });
    expect(correnti.length).toBeGreaterThan(0);
    correnti.forEach((l) => expect(l).toHaveAttribute("href", "/statistiche"));
    expect(within(nav).getByRole("link", { name: /La tua libreria|Libreria/ })).not.toHaveAttribute("aria-current");
  });

  it("ordine nel DOM: libreria, statistiche, +, consigli, blog, profilo (pillola) con un «+» per presentazione", () => {
    render(<AppNavVista path="/libreria" nome="Marco" />);
    const lista = screen.getByRole("list");
    const voci = within(lista).getAllByRole("link").map((l) => l.getAttribute("aria-label") ?? l.getAttribute("href"));
    expect(voci).toEqual(["/libreria", "/statistiche", "Aggiungi un libro", "/consigli", "/blog", "Profilo e impostazioni, Marco"]);
    // Pannello da 768 px: pulsante «Aggiungi un libro» con testo e scheda profilo in fondo.
    expect(screen.getAllByRole("link", { name: "Aggiungi un libro" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Profilo e impostazioni, Marco" })).toHaveLength(2);
  });

  it("la scheda profilo è corrente sulla pagina del profilo", () => {
    render(<AppNavVista path="/profilo" nome="Marco" />);
    screen.getAllByRole("link", { name: "Profilo e impostazioni, Marco" }).forEach((l) => expect(l).toHaveAttribute("aria-current", "page"));
  });
});
