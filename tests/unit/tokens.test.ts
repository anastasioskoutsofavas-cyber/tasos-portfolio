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
      [0, 32, 40],
      [768, 40, 48],
      [1280, 48, 56],
      [1440, 56, 64],
      [1920, 72, 80],
    ]);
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
    expect(css).toContain("--weight-heavy:800;");
  });

  it("puts the first display step on :root and the rest in min-width media queries, in order", () => {
    expect(css).toContain("--type-display-size:32px;--type-display-line:40px;");
    const queries = [...css.matchAll(/@media \(min-width:(\d+)px\)\{:root\{([^}]*)\}\}/g)];
    expect(queries.map((q) => Number(q[1]))).toEqual([768, 1280, 1440, 1920]);
    expect(queries[3][2]).toContain("--type-display-size:72px;--type-display-line:80px;");
  });

  it("puts the wider page gutters in the matching media queries", () => {
    const at1440 = css.match(/@media \(min-width:1440px\)\{:root\{([^}]*)\}\}/)?.[1] ?? "";
    expect(at1440).toContain("--gutter-start:120px;");
  });

  it("writes no motion properties", () => {
    expect(css).not.toContain("--motion");
  });
});
