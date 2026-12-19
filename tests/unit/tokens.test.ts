import { describe, expect, it } from "vitest";
import { tokens, tokensToCss } from "@/tokens/tokens";
import { contrast } from "@/tokens/contrast";

describe("tokens", () => {
  // The owner: cyan, picked from Claude Code's menu, is the main colour in place of the blue. Its dark shade is the
  // one they picked; the light one is a darker teal, which keeps 4.5:1 on the grey cards as well as on white.
  it("is black and white, with cyan as the one action colour", () => {
    expect(tokens.color.ink).toBe("#000000");
    expect(tokens.color.paper).toBe("#ffffff");
    expect(tokens.color.desk).toBe("#ececec");
    expect(tokens.color.action).toBe("#1d7374");
    expect(tokens.dark.action).toBe("#61d4d5");
    expect(contrast(tokens.color.action, tokens.color.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens.dark.action, tokens.dark.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tokens.dark.action, tokens.dark.editor)).toBeGreaterThanOrEqual(4.5);
  });

  it("has one size for every word, its double for titles, and a zoomed hero, smallest first", () => {
    // The middle ground the owner asked for: between the window's 12px, which the home's list used, and the 16px and
    // more of the inner pages. A page's title is a double-height line, as a terminal draws big letters.
    expect([tokens.type.body.size, tokens.type.body.line]).toEqual([14, 22]);
    expect(tokens.type.display.map((s) => [s.minWidth, s.size, s.line])).toEqual([[0, 2 * 14, 2 * 22]]);
    expect(Object.keys(tokens.type).sort()).toEqual(["body", "display", "hero"]);
    // The window keeps its own, smaller type: the terminal on the desk is not the page.
    expect([tokens.terminal.window.size, tokens.terminal.window.line]).toEqual([12, 18]);
    // A phone zooms into a field set under 16px, so on a touch screen the window's field is set at 16px and drawn at
    // this scale, its own 12px.
    expect(tokensToCss(tokens)).toContain("--win-field-scale:0.75;");
    // The page's fields are drawn at its 14px the same way: set at 16px on a touch screen, scaled by 14/16.
    expect(tokensToCss(tokens)).toContain("--field-scale:0.875;");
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

  it("has one font, JetBrains Mono, in five weights, and the diagram geometry", () => {
    expect(tokens.font.mono).toBe('"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace');
    // The light is the portrait's in dark mode, and nothing else's.
    expect(tokens.weight).toEqual({ light: 300, regular: 400, medium: 500, bold: 700, heavy: 800 });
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
    expect(css).toContain("--color-action:#1d7374;");
  });

  it("writes space, radius and weight tokens", () => {
    expect(css).toContain("--space-4:1rem;");
    expect(css).toContain("--radius-pill:24px;");
    expect(css).toContain("--weight-regular:400;");
    expect(css).toContain("--weight-heavy:800;");
    expect(css).toContain("--weight-medium:500;");
  });

  it("puts the first hero step and the phone window on :root, the rest in min-width media queries, in order", () => {
    expect(css).toContain("--type-body-size:14px;--type-body-line:22px;");
    expect(css).toContain("--type-display-size:28px;--type-display-line:44px;");
    expect(css).toContain("--type-hero-size:24px;--type-hero-line:34px;");
    expect(css).toContain("--term-inset:0px;--term-radius:0px;--term-border:0px;");
    const queries = [...css.matchAll(/@media \(min-width:(\d+)px\)\{:root\{([^}]*)\}\}/g)];
    expect(queries.map((q) => Number(q[1]))).toEqual([768, 1280, 1440, 1920]);
    expect(queries[0][2]).toContain("--term-inset:16px;--term-radius:10px;--term-border:1px;");
    expect(queries[3][2]).toContain("--type-hero-size:52px;--type-hero-line:68px;");
  });

  it("puts the wider page gutters in the matching media queries", () => {
    const at1440 = css.match(/@media \(min-width:1440px\)\{:root\{([^}]*)\}\}/)?.[1] ?? "";
    expect(at1440).toContain("--gutter-start:84px;--gutter-end:84px;");
  });

  // The owner: the cards weren't centred. Every page's content sits in the middle of the window, at every width:
  // the same room before it as after it.
  it("gives every page the same gutter on both sides, at every width", () => {
    for (const g of tokens.gutter) expect(g.end, `from ${g.minWidth}px`).toBe(g.start);
  });

  it("lays the work out as cards in 2, 4, 6, 7 or 8 columns, at the page's own breakpoints", () => {
    const columns = (rule: string) => rule.match(/--cards-columns:(\d+);/)?.[1];
    expect(columns(css.match(/^:root\{([^}]*)\}/)?.[1] ?? "")).toBe("2");
    const at = (width: number) => css.match(new RegExp(`@media \\(min-width:${width}px\\)\\{:root\\{([^}]*)\\}\\}`))?.[1] ?? "";
    expect([768, 1280, 1440, 1920].map((width) => columns(at(width)))).toEqual(["4", "6", "7", "8"]);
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

describe("dark mode, and Claude Code's colours and glyphs", () => {
  it("has Claude Code's colours, each readable: the light shade on white, the dark one on the window and the pane in both modes", () => {
    expect(Object.keys(tokens.ansi)).toEqual(["purple", "green", "yellow", "cyan", "pink", "red", "blue"]);
    for (const [name, c] of Object.entries(tokens.ansi)) {
      expect(contrast(c.light, tokens.color.paper), `${name} on white`).toBeGreaterThanOrEqual(4.5);
      for (const bg of [tokens.color.editor, tokens.dark.paper, tokens.dark.editor]) {
        expect(contrast(c.dark, bg), `${name} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("gives each project type one of those colours, branding included", () => {
    expect(tokens.kind).toEqual({
      "ai-pipeline": "purple",
      product: "green",
      "design-system": "yellow",
      website: "blue",
      branding: "pink",
    });
  });

  // A type's colour never looks like a link: websites, which wore cyan, wear the blue the links wore before it.
  it("dresses no project type in the action colour, in either mode", () => {
    expect(tokens.ansi.blue).toEqual({ light: "#2529d8", dark: "#8e90ff" });
    for (const [type, name] of Object.entries(tokens.kind)) {
      expect(tokens.ansi[name].light, `${type}, light`).not.toBe(tokens.color.action);
      expect(tokens.ansi[name].dark, `${type}, dark`).not.toBe(tokens.dark.action);
    }
  });

  it("has Claude Code's glyphs: the message dot, the status star, the prompt, the result hook, done and failed", () => {
    expect(tokens.claude.glyph).toEqual({ message: "●", status: "✶", prompt: "❯", result: "└", done: "✓", fail: "✗" });
  });

  it("keeps text and grey readable in dark mode, on the window and the pane", () => {
    for (const bg of [tokens.dark.paper, tokens.dark.editor]) {
      expect(contrast(tokens.dark.ink, bg)).toBeGreaterThanOrEqual(7);
      expect(contrast(tokens.dark.muted, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("writes the colours, the types and the glyphs as custom properties, with the dark shades for the dark pane", () => {
    const css = tokensToCss(tokens);
    for (const [name, c] of Object.entries(tokens.ansi)) {
      expect(css).toContain(`--ansi-${name}:${c.light};`);
      expect(css).toContain(`--ansi-${name}-on-dark:${c.dark};`);
    }
    for (const [type, name] of Object.entries(tokens.kind)) {
      expect(css).toContain(`--kind-${type}:${tokens.ansi[name].light};`);
      expect(css).toContain(`--kind-${type}-on-dark:${tokens.ansi[name].dark};`);
    }
    for (const [k, g] of Object.entries(tokens.claude.glyph)) expect(css).toContain(`--glyph-${k}:"${g}";`);
  });

  it("colours every project type the same way on every page: its word, and the --kind of whatever carries it", () => {
    const css = tokensToCss(tokens);
    for (const type of Object.keys(tokens.kind)) {
      expect(css).toContain(`[data-type="${type}"]{color:var(--kind-${type});}`);
      // --kind is worked out where it is set, so a dark surface inside works it out again, from its own dark shades.
      expect(css).toContain(`[data-kind="${type}"],[data-kind="${type}"] .on-dark{--kind:var(--kind-${type});}`);
    }
  });

  it("prints the dark mode in the light face: paper is white, whatever the screen wears", () => {
    const rule = tokensToCss(tokens).match(/@media print\{:root\[data-theme="dark"\]\{([^}]*)\}\}/)?.[1] ?? "";
    expect(rule).toContain("color-scheme:light;");
    for (const k of Object.keys(tokens.dark)) {
      const light = tokens.color[k as keyof typeof tokens.color];
      expect(light, k).toBeDefined();
      expect(rule).toContain(`--color-${k}:${light};`);
    }
    for (const [name, c] of Object.entries(tokens.ansi)) expect(rule).toContain(`--ansi-${name}:${c.light};`);
    for (const [type, name] of Object.entries(tokens.kind)) expect(rule).toContain(`--kind-${type}:${tokens.ansi[name].light};`);
  });

  it("writes one .on-dark rule that points every colour role at its dark shade, for any dark surface", () => {
    const rule = tokensToCss(tokens).match(/\.on-dark\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("--color-ink:var(--color-editor-text);");
    expect(rule).toContain("--color-muted:var(--color-editor-gutter);");
    expect(rule).toContain("--color-action:var(--action-on-dark);");
    for (const name of Object.keys(tokens.ansi)) expect(rule).toContain(`--ansi-${name}:var(--ansi-${name}-on-dark);`);
    for (const type of Object.keys(tokens.kind)) expect(rule).toContain(`--kind-${type}:var(--kind-${type}-on-dark);`);
    // Headings and the faint rules and panels drawn in the ink's tints take their dark shades too.
    for (const role of ["blue", "blue-5", "ink-5", "ink-25", "ink-60"] as const) {
      expect(rule).toContain(`--color-${role}:${tokens.dark[role]};`);
    }
  });

  it("describes the hero's own Terminal window: its size in cells, its type and its two faces", () => {
    const w = tokens.terminal.window;
    // 13 rows: the greeting, the tip and what the question log keeps, the prompt and the status line, all in view.
    expect([w.cols, w.rows, w.size, w.line]).toEqual([64, 13, 12, 18]);
    // Safari draws Terminal's SF Mono; other browsers can't reach it, so they get the site's own JetBrains Mono.
    expect(w.font).toBe('ui-monospace, "SF Mono", "JetBrains Mono", monospace');
    // macOS's title: SF Pro bold 13/16 ("Headline"), at 85% of black or white; a title-bar-only window's 16pt corners.
    expect(w.titleFont).toMatch(/^700 13px\/16px -apple-system/);
    expect([w.dark.title, w.light.title]).toEqual(["rgb(255 255 255 / 0.85)", "rgb(0 0 0 / 0.85)"]);
    // At home the title says a welcome after the name, a different one each reload, in place of the headline.
    expect(w.title).toEqual({ name: "Tasos", welcome: expect.any(Array), city: "London", timeZone: "Europe/London" });
    expect(w.title.welcome.length).toBeGreaterThanOrEqual(6);
    expect([w.dark.bg, w.light.bg]).toEqual(["#1e1e1e", "#ffffff"]);
    const css = tokensToCss(tokens);
    for (const v of ["--win-size:12px;", "--win-line:18px;", "--win-pad-x:14px;", "--win-pad-y:10px;", "--win-bar:32px;", "--win-radius:16px;", "--win-inset:48px;"]) {
      expect(css).toContain(v);
    }
    expect(css).toContain(`--win-font:${w.font};`);
  });

  it("keeps the window readable in its dark face: text, grey, action and Claude Code's colours", () => {
    const bg = tokens.terminal.window.dark.bg;
    for (const fg of [tokens.color["editor-text"], tokens.color["editor-gutter"], tokens.dark.action, ...Object.values(tokens.ansi).map((c) => c.dark)]) {
      expect(contrast(fg, bg), fg).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives the window's white face, on the dark page, the light shade of every colour the dark pane remaps", () => {
    const css = tokensToCss(tokens);
    const names = (rule: string) => [...rule.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]);
    const onDark = css.match(/\.on-dark\{([^}]*)\}/)?.[1] ?? "";
    const whiteFace = css.match(/\{(--flip-bg:#ffffff;[^}]*)\}/)?.[1] ?? "";
    for (const name of names(onDark)) expect(names(whiteFace), name).toContain(name);
    expect(whiteFace).toContain(`--color-blue:${tokens.color.blue};`);
    expect(whiteFace).toContain(`--color-ink-25:${tokens.color["ink-25"]};`);
    for (const [type, name] of Object.entries(tokens.kind)) expect(whiteFace).toContain(`--kind-${type}:${tokens.ansi[name].light};`);
  });

  it("writes a .flip rule: the window is the page's opposite, dark on the light page and white on the dark one", () => {
    const css = tokensToCss(tokens);
    const light = css.match(/\}\.flip\{([^}]*)\}/)?.[1] ?? "";
    expect(light).toContain("--flip-bg:#1e1e1e;");
    expect(light).toContain("--color-ink:var(--color-editor-text);");
    expect(light).toContain("--ansi-green:var(--ansi-green-on-dark);");
    // The white face, wherever the window is light: on the dark page, among others (see look.test.ts).
    const dark = css.match(/\{(--flip-bg:#ffffff;[^}]*)\}/)?.[1] ?? "";
    expect(dark).toContain("--flip-bg:#ffffff;");
    expect(dark).toContain(`--color-ink:${tokens.color.ink};`);
    expect(dark).toContain(`--color-muted:${tokens.color.muted};`);
    expect(dark).toContain(`--color-action:${tokens.color.action};`);
    expect(dark).toContain(`--ansi-green:${tokens.ansi.green.light};`);
  });

  it("writes the dark colours for the dark theme the visitor switches on: light until then, never the system's", () => {
    const css = tokensToCss(tokens);
    expect(css).toContain(":root{color-scheme:light;");
    expect(css).not.toContain("prefers-color-scheme");
    const dark = css.match(/:root\[data-theme="dark"\]\{color-scheme:dark;([^}]*)\}/)?.[1] ?? "";
    expect(dark).toContain("--color-paper:#181818;");
    expect(dark).toContain("--color-action:#61d4d5;");
    expect(dark).toContain(`--ansi-green:${tokens.ansi.green.dark};`);
    expect(dark).toContain(`--kind-product:${tokens.ansi.green.dark};`);
  });
});
