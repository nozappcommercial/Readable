import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));

import { InterruttoreLuna } from "./InterruttoreLuna";
import { PulsanteLuna } from "./PulsanteLuna";

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});

describe("InterruttoreLuna", () => {
  it("è uno switch «Luna scura» che imposta la luna esplicitamente, su <html> e nel cookie", async () => {
    render(<InterruttoreLuna />);
    const s = screen.getByRole("switch", { name: "Luna scura" });
    expect(s).toHaveAttribute("aria-checked", "false");
    await act(async () => fireEvent.click(s));
    expect(s).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement.dataset.luna).toBe("scura");
    expect(decodeURIComponent(document.cookie)).toContain('"luna":"scura"');
    await act(async () => fireEvent.click(s));
    expect(document.documentElement.dataset.luna).toBe("chiara");
  });

  it("il pulsante mobile dice dove porta", async () => {
    render(<PulsanteLuna />);
    const p = screen.getByRole("button", { name: "Passa a Luna scura" });
    await act(async () => fireEvent.click(p));
    expect(screen.getByRole("button", { name: "Passa a Luna chiara" })).toBeInTheDocument();
  });
});
