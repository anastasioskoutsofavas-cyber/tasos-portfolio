import { tokens } from "@/tokens/tokens";
import type { RichText } from "./rich";

const c = tokens.color;
const d = tokens.dark;
const tm = tokens.terminal;
const from = (minWidth: number) => (minWidth === 0 ? "any width" : `${minWidth}px`);

/** A row of the window's tokens: its value on phones and from the wide width, or one value for both. */
export type TokenRow = { token: string } & ({ phone: string; wide: string } | { both: RichText });

/**
 * The style guide's words, read by its page (src/app/design-system/page.tsx) and printed by the terminal
 * (src/lib/printouts.ts), so the two can't disagree. Every value in them comes from the tokens, as the site's CSS does.
 */
export const designSystem = {
  title: "Design system",
  description: "The tokens and components this site is built from, rendered from the same source the code uses.",
  lead: [
    "The site is one Terminal window, drawn the way Claude Code draws itself, in light and dark. Every value on this page is rendered from ",
    { code: "src/tokens/tokens.ts" },
    ", the same source that writes the site’s CSS custom properties, so the documentation can’t drift from the code, and other frameworks can be fed from the same file.",
  ] satisfies RichText as RichText,
  note: "The look follows macOS Terminal and Claude Code; not affiliated with Apple or Anthropic.",
  window: {
    title: "The window",
    text: `On phones the window is the screen. From ${tm.wideFrom}px it sits ${tm.wide.inset}px in from the browser’s edges on a grey desk, with ${tm.wide.radius}px corners and a ${tm.wide.border}px outline. Its title bar is ${tm.bar}px tall: three lights, the page’s path as the title, and the sections. The bar’s lights close nothing, so they’re outlines in the menu’s grey, as the moon is; only the Terminal’s lights, which work, are filled.`,
    tokens: [
      { token: "--term-inset", phone: `${tm.phone.inset}px`, wide: `${tm.wide.inset}px` },
      { token: "--term-radius", phone: `${tm.phone.radius}px`, wide: `${tm.wide.radius}px` },
      { token: "--term-border", phone: `${tm.phone.border}px`, wide: `${tm.wide.border}px` },
      { token: "--term-bar", both: `${tm.bar}px, also the sections’ tap height` },
      {
        token: "--term-light",
        both: [
          `${tm.light}px lights, ${tm.lightGap}px apart: outlines in the bar and the drawings; in the Terminal, where they work, `,
          { code: tokens.window.close },
          " ",
          { code: tokens.window.minimise },
          " ",
          { code: tokens.window.zoom },
        ],
      },
      { token: "--term-prompt", both: [{ code: tm.prompt }, ", before every heading"] },
    ] satisfies TokenRow[] as TokenRow[],
  },
  colour: {
    title: "Colour",
    text: "Black and white, and one action colour, cyan. Highlighting is the colour of the letters, never a block. The site is light until you switch dark mode on with the moon in the title bar; your choice is kept for your next visit. Dark mode keeps every name: only the values change.",
    /** The colour roles, as each mode sets them: name, what it is for, light, dark. */
    roles: {
      title: "Roles, in light and dark",
      rows: [
        ["paper", "The window", c.paper, d.paper],
        ["ink", "Text", c.ink, d.ink],
        ["muted", "Second lines, the grey", c.muted, d.muted],
        ["action", "Links and the one action", c.action, d.action],
        ["desk", "The desk around the window", c.desk, d.desk],
        ["editor", "A drawn terminal’s ground", c.editor, d.editor],
        ["editor-text", "Text on a drawn terminal", c["editor-text"], c["editor-text"]],
      ] as [string, string, string, string][],
    },
    contrast: { title: "Text contrast" },
    ansi: {
      title: "Claude Code’s colours",
      text: [
        "The dark shade is the one Claude Code draws in a dark terminal; the light shade is the same hue, darkened to pass on white. Written as ",
        { code: "--ansi-*" },
        "; a dark surface takes the ",
        { code: "on-dark" },
        " class and gets the editor’s ground and the dark shades. Each ratio is a shade’s contrast on its ground: the light on white; the dark on the dark page, then on a drawn terminal.",
      ] satisfies RichText as RichText,
    },
    types: {
      title: "Project types",
      text: "Each type in one of Claude Code’s colours, always written out, so colour is never the only sign.",
    },
  },
  type: {
    title: "Type",
    text: `JetBrains Mono, self-hosted, for every word, in one size: ${tokens.type.body.size}/${tokens.type.body.line}px, from the list to the CV. A page’s title, and a card’s symbol, is its double, ${tokens.type.display[0].size}/${tokens.type.display[0].line}px, as a terminal draws big letters. Headings are prompt lines, told apart by their prompt, weight and colour, never by size. The window on the desk keeps its own ${tokens.terminal.window.size}/${tokens.terminal.window.line}px.`,
    weightsTitle: "Weights",
    /** Each weight the site uses, and what for. */
    weights: [
      ["light", "The portrait’s letters in dark mode"],
      ["regular", "Every word, page titles included, and the portrait’s letters"],
      ["bold", "Names and headings"],
    ] as [keyof typeof tokens.weight, string][],
  },
  space: {
    title: "Space",
    gutters: `Gutters inside the window, the same on both sides: ${tokens.gutter.map((g) => `${g.start}px from ${from(g.minWidth)}`).join(", ")}.`,
    cards: `The work as cards: ${tokens.cards.map((x, i) => `${x.columns}${i === 0 ? " columns" : ""} from ${from(x.minWidth)}`).join(", ")}.`,
  },
  focus: {
    title: "Focus",
    text: [
      `Every link and control shows a ${tokens.focus.width} ring, ${tokens.focus.offset} clear of it: `,
      { code: tokens.focus.color },
      " on the window, ",
      { code: tokens.focus.colorOnBlue },
      " on the dark terminal, ",
      { code: d.ink },
      " in dark mode. Tap areas are 44px. Press Tab to see it.",
    ] satisfies RichText as RichText,
  },
  parts: {
    title: "Claude Code’s parts",
    text: [
      "The pieces Claude Code draws itself from, as components in ",
      { code: "src/components/term/" },
      ". Their glyphs come from ",
      { code: "tokens.claude.glyph" },
      "; they are decoration, so screen readers skip them and the words carry the meaning.",
    ] satisfies RichText as RichText,
    /** Each glyph's token, and what it means. */
    glyphs: [
      ["message", "A message: an answer, or what was done"],
      ["status", "A status word, while something runs"],
      ["prompt", "The input, and the option in hand"],
      ["result", "A result, under its message"],
      ["done", "Done"],
      ["fail", "Failed"],
    ] as [keyof typeof tokens.claude.glyph, string][],
  },
  diagrams: {
    title: "Diagrams",
    text: [
      "The language the case-study drawings are drawn in. Everything below is the real component from ",
      { code: "src/components/drawings/Diagram.tsx" },
      ", and its geometry comes from ",
      { code: "tokens.diagram" },
      ", so a drawing can’t drift from this page.",
    ] satisfies RichText as RichText,
    rulesTitle: "Rules",
    /** Each rule: its words in bold, then the rest. */
    rules: [
      [
        "Boxes say who acts.",
        " A white box is a skill, an agent, a check or a tool; a grey box is a person. Each box says its kind in words too, so meaning never sits in a fill alone.",
      ],
      ["Black marks the focus, the main colour the outcome,", " in its letters and its line, never a fill: two things in a drawing at most."],
      [
        "Tags name the tool",
        " where a step happens: Slack, Linear, Figma, Webflow, Ship Studio, GitHub. On the board they sit in the box’s bar after three dots, as a window’s title does; stacked, they are small mono capitals with a hairline border.",
      ],
      [
        "Lanes say where it happens,",
        " named down the left. From 960px wide a drawing is a board of lanes, with a key under it of what it draws. Narrower, the same boxes stack into one column, each with its full sentence, its tools named and its lines written out, so it needs no key.",
      ],
      [
        "Two kinds of line.",
        " Solid is the flow; dashed records it somewhere. Lines are muted ink, turn only at right angles and meet a box on its edge; a label sits beside its line on a paper mask, never on it.",
      ],
      ["No shadows, no big rounded corners,", " nine boxes and twelve lines at most. Every word is JetBrains Mono, as on the rest of the site."],
    ] as [string, string][],
    valuesTitle: "Values",
    /** Each value a drawing is drawn with: its token, its value, and what it is for. */
    values: [
      ["--diagram-box", `${tokens.diagram.box}px`, `A box’s height; ${tokens.diagram.tags}px more with a tag row`],
      ["--diagram-lane", `${tokens.diagram.lane}px`, "The column of lane names"],
      ["--diagram-pad", `${tokens.diagram.pad}px`, "Room above and below the tallest box in a lane"],
      ["--diagram-line", `${tokens.diagram.line}px`, "Every line, in muted ink"],
      ["--diagram-dash", tokens.diagram.dash, "A dashed line’s dash and gap: it records, rather than flows"],
      ["--diagram-arrow", `${tokens.diagram.arrow}px`, "An arrowhead’s length"],
      ["--diagram-radius", `${tokens.diagram.radius}px`, "A box’s corners"],
      ["--diagram-width", `${tokens.diagram.width}px`, "The board’s width, and where a drawing switches from stacked to lanes"],
      ["--color-muted", tokens.color.muted, "Second lines, lines and lane names"],
      ["--font-mono", tokens.font.mono, "Every word in a drawing, as everywhere on the site"],
    ] as [string, string, string][],
  },
  motion: {
    title: "Motion",
    text: `The command line types its suggestions at ${tm.typing.type}ms a letter and holds each for ${tm.typing.hold}ms; its cursor is a ${tm.cursor.width} bar that blinks every ${tm.cursor.blink}. The portrait decodes in, glitches quietly, and under the pointer lights the words around it in the site’s colours, one for each kind of word, and the word it is on in cyan. Reduced motion stops all of it: one still frame, one still suggestion.`,
  },
  bonus: {
    title: "Bonus: the Word-ASCII skill",
    text: "Turn any photo into a picture drawn with your own words, like the portrait on the home page: your name, your headline, your skills and the companies you’ve worked with. It’s a free skill for Claude and Claude Code.",
    link: "Get the Word-ASCII skill",
  },
};
