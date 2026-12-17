import { describe, expect, it } from "vitest";
import { contrast, textPairs } from "@/tokens/contrast";

describe("contrast", () => {
  it("matches the WCAG formula at its ends", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 1);
    expect(contrast("#2529d8", "#2529d8")).toBeCloseTo(1, 5);
  });

  it("checks the drawings' muted words on paper, white and the grey and blue fills", () => {
    expect(textPairs.map((p) => p.name)).toEqual(expect.arrayContaining(["Muted on paper", "Muted on white", "Muted on a person's grey", "Muted on the focus blue"]));
  });

  it("passes WCAG AA (4.5:1) for every text pair the site uses", () => {
    for (const p of textPairs) expect(contrast(p.fg, p.bg), p.name).toBeGreaterThanOrEqual(4.5);
  });
});
