import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
const push = vi.fn();
let parametri = new URLSearchParams("scheda=registrati");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
  useSearchParams: () => parametri,
  usePathname: () => "/login",
}));

const registrati = vi.fn();
vi.mock("@/modules/auth/actions", () => ({
  accedi: vi.fn(),
  registrati: (...a: unknown[]) => registrati(...a),
  inviaDiNuovo: vi.fn().mockResolvedValue({ ok: true }),
  reimpostaPassword: vi.fn(),
  accediConGoogle: vi.fn(),
}));

import { LoginForm } from "./LoginForm";
import { ToastProvider } from "@/ui/Toast";

const pannello = (nome: string) => within(screen.getByRole("tabpanel", { name: nome }));

function compila() {
  const p = pannello("Registrati");
  fireEvent.change(p.getByLabelText("Nome"), { target: { value: "Marco" } });
  fireEvent.change(p.getByLabelText("Email"), { target: { value: "marco@example.com" } });
  fireEvent.change(p.getByLabelText("Password"), { target: { value: "segreta123" } });
  fireEvent.change(p.getByLabelText("Ripeti la password"), { target: { value: "segreta123" } });
}

describe("Registrazione · popup «Account creato»", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    parametri = new URLSearchParams("scheda=registrati");
    replace.mockClear();
    push.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("dopo signUp riuscito compare il popup, poi la scheda Accedi con email e nota", async () => {
    registrati.mockResolvedValue({ conferma: true });
    render(<ToastProvider><LoginForm /></ToastProvider>);
    compila();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Crea il tuo account" }));
    });
    expect(screen.getByText("Account creato")).toBeInTheDocument();
    expect(screen.getByText("marco@example.com")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(6000 + 240));
    expect(screen.queryByText("Account creato")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Accedi" })).toHaveAttribute("aria-selected", "true");
    act(() => vi.advanceTimersByTime(300));
    expect(pannello("Accedi").getByLabelText("Email")).toHaveValue("marco@example.com");
    expect(screen.getByText(/Conferma l.email che ti abbiamo mandato, poi accedi/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Invia di nuovo/ })).toBeDisabled();
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("scheda=accedi"), { scroll: false });
  });

  it("con la sessione già attiva va a /onboarding allo scadere", async () => {
    registrati.mockResolvedValue({ sessione: true });
    render(<ToastProvider><LoginForm /></ToastProvider>);
    compila();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Crea il tuo account" }));
    });
    act(() => vi.advanceTimersByTime(6000 + 240));
    expect(push).toHaveBeenCalledWith("/onboarding");
  });
});

describe("Schede Accedi ↔ Registrati", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    parametri = new URLSearchParams("scheda=accedi");
    replace.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("clic su Registrati: aria-selected, form Registrati visibile e Accedi inert, URL aggiornato", () => {
    render(<ToastProvider><LoginForm /></ToastProvider>);
    expect(screen.getByRole("tab", { name: "Accedi" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Registrati" }));
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByRole("tab", { name: "Registrati" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Accedi" })).toHaveAttribute("aria-selected", "false");
    const reg = document.getElementById("pannello-registrati")!;
    const acc = document.getElementById("pannello-accedi")!;
    expect(reg).not.toHaveAttribute("inert");
    expect(reg).toBeVisible();
    expect(acc).toHaveAttribute("inert");
    expect(acc).toHaveAttribute("aria-hidden", "true");
    expect(acc.style.visibility).toBe("hidden");
    expect(replace).toHaveBeenCalledWith("/login?scheda=registrati", { scroll: false });
  });

  it("le frecce ←/→ cambiano scheda e spostano il focus sulla scheda", () => {
    render(<ToastProvider><LoginForm /></ToastProvider>);
    const accedi = screen.getByRole("tab", { name: "Accedi" });
    accedi.focus();
    fireEvent.keyDown(accedi, { key: "ArrowRight" });
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByRole("tab", { name: "Registrati" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Registrati" }), { key: "ArrowLeft" });
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByRole("tab", { name: "Accedi" })).toHaveAttribute("aria-selected", "true");
  });
});
