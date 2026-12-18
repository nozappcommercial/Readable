import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const aggiungi = vi.fn();
const elimina = vi.fn();
vi.mock("../actions", () => ({
  aggiungiCommento: (...a: unknown[]) => aggiungi(...a),
  eliminaCommento: (...a: unknown[]) => elimina(...a),
}));

import { EliminaCommento } from "./EliminaCommento";
import { FormCommento } from "./FormCommento";

beforeEach(() => {
  aggiungi.mockReset();
  elimina.mockReset();
});

describe("FormCommento", () => {
  it("non invia un commento vuoto e lo spiega sotto il campo", () => {
    render(<FormCommento postId="p1" />);
    fireEvent.click(screen.getByRole("button", { name: "Pubblica" }));
    expect(aggiungi).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Scrivi un commento")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Scrivi qualcosa prima di pubblicare.")).toBeInTheDocument();
  });

  it("pubblica, svuota il campo e lo annuncia", async () => {
    aggiungi.mockResolvedValue({ ok: true });
    render(<FormCommento postId="p1" />);
    const campo = screen.getByLabelText("Scrivi un commento");
    fireEvent.change(campo, { target: { value: "Bellissimo articolo" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pubblica" }));
    });
    expect(aggiungi).toHaveBeenCalledWith("p1", "Bellissimo articolo");
    expect(campo).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent("Commento pubblicato.");
  });

  it("mostra l'errore del server e tiene il testo", async () => {
    aggiungi.mockResolvedValue({ ok: false, errore: "Hai scritto molti commenti di seguito. Riprova tra un minuto." });
    render(<FormCommento postId="p1" />);
    const campo = screen.getByLabelText("Scrivi un commento");
    fireEvent.change(campo, { target: { value: "Ancora uno" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pubblica" }));
    });
    expect(campo).toHaveValue("Ancora uno");
    expect(screen.getByText(/Riprova tra un minuto/)).toBeInTheDocument();
  });
});

describe("EliminaCommento", () => {
  it("chiede conferma prima di eliminare", async () => {
    elimina.mockResolvedValue({ ok: true });
    render(<EliminaCommento id="c1" />);
    fireEvent.click(screen.getByRole("button", { name: "Elimina" }));
    expect(elimina).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Annulla" }));
    expect(screen.getByRole("button", { name: "Elimina" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Elimina" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Sì, elimina" }));
    });
    expect(elimina).toHaveBeenCalledWith("c1");
  });
});
