import { describe, expect, it } from "vitest";
import { contrast, textPairs } from "@/tokens/contrast";

describe("contrast", () => {
  it("matches the WCAG formula at its ends", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 1);
    expect(contrast("#2529d8", "#2529d8")).toBeCloseTo(1, 5);
  });

  it("checks the grey on the window, on the pane and on the drawings' person and focus boxes, in both modes", () => {
    const names = textPairs.map((p) => `${p.mode}: ${p.name}`);
    for (const mode of ["light", "dark"]) {
      for (const name of ["Grey on the window", "Grey on the pane", "Grey on a person's box"]) expect(names).toContain(`${mode}: ${name}`);
    }
    expect(names).toContain("light: Grey on the focus box");
  });

  it("passes WCAG AA (4.5:1) for every text pair the site uses", () => {
    for (const p of textPairs) expect(contrast(p.fg, p.bg), p.name).toBeGreaterThanOrEqual(4.5);
  });
});
