import { describe, expect, it } from "vitest";
import { altezzaCm, altezzaDaDimensioni } from "./misure";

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

describe("altezzaDaDimensioni", () => {
  it("prende il lato più lungo tra i primi due", () => {
    expect(altezzaDaDimensioni("20 x 13 x 2 centimeters")).toBe(20);
    expect(altezzaDaDimensioni("13 x 20.5 x 2 cm")).toBe(20.5);
    expect(altezzaDaDimensioni("8.5 x 5.5 x 1 inches")).toBe(21.6);
    expect(altezzaDaDimensioni("210 x 140 x 20 millimeters")).toBe(21);
  });
  it("scarta testi senza unità o misure assurde", () => {
    expect(altezzaDaDimensioni("20 x 13")).toBeNull();
    expect(altezzaDaDimensioni("2 x 1 x 1 centimeters")).toBeNull();
    expect(altezzaDaDimensioni(undefined)).toBeNull();
  });
});
