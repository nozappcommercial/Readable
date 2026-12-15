import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

const goccia = { preparaGoccia: vi.fn(), apriGoccia: vi.fn(), chiudiGoccia: vi.fn() };
const carica = vi.fn(async () => goccia);
vi.mock("./caricaGoccia", () => ({ caricaGoccia: () => carica() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut: vi.fn() } }) }));

import { ProfiloAngolo } from "../ProfiloAngolo";

let ridotto = false;
beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: q.includes("reduce") ? ridotto : false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

describe("menu a goccia con anime.js", () => {
  it("si scarica all'intenzione, prepara e apre la goccia, poi la chiude", async () => {
    render(<ProfiloAngolo profilo={{ nome: "Marco", ruolo: "Lettore", email: null }} />);
    const pulsante = screen.getByRole("button", { name: "Profilo e impostazioni, Marco" });
    fireEvent.pointerEnter(pulsante);
    expect(carica).toHaveBeenCalled();
    await act(async () => fireEvent.click(pulsante));
    const menu = screen.getByRole("menu");
    expect(goccia.preparaGoccia).toHaveBeenCalledWith(menu, false);
    expect(goccia.apriGoccia).toHaveBeenCalledWith(menu, false);
    await act(async () => fireEvent.keyDown(menu, { key: "Escape" }));
    expect(goccia.chiudiGoccia).toHaveBeenCalledWith(menu, false);
  });

  it("con movimento ridotto passa il flag (dissolvenza)", async () => {
    ridotto = true;
    goccia.apriGoccia.mockClear();
    render(<ProfiloAngolo profilo={{ nome: "Ada", ruolo: "Lettore", email: null }} />);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Profilo e impostazioni, Ada" })));
    expect(goccia.apriGoccia).toHaveBeenCalledWith(screen.getByRole("menu"), true);
    ridotto = false;
  });
});
