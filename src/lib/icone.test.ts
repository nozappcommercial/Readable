import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { iconaVersionata } from "./icone";
import manifest from "@/app/manifest";

describe("icone dell'app", () => {
  it("l'indirizzo porta l'impronta del file, stabile finché il file non cambia", () => {
    const a = iconaVersionata("/icons/icon-192.png");
    expect(a).toMatch(/^\/icons\/icon-192\.png\?v=[0-9a-f]{8}$/);
    expect(iconaVersionata("/icons/icon-192.png")).toBe(a);
    expect(iconaVersionata("/icons/icon-512.png")).not.toBe(a.replace("192", "512"));
  });

  it("il manifest ha un id fisso e icone versionate", () => {
    const m = manifest();
    expect(m.id).toBe("/libreria");
    expect(m.icons?.every((i) => /\?v=[0-9a-f]{8}$/.test(i.src))).toBe(true);
  });
});
