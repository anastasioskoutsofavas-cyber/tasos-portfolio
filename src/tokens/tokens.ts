/**
 * Design tokens: the one source for colour, type, space and shape.
 * The values come from the original Webflow portfolio, measured from its CSS.
 * The layout renders them as CSS custom properties (see tokensToCss), and the
 * /design-system page renders them as documentation, so code and docs can't drift.
 */

type Step = { minWidth: number };
type DisplayStep = Step & { size: number; line: number };
type GutterStep = Step & { start: number; end: number };

export const tokens = {
  color: {
    blue: "#2529d8",
    ink: "#181428",
    paper: "#f4f3f1",
    white: "#ffffff",
    mint: "#1cf1a5",
    lime: "#34bf49",
    /** Drawings only: second lines, lines and lane names. 7.6:1 on paper; ink-60 is too light on the grey and blue fills. */
    muted: "#4f4b5c",
    "white-80": "rgb(255 255 255 / 0.8)",
    "ink-25": "rgb(24 20 40 / 0.25)",
    "ink-60": "rgb(24 20 40 / 0.6)",
    "ink-5": "rgb(24 20 40 / 0.05)",
    "blue-5": "rgb(37 41 216 / 0.05)",
  },
  /** JetBrains Mono's three served weights: body text, names and headings, the display headline and nav. */
  weight: {
    regular: 400,
    bold: 700,
    heavy: 800,
  },
  space: {
    "1": "0.25rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "6": "1.5rem",
    "8": "2rem",
    "16": "4rem",
    "32": "8rem",
  },
  radius: {
    chip: "0.25rem",
    card: "1rem",
    pill: "24px",
    round: "50%",
  },
  type: {
    /** Hero, project names, footer call to action. */
    display: [
      // 28 on phones, not the Webflow site's 32: in mono, "alexandroupolis.com" at 32px is wider than a 375px phone's line.
      { minWidth: 0, size: 28, line: 36 },
      { minWidth: 768, size: 40, line: 48 },
      { minWidth: 1280, size: 48, line: 56 },
      { minWidth: 1440, size: 56, line: 64 },
      { minWidth: 1920, size: 72, line: 80 },
    ] satisfies DisplayStep[],
    ui: { size: 20, line: 20 },
    body: { size: 16, line: 24 },
    small: { size: 14, line: 21 },
    tag: { size: 16, line: 24, tracking: "0.04em" },
  },
  /** Page gutters: the inline start grows on wide screens, as on the original site. */
  gutter: [
    { minWidth: 0, start: 24, end: 24 },
    { minWidth: 1280, start: 48, end: 48 },
    { minWidth: 1440, start: 120, end: 48 },
  ] satisfies GutterStep[],
  breakpoint: { sm: 479, md: 767, lg: 991, xl: 1280, xxl: 1440, xxxl: 1920 },
  // Ink on light backgrounds (16:1 on paper); mint on the blue panel (5.9:1), where ink would not show.
  focus: { width: "3px", offset: "2px", color: "#181428", colorOnBlue: "#1cf1a5" },
  /** The site's one font, JetBrains Mono (self-hosted, see globals.css), with system monos behind it. */
  font: { mono: '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace' },
  /**
   * The diagram language. A wide diagram is a `width` px board of lanes, their names in a `lane` px column.
   * A box is `box` px tall, `tags` more with a tag row; a lane is its tallest box with `pad` px above and below.
   * Lines are `line` px muted ink, dashed `dash` when they record rather than flow, with `arrow` px heads.
   */
  diagram: { width: 960, lane: 96, pad: 24, box: 60, tags: 20, line: 1.5, hairline: 1, dash: "5 4", radius: 6, arrow: 8 },
  /** A drawn app window's close, minimise and zoom lights, so the terminal reads as a real one. Never the site's own UI. */
  window: { close: "#ff5f57", minimise: "#febc2e", zoom: "#28c840" },
  /** Reserved: motion comes later. Durations and easings go here, so they can be switched off as one. */
  motion: {},
} as const;

export type Tokens = typeof tokens;

const px = (n: number) => `${n}px`;

/** Renders tokens as CSS custom properties: base values on :root, wider steps in min-width media queries. */
export function tokensToCss(t: Tokens): string {
  const base: string[] = [];
  for (const [k, v] of Object.entries(t.color)) base.push(`--color-${k}:${v};`);
  for (const [k, v] of Object.entries(t.weight)) base.push(`--weight-${k}:${v};`);
  for (const [k, v] of Object.entries(t.space)) base.push(`--space-${k}:${v};`);
  for (const [k, v] of Object.entries(t.radius)) base.push(`--radius-${k}:${v};`);
  for (const name of ["ui", "body", "small", "tag"] as const) {
    base.push(`--type-${name}-size:${px(t.type[name].size)};--type-${name}-line:${px(t.type[name].line)};`);
  }
  base.push(`--type-tag-tracking:${t.type.tag.tracking};`);
  base.push(`--font-mono:${t.font.mono};`);
  for (const [k, v] of Object.entries(t.diagram)) {
    base.push(`--diagram-${k}:${typeof v === "number" ? px(v) : v};`);
  }
  base.push(`--window-close:${t.window.close};--window-minimise:${t.window.minimise};--window-zoom:${t.window.zoom};`);
  base.push(`--focus-width:${t.focus.width};--focus-offset:${t.focus.offset};--focus-color:${t.focus.color};--focus-color-on-blue:${t.focus.colorOnBlue};`);

  const steps = new Map<number, string[]>();
  const at = (w: number) => {
    if (w === 0) return base;
    if (!steps.has(w)) steps.set(w, []);
    return steps.get(w)!;
  };
  for (const s of t.type.display) {
    at(s.minWidth).push(`--type-display-size:${px(s.size)};--type-display-line:${px(s.line)};`);
  }
  for (const g of t.gutter) {
    at(g.minWidth).push(`--gutter-start:${px(g.start)};--gutter-end:${px(g.end)};`);
  }

  const media = [...steps.entries()]
    .sort(([a], [b]) => a - b)
    .map(([w, decls]) => `@media (min-width:${w}px){:root{${decls.join("")}}}`);
  return `:root{${base.join("")}}${media.join("")}`;
}
