import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DodiciLune, libriPerMese, perMese } from "./DodiciLune";
import { LunaFase, pathFase } from "./LunaFase";
import { AvanzamentoLuna } from "./AvanzamentoLuna";

describe("LunaFase", () => {
  it("niente parte illuminata a luna nuova, disco pieno a luna piena", () => {
    expect(pathFase(0)).toBeNull();
    expect(pathFase(0.004)).toBeNull();
    expect(pathFase(0.996)).toBe("pieno");
  });

  it("terminatore ellittico: sweep 0 per la falce, 1 per la gibbosa, rx = r·|1−2f|", () => {
    expect(pathFase(0.25)).toMatch(/A23\.00 46 0 0 0 50 4Z$/);
    expect(pathFase(0.75)).toMatch(/A23\.00 46 0 0 1 50 4Z$/);
    expect(pathFase(0.5)).toMatch(/A0\.00 46 0 0 1 50 4Z$/);
  });

  it("è decorativa", () => {
    const { container } = render(<LunaFase frazione={0.4} />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("AvanzamentoLuna", () => {
  it("è una progressbar con il valore in percentuale", () => {
    render(<AvanzamentoLuna pagina={142} pagine={312} />);
    const barra = screen.getByRole("progressbar", { name: "Avanzamento" });
    expect(barra).toHaveAttribute("aria-valuenow", "46");
    expect(barra).toHaveAttribute("aria-valuemin", "0");
    expect(barra).toHaveAttribute("aria-valuemax", "100");
  });
});

describe("DodiciLune", () => {
  it("una luna è piena con obiettivo/12 libri, arrotondato per eccesso", () => {
    expect(perMese(24)).toBe(2);
    expect(perMese(20)).toBe(2);
    expect(perMese(6)).toBe(1);
  });

  it("conta i libri letti per mese", () => {
    const righe = [
      { status: "read", finished_at: "2026-01-10" },
      { status: "read", finished_at: "2026-01-20" },
      { status: "read", finished_at: "2025-01-20" },
      { status: "reading", finished_at: null },
      { status: "read", finished_at: "2026-12-01T10:00:00Z" },
    ];
    expect(libriPerMese(righe, 2026)).toEqual([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  });

  it("mostra «19 di 24», un'immagine con la regola e la tabella per mese", () => {
    const mesi = [2, 2, 3, 1, 2, 2, 1, 2, 2, 1, 1, 0];
    render(<DodiciLune mesi={mesi} obiettivo={24} anno={2026} />);
    expect(screen.getByText("19").parentElement).toHaveTextContent("19 di 24");
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("piena quando nel mese leggi 2 libri");
    const tabella = screen.getByRole("table");
    expect(within(tabella).getAllByRole("row")).toHaveLength(13);
  });
});
