import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FoglioDisposizione } from "./FogliDisposizione";
import type { LibroInScaffale } from "../types";

const libro: LibroInScaffale = {
  id: "u1",
  status: "to_read",
  shelf_id: "s",
  position: 1,
  disposizione: "verticale",
  inclinazione: null,
  pila_id: null,
  pila_ordine: null,
  book: { id: "b1", title: "Sale e ruggine", authors: ["Paolo Brera"], cover_url: null, cover_thumb_url: null, page_count: 300, height_cm: 21 },
};

function apri(over: Partial<Parameters<typeof FoglioDisposizione>[0]> = {}) {
  const props = {
    libro,
    scaffale: "Soggiorno",
    iniziale: { disposizione: "verticale" as const, inclinazione: null },
    appoggio: { sinistra: false, destra: true },
    impilabile: false,
    onAnteprima: vi.fn(),
    onFatto: vi.fn().mockResolvedValue(true),
    onAnnulla: vi.fn(),
    ...over,
  };
  render(<FoglioDisposizione {...props} />);
  return props;
}

describe("Foglio «Come lo metti?»", () => {
  it("mostra titolo, scaffale e le cinque disposizioni", () => {
    apri();
    expect(screen.getByRole("dialog", { name: "Come lo metti?" })).toBeInTheDocument();
    expect(screen.getByText("Sale e ruggine · Soggiorno")).toBeInTheDocument();
    for (const n of ["In piedi", "Inclinato", "Sdraiato", "In pila", "In vetrina"]) expect(screen.getByRole("radio", { name: new RegExp(n) })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /In piedi/ })).toHaveAttribute("aria-checked", "true");
  });

  it("«In pila» è disattivato senza un libro sdraiato accanto", () => {
    apri();
    const pila = screen.getByRole("radio", { name: /In pila/ });
    expect(pila).toBeDisabled();
    expect(pila).toHaveTextContent("Mettilo accanto a un libro sdraiato");
  });

  it("anteprima durante la scelta e salvataggio con «Fatto»", async () => {
    const p = apri();
    fireEvent.click(screen.getByRole("radio", { name: /Sdraiato/ }));
    expect(p.onAnteprima).toHaveBeenLastCalledWith({ disposizione: "sdraiato", inclinazione: null });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Fatto" }));
    });
    expect(p.onFatto).toHaveBeenCalledWith({ disposizione: "sdraiato", inclinazione: null });
  });

  it("«Inclinato» mostra il lato e sceglie quello con l'appoggio", async () => {
    const p = apri();
    fireEvent.click(screen.getByRole("radio", { name: /Inclinato/ }));
    expect(screen.getByRole("radiogroup", { name: "Lato dell'inclinazione" })).toBeInTheDocument();
    expect(p.onAnteprima).toHaveBeenLastCalledWith({ disposizione: "inclinato", inclinazione: 12 });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Fatto" }));
    });
    expect(p.onFatto).toHaveBeenCalledWith({ disposizione: "inclinato", inclinazione: 12 });
  });
});
