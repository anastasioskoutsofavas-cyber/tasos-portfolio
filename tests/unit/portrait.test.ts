import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { CUT, FONT, SEP, STROKE, WEIGHT, buildStream, colourSet, parseGrid, weightStep } from "@/lib/ascii-portrait";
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

  it("draws in JetBrains Mono first, with the identity's weight ladder and its 0.03 cut", () => {
    expect(FONT).toBe('"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace');
    expect(CUT).toBe(0.03);
    const step = (s: number) => [WEIGHT[weightStep(s)].trim(), STROKE[weightStep(s)]];
    expect([0.2, 0.35, 0.36, 0.55, 0.56, 0.75, 0.76, 1].map(step)).toEqual([
      ["400", 0],
      ["400", 0],
      ["700", 0],
      ["700", 0],
      ["800", 0],
      ["800", 0],
      ["800", 0.035],
      ["800", 0.035],
    ]);
  });

  it("self-hosts JetBrains Mono in 400, 500, 700 and 800 with font-display swap, and the layout preloads only the 500", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
    const jb = faces.filter((f) => f.includes('font-family: "JetBrains Mono"'));
    expect(jb.map((f) => f.match(/font-weight:\s*(\d+)/)?.[1])).toEqual(["400", "500", "700", "800"]);
    for (const f of jb) {
      expect(f).toContain("font-display: swap");
      const url = f.match(/url\("([^"]+\.woff2)"\)/)![1];
      expect(existsSync("public" + url), url).toBe(true);
    }
    expect(existsSync("public/fonts/OFL-JetBrainsMono.txt")).toBe(true);
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout.match(/\/fonts\/[\w-]+\.woff2/g)).toEqual(["/fonts/jetbrains-mono-latin-500.woff2"]);
    expect(readFileSync("src/app/page.tsx", "utf8")).not.toMatch(/\.woff2/);
  });

  it("takes every colour from the site's tokens, never a colour literal", () => {
    for (const f of ["src/lib/ascii-portrait.ts", "src/components/hero/AsciiPortrait.tsx", "src/components/hero/hero.module.css"]) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
    }
    const css = readFileSync("src/components/hero/hero.module.css", "utf8");
    for (const v of ["--ink: var(--color-ink)", "--blue: var(--color-blue)", "--green: var(--color-lime)", "--action: var(--color-action)", "--paper: var(--color-paper)"]) {
      expect(css).toContain(v);
    }
  });
});
