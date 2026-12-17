import { describe, expect, it } from "vitest";
import { tokens, tokensToCss } from "@/tokens/tokens";
import { contrast } from "@/tokens/contrast";

describe("tokens", () => {
  it("is black and white, with the brand blue as the one action colour", () => {
    expect(tokens.color.ink).toBe("#000000");
    expect(tokens.color.paper).toBe("#ffffff");
    expect(tokens.color.desk).toBe("#ececec");
    expect(tokens.color.action).toBe("#2529d8");
    expect(contrast(tokens.color.action, tokens.color.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens.dark.action, tokens.dark.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens.dark.action, tokens.dark.editor)).toBeGreaterThanOrEqual(4.5);
  });

  it("has one size, the body's, and a zoomed hero, smallest first", () => {
    expect(tokens.type.display.map((s) => [s.minWidth, s.size, s.line])).toEqual([[0, 16, 24]]);
    for (const name of ["ui", "body", "small", "tag"] as const) expect([tokens.type[name].size, tokens.type[name].line]).toEqual([16, 24]);
    expect(tokens.type.hero.map((s) => [s.minWidth, s.size, s.line])).toEqual([
      [0, 24, 34],
      [768, 32, 44],
      [1280, 40, 52],
      [1440, 44, 58],
      [1920, 52, 68],
    ]);
  });

  it("describes the terminal window the site sits in", () => {
    expect(tokens.terminal.wideFrom).toBe(768);
    expect(tokens.terminal.phone).toEqual({ inset: 0, radius: 0, border: 0 });
    expect(tokens.terminal.wide).toEqual({ inset: 16, radius: 10, border: 1 });
    expect(tokens.terminal.prompt).toBe("~ %");
    expect(tokens.hero.max).toBe(840);
  });

  it("has one font, JetBrains Mono, in three weights, and the diagram geometry", () => {
    expect(tokens.font.mono).toBe('"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace');
    expect(tokens.weight).toEqual({ regular: 400, medium: 500, bold: 700, heavy: 800 });
    expect(tokens.diagram).toEqual({ width: 960, lane: 96, pad: 24, box: 60, tags: 20, line: 1.5, hairline: 1, dash: "5 4", radius: 6, arrow: 8 });
  });

  it("has a grey for second lines that passes on white", () => {
    expect(tokens.color.muted).toBe("#666666");
    expect(contrast(tokens.color.muted, tokens.color.paper)).toBeGreaterThanOrEqual(4.5);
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
    expect(css).toContain("--color-ink:#000000;");
    expect(css).toContain("--color-paper:#ffffff;");
    expect(css).toContain("--color-action:#2529d8;");
  });

  it("writes space, radius and weight tokens", () => {
    expect(css).toContain("--space-4:1rem;");
    expect(css).toContain("--radius-pill:24px;");
    expect(css).toContain("--weight-regular:400;");
    expect(css).toContain("--weight-heavy:800;");
    expect(css).toContain("--weight-medium:500;");
  });

  it("puts the first hero step and the phone window on :root, the rest in min-width media queries, in order", () => {
    expect(css).toContain("--type-display-size:16px;--type-display-line:24px;");
    expect(css).toContain("--type-hero-size:24px;--type-hero-line:34px;");
    expect(css).toContain("--term-inset:0px;--term-radius:0px;--term-border:0px;");
    const queries = [...css.matchAll(/@media \(min-width:(\d+)px\)\{:root\{([^}]*)\}\}/g)];
    expect(queries.map((q) => Number(q[1]))).toEqual([768, 1280, 1440, 1920]);
    expect(queries[0][2]).toContain("--term-inset:16px;--term-radius:10px;--term-border:1px;");
    expect(queries[3][2]).toContain("--type-hero-size:52px;--type-hero-line:68px;");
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

describe("dark mode and the project types' colours, from Claude Code", () => {
  it("read at 4.5:1 or more: the light shade on white, the dark shade on the window and the pane in both modes", () => {
    for (const [type, c] of Object.entries(tokens.kind)) {
      expect(contrast(c.light, tokens.color.paper), `${type} on white`).toBeGreaterThanOrEqual(4.5);
      for (const bg of [tokens.color.editor, tokens.dark.paper, tokens.dark.editor]) {
        expect(contrast(c.dark, bg), `${type} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps text and grey readable in dark mode, on the window and the pane", () => {
    for (const bg of [tokens.dark.paper, tokens.dark.editor]) {
      expect(contrast(tokens.dark.ink, bg)).toBeGreaterThanOrEqual(7);
      expect(contrast(tokens.dark.muted, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("writes the dark colours in a prefers-color-scheme block, and says the page has both schemes", () => {
    const css = tokensToCss(tokens);
    expect(css).toContain(":root{color-scheme:light dark;");
    const dark = css.match(/@media \(prefers-color-scheme:dark\)\{:root\{([^}]*)\}\}/)?.[1] ?? "";
    expect(dark).toContain("--color-paper:#181818;");
    expect(dark).toContain("--color-action:#8e90ff;");
    expect(dark).toContain(`--kind-product:${tokens.kind.product.dark};`);
  });

  it("are written as --kind-<type> and --kind-<type>-on-dark", () => {
    const css = tokensToCss(tokens);
    for (const [type, c] of Object.entries(tokens.kind)) {
      expect(css).toContain(`--kind-${type}:${c.light};`);
      expect(css).toContain(`--kind-${type}-on-dark:${c.dark};`);
    }
  });
});
