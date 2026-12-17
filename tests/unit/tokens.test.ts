import { describe, expect, it } from "vitest";
import { tokens, tokensToCss } from "@/tokens/tokens";

describe("tokens", () => {
  it("keeps the portfolio's brand colours", () => {
    expect(tokens.color.blue).toBe("#2529d8");
    expect(tokens.color.ink).toBe("#181428");
    expect(tokens.color.paper).toBe("#f4f3f1");
    expect(tokens.color.mint).toBe("#1cf1a5");
  });

  it("has the display scale from the Webflow site, smallest first", () => {
    expect(tokens.type.display.map((s) => [s.minWidth, s.size, s.line])).toEqual([
      [0, 28, 36],
      [768, 40, 48],
      [1280, 48, 56],
      [1440, 56, 64],
      [1920, 72, 80],
    ]);
  });

  it("has one font, JetBrains Mono, in three weights, and the diagram geometry", () => {
    expect(tokens.font.mono).toBe('"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace');
    expect(tokens.weight).toEqual({ regular: 400, bold: 700, heavy: 800 });
    expect(tokens.diagram).toEqual({ width: 960, lane: 96, pad: 24, box: 60, tags: 20, line: 1.5, hairline: 1, dash: "5 4", radius: 6, arrow: 8 });
  });

  it("has a muted ink for drawings' second lines, lines and lane names", () => {
    expect(tokens.color.muted).toBe("#4f4b5c");
  });

  it("keeps a drawn window's close, minimise and zoom colours apart from the brand colours", () => {
    expect(tokens.window).toEqual({ close: "#ff5f57", minimise: "#febc2e", zoom: "#28c840" });
    expect(Object.values(tokens.color)).not.toContain("#ff5f57");
  });

  it("reserves motion for later, with nothing in it yet", () => {
    expect(tokens.motion).toEqual({});
  });
});

describe("tokensToCss", () => {
  const css = tokensToCss(tokens);

  it("writes every colour as a custom property on :root", () => {
    expect(css).toMatch(/^:root\{/);
    expect(css).toContain("--color-blue:#2529d8;");
    expect(css).toContain("--color-paper:#f4f3f1;");
  });

  it("writes space, radius and weight tokens", () => {
    expect(css).toContain("--space-4:1rem;");
    expect(css).toContain("--radius-pill:24px;");
    expect(css).toContain("--weight-regular:400;");
    expect(css).toContain("--weight-heavy:800;");
    expect(css).not.toContain("--weight-medium");
  });

  it("puts the first display step on :root and the rest in min-width media queries, in order", () => {
    expect(css).toContain("--type-display-size:28px;--type-display-line:36px;");
    const queries = [...css.matchAll(/@media \(min-width:(\d+)px\)\{:root\{([^}]*)\}\}/g)];
    expect(queries.map((q) => Number(q[1]))).toEqual([768, 1280, 1440, 1920]);
    expect(queries[3][2]).toContain("--type-display-size:72px;--type-display-line:80px;");
  });

  it("puts the wider page gutters in the matching media queries", () => {
    const at1440 = css.match(/@media \(min-width:1440px\)\{:root\{([^}]*)\}\}/)?.[1] ?? "";
    expect(at1440).toContain("--gutter-start:120px;");
  });

  it("writes the mono font and the diagram values, lengths in px", () => {
    expect(css).toContain(`--font-mono:${tokens.font.mono};`);
    for (const decl of ["--diagram-width:960px;", "--diagram-lane:96px;", "--diagram-pad:24px;", "--diagram-box:60px;", "--diagram-tags:20px;", "--diagram-line:1.5px;", "--diagram-hairline:1px;", "--diagram-dash:5 4;", "--diagram-radius:6px;", "--diagram-arrow:8px;"]) {
      expect(css).toContain(decl);
    }
  });

  it("writes the window colours", () => {
    expect(css).toContain("--window-close:#ff5f57;--window-minimise:#febc2e;--window-zoom:#28c840;");
  });

  it("writes no motion properties", () => {
    expect(css).not.toContain("--motion");
  });
});
