import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./Scena", () => ({ default: () => null }));
vi.mock("./texture", () => ({ fontPronti: async () => ({}) }));
const ottieniDominante = vi.fn(async () => null);
vi.mock("./coloreDominante", () => ({ ottieniDominante: (...a: unknown[]) => ottieniDominante(...(a as [])), urlProxy: (u: string) => `/api/copertina?url=${u}` }));

import { connessioneLimitata, precaricaLibro, quandoLibero } from "./precarica";

afterEach(() => {
  Object.defineProperty(navigator, "connection", { value: undefined, configurable: true });
  vi.useRealTimers();
});

describe("precarica", () => {
  it("prende copertina e colore di un libro una volta sola", () => {
    precaricaLibro({ id: "a", cover_url: "https://x/a.jpg" });
    precaricaLibro({ id: "a", cover_url: "https://x/a.jpg" });
    expect(ottieniDominante).toHaveBeenCalledTimes(1);
    expect(ottieniDominante).toHaveBeenCalledWith("a", "https://x/a.jpg");
  });

  it("con risparmio dati o 2G non precarica in background", () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    expect(connessioneLimitata()).toBe(true);
    const f = vi.fn();
    quandoLibero(f);
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "slow-2g" }, configurable: true });
    expect(connessioneLimitata()).toBe(true);
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "4g" }, configurable: true });
    expect(connessioneLimitata()).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("senza requestIdleCallback (Safari) aspetta 1,5 s", () => {
    vi.useFakeTimers();
    const f = vi.fn();
    const ric = window.requestIdleCallback;
    // @ts-expect-error simuliamo Safari
    window.requestIdleCallback = undefined;
    quandoLibero(f);
    vi.advanceTimersByTime(1500);
    expect(f).toHaveBeenCalledTimes(1);
    window.requestIdleCallback = ric;
  });
});
