import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SEP, buildStream, colourSet, parseGrid } from "@/lib/ascii-portrait";
import { portraitGrid, portraitWords } from "@/content/portrait";

describe("the hero's word-portrait", () => {
  it("fills the portrait with the profile's words in order, each followed by a separator", () => {
    const s = buildStream(portraitWords);
    expect(s.text).toBe(portraitWords.map(([w]) => w + SEP).join(""));
    expect(s.set).toHaveLength(s.text.length);
    expect(s.text.startsWith("AI-FIRST DESIGN ENGINEER BRIDGING THE GAP BETWEEN DESIGN AND DEVELOPMENT · ANASTASIOS KOUTSOFAVAS · ")).toBe(true);
    // The statement, names and roles in ink (0), skills in blue (2), clients in green (4), separators in the grey (1).
    const at = (w: string) => s.set[s.text.indexOf(w)];
    expect([at("BRIDGING"), at("ANASTASIOS"), at("TYPESCRIPT"), at("TRAINLINE"), s.set[s.text.indexOf(" · ") + 1]]).toEqual([0, 0, 2, 4, 1]);
  });

  it("reads the grid as 72 rows of 116 cells", () => {
    const g = parseGrid(portraitGrid);
    expect([g.rows, g.cols]).toEqual([72, 116]);
    expect(g.cells.every((c) => c.b >= 0 && c.b <= 1)).toBe(true);
    expect(g.cells.length).toBeGreaterThan(3000);
  });

  it("keeps colour in the mid-tones: a light skill letter is blue, a mid one mixed with ink, a dark one ink", () => {
    expect(colourSet(0.2, 2)).toBe(2);
    expect(colourSet(0.65, 2)).toBe(3);
    expect(colourSet(0.9, 2)).toBe(0);
    expect(colourSet(0.65, 4)).toBe(5);
    expect(colourSet(0.9, 1)).toBe(1);
  });

  it("takes every colour from the site's tokens, never a colour literal", () => {
    for (const f of ["src/lib/ascii-portrait.ts", "src/components/hero/AsciiPortrait.tsx", "src/components/hero/hero.module.css"]) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
    }
    const css = readFileSync("src/components/hero/hero.module.css", "utf8");
    for (const v of ["--ink: var(--color-ink)", "--blue: var(--color-blue)", "--green: var(--color-lime)", "--mint: var(--color-mint)", "--paper: var(--color-paper)"]) {
      expect(css).toContain(v);
    }
  });
});
