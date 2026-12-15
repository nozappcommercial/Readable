import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));

describe("seguiSistema", () => {
  it("con luna = sistema segue il sistema operativo senza ricaricare; con una scelta esplicita no", async () => {
    let scuro = false;
    const ascoltatori: (() => void)[] = [];
    window.matchMedia = ((q: string) => ({
      get matches() {
        return q.includes("dark") ? scuro : false;
      },
      media: q,
      addEventListener: (_: string, f: () => void) => ascoltatori.push(f),
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    document.cookie = `readable-tema=${encodeURIComponent(JSON.stringify({ tema: "argento", luna: "sistema" }))}; Path=/`;

    const { seguiSistema, impostaPreferenze } = await import("./useTema");
    const smetti = seguiSistema();
    scuro = true;
    ascoltatori.forEach((f) => f());
    expect(document.documentElement.dataset.luna).toBe("scura");
    expect(document.documentElement.dataset.tema).toBe("argento");

    impostaPreferenze({ luna: "chiara" }, { salva: false });
    scuro = false;
    ascoltatori.forEach((f) => f());
    scuro = true;
    ascoltatori.forEach((f) => f());
    expect(document.documentElement.dataset.luna).toBe("chiara");
    smetti();
  });
});
