import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut: vi.fn() } }) }));

import { ProfiloAngolo } from "./ProfiloAngolo";

const profilo = { nome: "Marco Prencipe", ruolo: "Lettore", email: "marco@example.com" };

async function apri() {
  render(<ProfiloAngolo profilo={profilo} />);
  const pulsante = screen.getByRole("button", { name: "Profilo e impostazioni, Marco Prencipe" });
  await act(async () => fireEvent.click(pulsante));
  return pulsante;
}

describe("ProfiloAngolo", () => {
  it("è un pulsante con menu, chiuso all'inizio", () => {
    render(<ProfiloAngolo profilo={profilo} />);
    const pulsante = screen.getByRole("button", { name: "Profilo e impostazioni, Marco Prencipe" });
    expect(pulsante).toHaveAttribute("aria-haspopup", "menu");
    expect(pulsante).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("apre il menu con il focus sulla prima voce e le voci nell'ordine giusto", async () => {
    const pulsante = await apri();
    expect(pulsante).toHaveAttribute("aria-expanded", "true");
    const voci = screen.getAllByRole("menuitem");
    expect(voci.map((v) => v.textContent)).toEqual(["Profilo", "Impostazioni", "Esci"]);
    expect(voci[0]).toHaveFocus();
    expect(screen.getByText("marco@example.com")).toBeInTheDocument();
  });

  it("frecce per muoversi, Esc chiude e torna al pulsante", async () => {
    const pulsante = await apri();
    const menu = screen.getByRole("menu");
    const voci = screen.getAllByRole("menuitem");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(voci[1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(voci[2]).toHaveFocus();
    await act(async () => fireEvent.keyDown(menu, { key: "Escape" }));
    expect(pulsante).toHaveFocus();
    expect(pulsante).toHaveAttribute("aria-expanded", "false");
  });
});
