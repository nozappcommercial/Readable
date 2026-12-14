import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TimedNotice } from "./TimedNotice";

describe("TimedNotice", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("compare con titolo e testo, come status", () => {
    render(<TimedNotice title="Account creato">Ti abbiamo scritto</TimedNotice>);
    const popup = screen.getByRole("status");
    expect(popup).toHaveTextContent("Account creato");
    expect(popup).toHaveAttribute("aria-live", "polite");
  });

  it("scade dopo 6 s e chiama onExpire dopo l'uscita", () => {
    const onExpire = vi.fn();
    render(<TimedNotice title="Account creato" onExpire={onExpire} />);
    act(() => vi.advanceTimersByTime(5900));
    expect(onExpire).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(100 + 240));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("si ferma con il mouse sopra e riparte con il tempo che mancava", () => {
    const onExpire = vi.fn();
    render(<TimedNotice title="Account creato" onExpire={onExpire} />);
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.mouseEnter(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(20000));
    expect(onExpire).not.toHaveBeenCalled();
    fireEvent.mouseLeave(screen.getByRole("status"));
    act(() => vi.advanceTimersByTime(1900));
    expect(onExpire).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(100 + 240));
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("Esc chiude e chiama onClose", () => {
    const onClose = vi.fn();
    render(<TimedNotice title="Account creato" onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    act(() => vi.advanceTimersByTime(240));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
