import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/libro/42" }));

import { BarraNav, BarraNavVista } from "./BarraNav";

afterEach(() => vi.useRealTimers());

describe("BarraNav", () => {
  it("voci nell'ordine Libreria, Statistiche, +, Consigli, Blog, ciascuna con il suo nome accessibile", () => {
    render(<BarraNavVista path="/consigli" />);
    const nav = screen.getByRole("navigation", { name: "Navigazione principale", hidden: true });
    const link = within(nav).getAllByRole("link", { hidden: true });
    expect(link.map((l) => l.textContent || l.getAttribute("aria-label"))).toEqual(["Libreria", "Statistiche", "Aggiungi un libro", "Consigli", "Blog"]);
    // Solo il + ha un aria-label: gli altri prendono il nome dal testo, sempre nel DOM.
    expect(link.filter((l) => l.hasAttribute("aria-label"))).toHaveLength(1);
  });

  it("la voce attiva ha aria-current=page; il dettaglio libro è Libreria", () => {
    render(<BarraNav />);
    const correnti = screen.getAllByRole("link", { current: "page", hidden: true });
    expect(correnti).toHaveLength(1);
    expect(correnti[0]).toHaveTextContent("Libreria");
  });

  it("è nascosta nel flusso di aggiunta", () => {
    const { container } = render(<BarraNavVista path="/aggiungi/9788804668237/posiziona" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("pressione lunga su una voce inattiva: etichetta collegata, senza aprire la pagina", () => {
    vi.useFakeTimers();
    render(<BarraNavVista path="/libreria" />);
    const blog = screen.getByRole("link", { name: "Blog", hidden: true });
    fireEvent.pointerDown(blog);
    act(() => vi.advanceTimersByTime(500));
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip).toHaveTextContent("Blog");
    expect(blog).toHaveAttribute("aria-describedby", tip.id);
    fireEvent.pointerUp(blog);
    const clic = new MouseEvent("click", { bubbles: true, cancelable: true });
    blog.dispatchEvent(clic);
    expect(clic.defaultPrevented).toBe(true);
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
  });

  it("l'etichetta sparisce da sola dopo 1,5 s", () => {
    vi.useFakeTimers();
    render(<BarraNavVista path="/libreria" />);
    const blog = screen.getByRole("link", { name: "Blog", hidden: true });
    fireEvent.pointerDown(blog);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole("tooltip", { hidden: true })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
  });
});
