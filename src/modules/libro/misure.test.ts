import { describe, expect, it } from "vitest";
import { altezzaCm } from "./misure";

describe("altezzaCm", () => {
  it("legge cm, mm e pollici", () => {
    expect(altezzaCm("24.00 cm")).toBe(24);
    expect(altezzaCm("240 mm")).toBe(24);
    expect(altezzaCm("8.5 in")).toBe(21.6);
    expect(altezzaCm("19,5")).toBe(19.5);
  });
  it("scarta valori mancanti o non plausibili", () => {
    expect(altezzaCm(undefined)).toBeNull();
    expect(altezzaCm("2.40 cm")).toBeNull();
    expect(altezzaCm("alto")).toBeNull();
  });
});
