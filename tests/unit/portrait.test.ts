import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { CUT, FONT, REVEAL, SEP, buildStream, colourSet, parseGrid } from "@/lib/ascii-portrait";
import { portraitGrid, portraitWords } from "@/content/portrait";
import { tokens } from "@/tokens/tokens";

describe("the hero's word-portrait", () => {
  it("fills the portrait with the profile's words in order, each followed by a separator", () => {
    const s = buildStream(portraitWords);
    expect(s.text).toBe(portraitWords.map(([w]) => w + SEP).join(""));
    expect(s.set).toHaveLength(s.text.length);
    expect(s.text.startsWith("AI-FIRST DESIGN ENGINEER BRIDGING THE GAP BETWEEN DESIGN AND DEVELOPMENT · ANASTASIOS KOUTSOFAVAS · ")).toBe(true);
    // The statement, names and roles in ink (0), skills in blue (2), clients in green (4), separators in the grey (1).
    const at = (w: string) => s.set[s.text.indexOf(w)];
    expect([at("BRIDGING"), at("ANASTASIOS"), at("TYPESCRIPT"), at("TRAINLINE"), s.set[s.text.indexOf(" · ") + 1]]).toEqual([0, 0, 2, 4, 1]);
    // Each letter knows its word's kind, for the colour it takes under the pointer; a separator has none.
    expect(s.cat).toHaveLength(s.text.length);
    const kind = (w: string) => s.cat[s.text.indexOf(w)];
    expect([kind("BRIDGING"), kind("ANASTASIOS"), kind("SAMOTHRAKI.COM"), kind("TYPESCRIPT"), kind("TRAINLINE"), s.cat[s.text.indexOf(" · ") + 1]]).toEqual([
      "statement",
      "name",
      "role",
      "skill",
      "client",
      null,
    ]);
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

  it("draws every letter in JetBrains Mono at one weight, the site's regular on the light page and its light in dark mode: never bold, never outlined", () => {
    expect(FONT).toBe('"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace');
    expect(CUT).toBe(0.03);
    // The weight is the canvas's style, as its colours are, so the dark page's rule gives the light.
    const css = readFileSync("src/components/hero/hero.module.css", "utf8");
    expect(css).toMatch(/\.canvas \{[^}]*--portrait-weight: var\(--weight-regular\);/);
    expect(css).toMatch(/:global\(:root\[data-theme="dark"\]\) \.canvas \{[^}]*--portrait-weight: var\(--weight-light\);/);
    const engine = readFileSync("src/lib/ascii-portrait.ts", "utf8");
    expect(engine).toContain('"--portrait-weight"');
    // Strength is the letter's shade alone: no heavier weights, no outline.
    expect(engine).not.toMatch(/strokeText|lineWidth|\b(600|700|800)\b/);
  });

  it("self-hosts JetBrains Mono in the weights it draws, 300, 400 and 700, with font-display swap, and the layout preloads only the 400", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
    const jb = faces.filter((f) => f.includes('font-family: "JetBrains Mono"'));
    expect(jb.map((f) => f.match(/font-weight:\s*(\d+)/)?.[1])).toEqual(Object.values(tokens.weight).map(String));
    // No file is served that no face uses: a weight no page draws costs a visitor nothing.
    const urls = jb.map((f) => f.match(/url\("([^"]+\.woff2)"\)/)![1]);
    expect(readdirSync("public/fonts").filter((f) => f.endsWith(".woff2")).map((f) => `/fonts/${f}`)).toEqual(urls);
    for (const f of jb) {
      expect(f).toContain("font-display: swap");
      const url = f.match(/url\("([^"]+\.woff2)"\)/)![1];
      expect(existsSync("public" + url), url).toBe(true);
    }
    expect(existsSync("public/fonts/OFL-JetBrainsMono.txt")).toBe(true);
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    // Every word on every page is set in the 400, so it is the one worth fetching before the page asks for it.
    expect(layout.match(/\/fonts\/[\w-]+\.woff2/g)).toEqual(["/fonts/jetbrains-mono-latin-400.woff2"]);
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
    // Under the pointer each kind of word takes one of the site's colours, each its own: never the action's cyan,
    // which is the word under the pointer's, and never the red.
    const reveal = Object.entries(REVEAL).map(([kind, v]) => [kind, css.match(new RegExp(`${v}: var\\(--ansi-(\\w+)\\);`))?.[1]]);
    expect(reveal.map(([kind]) => kind).sort()).toEqual(["client", "name", "role", "skill", "statement"]);
    const hues = reveal.map(([, hue]) => hue);
    expect(new Set(hues).size).toBe(5);
    for (const hue of hues) expect(["purple", "green", "yellow", "blue", "pink"]).toContain(hue);
  });
});
