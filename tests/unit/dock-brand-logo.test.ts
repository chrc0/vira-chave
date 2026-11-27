import { describe, expect, it } from "vitest";
import { DOCK_LOGO_PATHS } from "@/components/motion/DockBrandLogo";

describe("DockBrandLogo SVG paths structure", () => {
  it("preserves the original colors and separates key, cap, VIRA and CHAVE letter paths", () => {
    expect(DOCK_LOGO_PATHS.key.length).toBeGreaterThanOrEqual(2);
    expect(DOCK_LOGO_PATHS.key[0].fill).toBe("#0C5F6E");
    expect(DOCK_LOGO_PATHS.cap.fill).toBe("#D70");
    expect(DOCK_LOGO_PATHS.topLetters.map((l) => l.letter)).toEqual([
      "V",
      "I",
      "R",
      "A",
    ]);
    expect(DOCK_LOGO_PATHS.bottomLetters.map((l) => l.letter)).toEqual([
      "C",
      "H",
      "A",
      "V",
      "E",
    ]);
  });
});
