import { act, fireEvent, render, screen } from "@testing-library/react";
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

function compila() {
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Marco" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "marco@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "segreta123" } });
  fireEvent.change(screen.getByLabelText("Ripeti la password"), { target: { value: "segreta123" } });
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
    expect(screen.getByLabelText("Email")).toHaveValue("marco@example.com");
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
