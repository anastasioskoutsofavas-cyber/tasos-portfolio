/**
 * Design tokens: the one source for colour, type, space and shape.
 * The values come from the original Webflow portfolio, measured from its CSS.
 * The layout renders them as CSS custom properties (see tokensToCss), and the
 * /design-system page renders them as documentation, so code and docs can't drift.
 */

type Step = { minWidth: number };
type DisplayStep = Step & { size: number; line: number };
type GutterStep = Step & { start: number; end: number };
type CardsStep = Step & { columns: number };

export const tokens = {
  color: {
    // Terminal, black and white only. The old names stay for now so every page follows; roles come next.
    blue: "#000000",
    ink: "#000000",
    paper: "#ffffff",
    white: "#ffffff",
    /**
     * The one action colour, cyan: the owner picked it from Claude Code's menu, in place of the blue. Highlighting is
     * the colour of the letters, never a block: links, hovered and focused links, the main action. Its dark shade
     * (#61d4d5, the one picked) is in `dark`. On light pages it is a darker teal than Claude Code's own (#238182),
     * which falls to 4.2:1 on the CV's grey cards: this one keeps 5.6:1 on white and 5.1:1 on the cards.
     */
    action: "#1d7374",
    /** Lines: the window's outline, the title bar's floor. */
    rule: "#000000",
    lime: "#8a8a8a",
    /** The desktop around the terminal window. */
    desk: "#ececec",
    /**
     * A Cursor editor pane (Cursor Dark High Contrast): its background, its bars, its text (Cursor Dark's #d6d6dd)
     * and its line numbers (#e4e4e4 at 55% on it). A drawing of a terminal is set in one.
     */
    editor: "#181818",
    "editor-bar": "#141414",
    "editor-text": "#d6d6dd",
    "editor-gutter": "#898989",
    /** Drawings only: second lines, lines and lane names. 7.6:1 on paper; ink-60 is too light on the grey and blue fills. */
    muted: "#666666",
    "white-80": "rgb(255 255 255 / 0.8)",
    "ink-25": "rgb(0 0 0 / 0.25)",
    "ink-60": "rgb(0 0 0 / 0.6)",
    "ink-5": "rgb(0 0 0 / 0.05)",
    "blue-5": "rgb(0 0 0 / 0.04)",
  },
  /** JetBrains Mono's served weights: the portrait in dark mode, body text, the hero, names and headings, page titles. */
  weight: {
    /** The portrait's letters in dark mode, and nothing else: light letters on a dark ground look heavier than they are. */
    light: 300,
    regular: 400,
    /** The hero's lines: they sit on the portrait, so a touch heavier than the body. */
    medium: 500,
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
  /**
   * A terminal's type: one size for every word of the page (the list, the cards, the project pages, the CV, the
   * footer), the middle ground between the window's 12px and the 16px and more the inner pages had. Hierarchy comes
   * from colour, the prompt, grey and blank lines, as in a terminal, not from sizes. The hero window keeps its own
   * 12/18 (terminal.window); the hero's lines are the terminal zoomed in.
   */
  type: {
    body: { size: 14, line: 22 },
    /**
     * A page's title, and a card's symbol: a double-height line, twice the size and the line, as a terminal draws big
     * letters. "alexandroupolis.com" at 28px fits a 375px phone's line.
     */
    display: [{ minWidth: 0, size: 28, line: 44 }] satisfies DisplayStep[],
    /** The hero's lines: the terminal zoomed in, as Terminal's Bigger does. Same font and weight, larger. */
    hero: [
      { minWidth: 0, size: 24, line: 34 },
      { minWidth: 768, size: 32, line: 44 },
      { minWidth: 1280, size: 40, line: 52 },
      { minWidth: 1440, size: 44, line: 58 },
      { minWidth: 1920, size: 52, line: 68 },
    ] satisfies DisplayStep[],
  },
  /**
   * Page gutters inside the window. From 768px the window sits 16px in from the screen, so the gutter gives those
   * 16px back: a 1024px screen still has the 960px a diagram needs to draw its board.
   * The same on both sides at every width, so every page's content sits in the middle of the window (the owner: the
   * cards weren't centred, when the wide screens' gutter was 120px before the content and 48px after). The wide
   * screens' 84px either side keeps the room those two gave the content.
   */
  gutter: [
    { minWidth: 0, start: 24, end: 24 },
    { minWidth: 768, start: 16, end: 16 },
    { minWidth: 1280, start: 48, end: 48 },
    { minWidth: 1440, start: 84, end: 84 },
  ] satisfies GutterStep[],
  /**
   * The work as cards, a periodic table of projects: how many to a row at each of the page's own breakpoints, from
   * two on a phone to eight on the widest screens.
   */
  cards: [
    { minWidth: 0, columns: 2 },
    { minWidth: 768, columns: 4 },
    { minWidth: 1280, columns: 6 },
    { minWidth: 1440, columns: 7 },
    { minWidth: 1920, columns: 8 },
  ] satisfies CardsStep[],
  breakpoint: { sm: 479, md: 767, lg: 991, xl: 1280, xxl: 1440, xxxl: 1920 },
  // Ink on light backgrounds (16:1 on paper); white on a dark panel, where ink would not show.
  focus: { width: "2px", offset: "2px", color: "#000000", colorOnBlue: "#ffffff" },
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
  /**
   * The terminal window the site sits in. Phones: the window is the screen (no margin, corners or outline).
   * From `wideFrom` px: a window `inset` px in from the browser's edges on the desk, `radius` corners, a `border` outline.
   */
  terminal: {
    wideFrom: 768,
    phone: { inset: 0, radius: 0, border: 0 },
    wide: { inset: 16, radius: 10, border: 1 },
    bar: 44,
    light: 12,
    lightGap: 8,
    title: { size: 13, line: 16 },
    /** The command line's cursor: a thin bar, as Terminal's vertical-bar cursor. */
    cursor: { width: "2px", height: "1.1em", blink: "1.06s" },
    /** The command line types its suggestions at `type` ms a letter, waits `hold` ms, then clears them. */
    typing: { type: 70, hold: 1600 },
    prompt: "~ %",
    /**
     * The hero's own Terminal window, over the portrait: `cols` × `rows` cells of `size`/`line` px in Terminal's
     * own font (SF Mono in Safari, JetBrains Mono elsewhere), padded `padX`/`padY`. It drags by its title bar
     * and resizes to whole cells, never below `min`. It is the page's opposite: `dark` on the light page, `light`
     * (Terminal's Basic white) on the dark one.
     */
    window: {
      /**
       * The title bar is a breadcrumb: `name` — the page or project you are on (`home` on the home page) — the time
       * in `city`, `timeZone`'s 24-hour clock, for every visitor wherever they are.
       */
      title: {
        name: "Tasos",
        // The home page's title says one of these after the name, the next each reload (src/lib/window-title.ts):
        // short enough to show whole with London's time and sky at the window's starting width.
        welcome: ["come on in", "kettle’s on", "pull up a chair", "hello, world", "glad you came", "sudo make tea", "it compiles!", "mind the gap"],
        city: "London",
        timeZone: "Europe/London",
      },
      cols: 64,
      // The greeting, the tip and what the question log keeps (a line each), the prompt and the status line.
      rows: 13,
      min: { cols: 30, rows: 8 },
      size: 12,
      line: 18,
      padX: 14,
      padY: 10,
      bar: 32,
      radius: 16,
      inset: 48,
      /** How long the window takes to fold up under its title bar, in ms; the Dock tab rises as long. */
      fold: 180,
      // Terminal's font is SF Mono: only Safari can reach it (ui-monospace), so the rest get the site's JetBrains Mono.
      font: 'ui-monospace, "SF Mono", "JetBrains Mono", monospace',
      // macOS sets a window's title in SF Pro bold 13/16 (the "Headline" style), at 85% of black or white.
      titleFont: '700 13px/16px -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
      dark: { bg: "#1e1e1e", rule: "rgb(255 255 255 / 0.14)", title: "rgb(255 255 255 / 0.85)" },
      light: { bg: "#ffffff", rule: "rgb(0 0 0 / 0.1)", title: "rgb(0 0 0 / 0.85)" },
    },
  },
  /**
   * Claude Code's colours: `dark` as it draws them in a dark terminal (on the terminal's dark face and in dark mode), `light`
   * the same hue darkened to pass 4.5:1 on white. Highlighting is the colour of the letters, never a block, and a
   * colour always comes with words that say the same thing.
   */
  ansi: {
    purple: { light: "#8700ff", dark: "#af87ff" },
    green: { light: "#3d8331", dark: "#99d58f" },
    yellow: { light: "#8b7205", dark: "#f9d949" },
    cyan: { light: "#238182", dark: "#61d4d5" },
    pink: { light: "#e20378", dark: "#fd5db1" },
    red: { light: "#ea0021", dark: "#ff6b80" },
    /** Not Claude Code's: the brand blue the links wore until cyan took its place (Dec 2026). Websites wear it. */
    blue: { light: "#2529d8", dark: "#8e90ff" },
  },
  /**
   * Project types, each in one of these colours, and always shown with the type's name. Never the action colour,
   * so a type doesn't read as a link: websites, once cyan, wear the blue.
   */
  kind: {
    "ai-pipeline": "purple",
    product: "green",
    "design-system": "yellow",
    website: "blue",
    branding: "pink",
  },
  /**
   * The way Claude Code draws itself: ● before a message, ✶ before a status word, ❯ at the prompt, └ before a
   * result (Claude Code's ⎿, which JetBrains Mono lacks), ✓ and ✗ for done and failed. All six are in the font's
   * subset. `indent` is the hanging indent under a glyph.
   */
  claude: {
    glyph: { message: "●", status: "✶", prompt: "❯", result: "└", done: "✓", fail: "✗" },
    indent: "2ch",
    /**
     * While the window thinks, its star spins as Claude Code's does, one frame every `interval` ms. Claude Code's own
     * stars (✢ ✳ ✻ ✽) aren't in JetBrains Mono, so it grows from a dot into the ✶ and back with glyphs that are.
     */
    spinner: { frames: ["·", "+", "*", "✶", "*", "+"], interval: 120 },
    /** How long it thinks before answering, in ms: a random time between the two, two seconds at least (the owner's ask: long enough to read the word). */
    think: { min: 2000, max: 2600 },
  },
  /**
   * Dark mode (the visitor's own switch, never the system's): the window is Cursor Dark High Contrast's #181818, its bar and a drawn
   * terminal's ground #141414, text #e4e4e4 and Claude Code's grey #a8a8a8. Each overrides the light colour of the same name.
   */
  dark: {
    paper: "#181818",
    ink: "#e4e4e4",
    white: "#181818",
    blue: "#e4e4e4",
    muted: "#a8a8a8",
    desk: "#000000",
    rule: "rgb(228 228 228 / 0.25)",
    action: "#61d4d5",
    editor: "#141414",
    "editor-bar": "#0f0f0f",
    "ink-25": "rgb(228 228 228 / 0.25)",
    "ink-60": "rgb(228 228 228 / 0.6)",
    "ink-5": "rgb(228 228 228 / 0.06)",
    "blue-5": "rgb(228 228 228 / 0.04)",
  },
  /** The hero is the window's height, up to `max` px; the portrait always fills it. */
  hero: { max: 840 },
  /** Reserved: motion comes later. Durations and easings go here, so they can be switched off as one. */
  motion: {},
} as const;

export type Tokens = typeof tokens;

/**
 * Whether the hero window wears its dark face. It is the page's opposite while the circle in its title bar is half
 * filled (dark on the light page), and agrees with the page once the circle is full (src/lib/terminal-match.ts): so
 * the site's moon turns it with the page, and the circle turns it alone.
 */
export function windowIsDark({ dark, matches }: { dark: boolean; matches: boolean }): boolean {
  return !dark !== matches;
}

const px = (n: number) => `${n}px`;

/** Renders tokens as CSS custom properties: base values on :root, wider steps in min-width media queries. */
export function tokensToCss(t: Tokens): string {
  const base: string[] = [];
  for (const [k, v] of Object.entries(t.color)) base.push(`--color-${k}:${v};`);
  for (const [k, v] of Object.entries(t.weight)) base.push(`--weight-${k}:${v};`);
  for (const [k, v] of Object.entries(t.space)) base.push(`--space-${k}:${v};`);
  for (const [k, v] of Object.entries(t.radius)) base.push(`--radius-${k}:${v};`);
  base.push(`--type-body-size:${px(t.type.body.size)};--type-body-line:${px(t.type.body.line)};`);
  // A phone zooms the page into a field set under 16px: on a touch screen the page's fields are set at 16px and drawn
  // at this scale, the page's own size.
  base.push(`--field-scale:${Math.min(1, t.type.body.size / 16)};`);
  base.push(`--font-mono:${t.font.mono};`);
  for (const [k, v] of Object.entries(t.diagram)) {
    base.push(`--diagram-${k}:${typeof v === "number" ? px(v) : v};`);
  }
  base.push(`--window-close:${t.window.close};--window-minimise:${t.window.minimise};--window-zoom:${t.window.zoom};`);
  for (const [k, c] of Object.entries(t.ansi)) base.push(`--ansi-${k}:${c.light};--ansi-${k}-on-dark:${c.dark};`);
  for (const [k, name] of Object.entries(t.kind)) {
    base.push(`--kind-${k}:${t.ansi[name].light};--kind-${k}-on-dark:${t.ansi[name].dark};`);
  }
  for (const [k, g] of Object.entries(t.claude.glyph)) base.push(`--glyph-${k}:"${g}";`);
  base.push(`--claude-indent:${t.claude.indent};`);
  base.push(`--action-on-dark:${t.dark.action};`);
  const tm = t.terminal;
  base.push(`--term-inset:${px(tm.phone.inset)};--term-radius:${px(tm.phone.radius)};--term-border:${px(tm.phone.border)};`);
  base.push(`--term-bar:${px(tm.bar)};--term-light:${px(tm.light)};--term-light-gap:${px(tm.lightGap)};`);
  base.push(`--term-title-size:${px(tm.title.size)};--term-title-line:${px(tm.title.line)};`);
  base.push(`--term-cursor-width:${tm.cursor.width};--term-cursor-height:${tm.cursor.height};--term-blink:${tm.cursor.blink};`);
  base.push(`--term-prompt:"${tm.prompt}";--hero-max:${px(t.hero.max)};`);
  const w = tm.window;
  base.push(
    `--win-size:${px(w.size)};--win-line:${px(w.line)};--win-pad-x:${px(w.padX)};--win-pad-y:${px(w.padY)};`,
    `--win-bar:${px(w.bar)};--win-radius:${px(w.radius)};--win-inset:${px(w.inset)};--win-fold:${w.fold}ms;--win-font:${w.font};--win-title-font:${w.titleFont};`,
    // A phone zooms the page into any field set under 16px: on a touch screen the window's field is set at 16px and
    // drawn at this scale, the window's own size (command-line.module.css).
    `--win-field-scale:${Math.min(1, w.size / 16)};`,
  );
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
  at(t.terminal.wideFrom).push(
    `--term-inset:${px(t.terminal.wide.inset)};--term-radius:${px(t.terminal.wide.radius)};--term-border:${px(t.terminal.wide.border)};`,
  );
  for (const s of t.type.hero) {
    at(s.minWidth).push(`--type-hero-size:${px(s.size)};--type-hero-line:${px(s.line)};`);
  }
  for (const g of t.gutter) {
    at(g.minWidth).push(`--gutter-start:${px(g.start)};--gutter-end:${px(g.end)};`);
  }
  for (const c of t.cards) at(c.minWidth).push(`--cards-columns:${c.columns};`);

  const media = [...steps.entries()]
    .sort(([a], [b]) => a - b)
    .map(([w, decls]) => `@media (min-width:${w}px){:root{${decls.join("")}}}`);
  // Dark mode: the same names, darker surfaces and lighter letters; the project types take their dark shades.
  const dark = [
    ...Object.entries(t.dark).map(([k, v]) => `--color-${k}:${v};`),
    ...Object.entries(t.ansi).map(([k, c]) => `--ansi-${k}:${c.dark};`),
    ...Object.entries(t.kind).map(([k, name]) => `--kind-${k}:${t.ansi[name].dark};`),
    `--focus-color:${t.dark.ink};`,
  ].join("");
  // On paper, whatever the screen wears: printed, the dark mode takes the light face again, as paper is white. A dark
  // surface drawn in a page keeps its own colours (globals.css prints its ground with it).
  const paper = [
    ...Object.keys(t.dark).map((k) => `--color-${k}:${t.color[k as keyof typeof t.color]};`),
    ...Object.entries(t.ansi).map(([k, c]) => `--ansi-${k}:${c.light};`),
    ...Object.entries(t.kind).map(([k, name]) => `--kind-${k}:${t.ansi[name].light};`),
    `--focus-color:${t.focus.color};`,
  ].join("");
  // Headings, and the faint rules and panels drawn in the ink's tints: each face takes its own shade of them.
  const tints = ["blue", "blue-5", "ink-5", "ink-25", "ink-60"] as const;
  // A dark surface drawn in a page (a terminal in a drawing, the style guide's sample) takes this class, in both
  // modes: the editor's ground, light letters, and the dark shade of every colour. The site's own surfaces are the
  // page's.
  const onDark = [
    "--color-ink:var(--color-editor-text);--color-muted:var(--color-editor-gutter);",
    "--color-action:var(--action-on-dark);--focus-color:var(--focus-color-on-blue);",
    ...tints.map((k) => `--color-${k}:${t.dark[k]};`),
    ...Object.keys(t.ansi).map((k) => `--ansi-${k}:var(--ansi-${k}-on-dark);`),
    ...Object.keys(t.kind).map((k) => `--kind-${k}:var(--kind-${k}-on-dark);`),
  ].join("");
  // The hero window is the page's opposite: the dark face (and the dark shades) on the light page, Terminal's white
  // face (and the light shades) on the dark page.
  const win = t.terminal.window;
  const face = (f: { bg: string; rule: string; title: string }) => `--flip-bg:${f.bg};--flip-rule:${f.rule};--flip-title:${f.title};`;
  const onLight = [
    `--color-ink:${t.color.ink};--color-muted:${t.color.muted};--color-action:${t.color.action};--focus-color:${t.focus.color};`,
    ...tints.map((k) => `--color-${k}:${t.color[k]};`),
    ...Object.entries(t.ansi).map(([k, c]) => `--ansi-${k}:${c.light};`),
    ...Object.entries(t.kind).map(([k, name]) => `--kind-${k}:${t.ansi[name].light};`),
  ].join("");
  // The window's white face, wherever windowIsDark says it is light: one selector for each such mix of the page's
  // light or dark and the circle. Everywhere else it keeps its dark face.
  const mixes: string[] = [];
  const is = (attr: string, value: string, on: boolean) => (on ? `[data-${attr}="${value}"]` : `:not([data-${attr}="${value}"])`);
  for (const dark of [false, true])
    for (const matches of [false, true]) {
      if (windowIsDark({ dark, matches })) continue;
      mixes.push(`:root${is("theme", "dark", dark)}${is("terminal", "matches", matches)} .flip`);
    }
  const flip = `.flip{${face(win.dark)}${onDark}}${mixes.join(",")}{${face(win.light)}${onLight}}`;
  // The colour code, the same on every page: a type's word in its colour, and --kind, the colour of whatever carries
  // a project or a role (its first type). A custom property is worked out where it is set, so a dark surface inside
  // one works --kind out again, from its own dark shades.
  const kinds = Object.keys(t.kind)
    .map((k) => `[data-type="${k}"]{color:var(--kind-${k});}[data-kind="${k}"],[data-kind="${k}"] .on-dark{--kind:var(--kind-${k});}`)
    .join("");
  // The drawn dark surfaces, whatever the terminal wears: the circle in it turns the terminal alone.
  const surfaces = `:root .on-dark{background-color:var(--color-editor);${onDark}}`;
  // Light until the visitor switches dark mode on (src/lib/theme.ts): the site never follows the system's setting.
  return `:root{color-scheme:light;${base.join("")}}${media.join("")}:root[data-theme="dark"]{color-scheme:dark;${dark}}@media print{:root[data-theme="dark"]{color-scheme:light;${paper}}}${surfaces}${flip}${kinds}`;
}
