import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RatingStars, StelleLettura, testoVoto } from "./Interattivi";

function stelle() {
  return screen.getByRole("slider", { name: "Il tuo voto" });
}

describe("RatingStars con le mezze stelle", () => {
  it("è uno slider 0,5–5 con il valore leggibile", () => {
    render(<RatingStars valore={3.5} onCambia={() => {}} />);
    const s = stelle();
    expect(s).toHaveAttribute("aria-valuemin", "0.5");
    expect(s).toHaveAttribute("aria-valuemax", "5");
    expect(s).toHaveAttribute("aria-valuenow", "3.5");
    expect(s).toHaveAttribute("aria-valuetext", "3,5 stelle");
  });

  it("frecce di mezzo punto, Home/Fine, Canc toglie il voto", () => {
    const onCambia = vi.fn();
    const { rerender } = render(<RatingStars valore={3} onCambia={onCambia} />);
    fireEvent.keyDown(stelle(), { key: "ArrowRight" });
    expect(onCambia).toHaveBeenLastCalledWith(3.5);
    fireEvent.keyDown(stelle(), { key: "ArrowLeft" });
    expect(onCambia).toHaveBeenLastCalledWith(2.5);
    fireEvent.keyDown(stelle(), { key: "Home" });
    expect(onCambia).toHaveBeenLastCalledWith(0.5);
    fireEvent.keyDown(stelle(), { key: "End" });
    expect(onCambia).toHaveBeenLastCalledWith(5);
    fireEvent.keyDown(stelle(), { key: "Delete" });
    expect(onCambia).toHaveBeenLastCalledWith(null);
    rerender(<RatingStars valore={null} onCambia={onCambia} />);
    expect(stelle()).toHaveAttribute("aria-valuetext", "nessun voto");
  });

  it("tocco: pieno, poi mezzo, poi di nuovo pieno; un'altra stella riparte dal pieno", () => {
    const onCambia = vi.fn();
    const { container, rerender } = render(<RatingStars valore={null} onCambia={onCambia} />);
    const quarta = () => container.querySelectorAll('[role="slider"] button')[3] as HTMLElement;
    fireEvent.click(quarta());
    expect(onCambia).toHaveBeenLastCalledWith(4);
    rerender(<RatingStars valore={4} onCambia={onCambia} />);
    fireEvent.click(quarta());
    expect(onCambia).toHaveBeenLastCalledWith(3.5);
    rerender(<RatingStars valore={3.5} onCambia={onCambia} />);
    fireEvent.click(quarta());
    expect(onCambia).toHaveBeenLastCalledWith(4);
    rerender(<RatingStars valore={4} onCambia={onCambia} />);
    fireEvent.click(container.querySelectorAll('[role="slider"] button')[1] as HTMLElement);
    expect(onCambia).toHaveBeenLastCalledWith(2);
  });

  it("il pulsante «−» toglie il voto e c'è solo se c'è un voto", () => {
    const onCambia = vi.fn();
    const { rerender } = render(<RatingStars valore={3} onCambia={onCambia} />);
    fireEvent.click(screen.getByRole("button", { name: "Togli il voto" }));
    expect(onCambia).toHaveBeenLastCalledWith(null);
    rerender(<RatingStars valore={null} onCambia={onCambia} />);
    expect(screen.queryByRole("button", { name: "Togli il voto" })).toBeNull();
  });

  it("testi e sola lettura", () => {
    expect(testoVoto(0.5)).toBe("mezza stella");
    expect(testoVoto(1)).toBe("1 stella");
    expect(testoVoto(4.5)).toBe("4,5 stelle");
    render(<StelleLettura valore={2.5} />);
    expect(screen.getByRole("img", { name: "Voto 2,5 su 5" })).toBeInTheDocument();
  });
});
