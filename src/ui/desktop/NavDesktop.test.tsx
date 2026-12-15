import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/consigli", useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut: vi.fn() } }) }));
vi.mock("../animazioni/caricaGoccia", () => ({ caricaGoccia: async () => ({ preparaGoccia() {}, apriGoccia() {}, chiudiGoccia() {} }) }));

import { voceAttiva } from "@/lib/navigazione";
import { VOCI } from "../Navigazione";
import { NavDesktop } from "./NavDesktop";

afterEach(() => vi.useRealTimers());

function monta() {
  const [L, S, C, B] = VOCI;
  return render(
    <NavDesktop
      profilo={{ nome: "Marco", ruolo: "Admin", email: "m@example.com" }}
      home={{ href: "/libreria", etichetta: "Readable, vai alla tua libreria" }}
      prima={[L, S]}
      piu={{ href: "/aggiungi", etichetta: "Aggiungi un libro" }}
      dopo={[C, B]}
      attiva={voceAttiva}
    />,
  );
}

describe("NavDesktop", () => {
  it("logo, pillola e profilo nell'ordine; ogni voce ha il suo nome e la corrente ha aria-current", () => {
    monta();
    const link = screen.getAllByRole("link", { hidden: true }).map((l) => l.getAttribute("aria-label") ?? l.textContent);
    expect(link).toEqual(["Readable, vai alla tua libreria", "Libreria", "Statistiche", "Aggiungi un libro", "Consigli", "Blog"]);
    const nav = screen.getByRole("navigation", { name: "Navigazione principale", hidden: true });
    expect(within(nav).getByRole("link", { name: "Consigli", hidden: true })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Profilo e impostazioni, Marco", hidden: true })).toHaveAttribute("aria-haspopup", "menu");
  });

  it("etichetta al passaggio dopo 300 ms, collegata con aria-describedby; Esc la chiude", async () => {
    // Solo i timer: `Presenza` monta l'etichetta con queueMicrotask, che deve restare vero.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    monta();
    window.dispatchEvent(new Event("pointermove"));
    const blog = screen.getByRole("link", { name: "Blog", hidden: true });
    fireEvent.pointerEnter(blog);
    act(() => vi.advanceTimersByTime(299));
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    await act(async () => {});
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip).toHaveTextContent("Blog");
    expect(blog).toHaveAttribute("aria-describedby", tip.id);
    fireEvent.keyDown(blog, { key: "Escape" });
    expect(blog).not.toHaveAttribute("aria-describedby");
  });

  it("il menu del profilo si apre verso l'alto", async () => {
    monta();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Profilo e impostazioni, Marco", hidden: true })));
    expect(screen.getByRole("menu", { hidden: true })).toHaveAttribute("data-direzione", "su");
  });
});
