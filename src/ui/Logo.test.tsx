import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "./Logo";

describe("Logo", () => {
  it("ha il nome accessibile «Readable» e il marchio nascosto", () => {
    const { container } = render(<Logo />);
    expect(screen.getByRole("img", { name: "Readable" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("scrive «Readable» senza spazio tra Read e able", () => {
    const { container } = render(<Logo />);
    expect(container.querySelector(".logo-scritta")?.textContent).toBe("Readable");
  });

  it("accetta un titolo e la variante solo marchio", () => {
    const { container } = render(<Logo variant="mark" size={32} title="Readable, home" />);
    expect(screen.getByRole("img", { name: "Readable, home" })).toBeInTheDocument();
    expect(container.querySelector(".logo-scritta")).toBeNull();
    expect(container.querySelector("svg")).toHaveStyle({ width: "32px", height: "32px" });
  });
});
