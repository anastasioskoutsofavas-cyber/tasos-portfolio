import { tokens } from "./tokens";

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

/** WCAG 2 contrast ratio between two #rrggbb colours. */
export function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
/** `top` at `alpha` over `bottom`, both #rrggbb: what a tint looks like on the page. */
export function over(top: string, alpha: number, bottom: string): string {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [rgb(top), rgb(bottom)];
  return `#${a.map((v, i) => hex(v * alpha + b[i] * (1 - alpha))).join("")}`;
}

const c = tokens.color;
const d = tokens.dark;
/** The text and background pairs the site uses, in light mode and in dark, on the window and on the dark pane. */
export const textPairs = [
  { mode: "light", name: "Text on the window", fg: c.ink, bg: c.paper },
  { mode: "light", name: "Grey on the window", fg: c.muted, bg: c.paper },
  { mode: "light", name: "Action on the window", fg: c.action, bg: c.paper },
  { mode: "light", name: "Text on the pane", fg: c["editor-text"], bg: c.editor },
  { mode: "light", name: "Grey on the pane", fg: c["editor-gutter"], bg: c.editor },
  { mode: "light", name: "Action on the pane", fg: d.action, bg: c.editor },
  { mode: "light", name: "Grey on a person's box", fg: c.muted, bg: over(c.ink, 0.05, c.paper) },
  { mode: "light", name: "Grey on the focus box", fg: c.muted, bg: over(c.blue, 0.05, c.paper) },
  { mode: "light", name: "Action on a CV card", fg: c.action, bg: over(c.blue, 0.04, c.paper) },
  { mode: "dark", name: "Text on the window", fg: d.ink, bg: d.paper },
  { mode: "dark", name: "Grey on the window", fg: d.muted, bg: d.paper },
  { mode: "dark", name: "Action on the window", fg: d.action, bg: d.paper },
  { mode: "dark", name: "Text on the pane", fg: c["editor-text"], bg: d.editor },
  { mode: "dark", name: "Grey on the pane", fg: c["editor-gutter"], bg: d.editor },
  { mode: "dark", name: "Action on the pane", fg: d.action, bg: d.editor },
  { mode: "dark", name: "Grey on a person's box", fg: d.muted, bg: over(d.ink, 0.06, d.paper) },
  { mode: "dark", name: "Action on a CV card", fg: d.action, bg: over(d.blue, 0.04, d.paper) },
] as const;
