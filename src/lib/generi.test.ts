import { describe, expect, it } from "vitest";
import { generiLeggibili } from "./generi";

describe("generiLeggibili", () => {
  it("toglie doppioni e voci generiche", () => {
    expect(generiLeggibili(["Fiction / Fantasy / Romance", "Fiction / Romance / Fantasy", "Fiction / Fantasy / Paranormal", "Fiction / Fantasy / Epic"])).toEqual(["Fantasy", "Romance", "Paranormal", "Epic"]);
    expect(generiLeggibili(["Fiction / Science Fiction / General"])).toEqual(["Science Fiction"]);
  });
  it("tiene il generico se non c'è altro, e rispetta il massimo", () => {
    expect(generiLeggibili(["Fiction"])).toEqual(["Fiction"]);
    expect(generiLeggibili(["A / B / C / D / E"], 2)).toEqual(["A", "B"]);
  });
});
