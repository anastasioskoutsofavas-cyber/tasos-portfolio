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
/** The text and background pairs the site uses. */
export const textPairs = [
  { name: "Ink on paper", fg: c.ink, bg: c.paper },
  { name: "Blue on paper", fg: c.blue, bg: c.paper },
  { name: "Paper on blue", fg: c.paper, bg: c.blue },
  { name: "White on blue", fg: c.white, bg: c.blue },
  { name: "Muted on paper", fg: c.muted, bg: c.paper },
  { name: "Muted on white", fg: c.muted, bg: c.white },
  { name: "Muted on a person's grey", fg: c.muted, bg: over(c.ink, 0.05, c.paper) },
  { name: "Muted on the focus blue", fg: c.muted, bg: over(c.blue, 0.05, c.paper) },
  { name: "Ink on mint", fg: c.ink, bg: c.mint },
];
