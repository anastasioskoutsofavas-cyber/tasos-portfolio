import type { Tokens } from "@/tokens/tokens";

/** A colour a part can take: one of Claude Code's colours, the grey, the action colour, or the text's own. */
export type Tone = keyof Tokens["ansi"] | "muted" | "action" | "ink";

/** The custom property a tone is drawn in. Every value comes from the tokens, through their CSS properties. */
export function toneColor(tone: Tone): string {
  return tone === "muted" || tone === "action" || tone === "ink" ? `var(--color-${tone})` : `var(--ansi-${tone})`;
}

/** The letter an option is shown with: A, B, C… */
export function letter(i: number): string {
  return String.fromCharCode(65 + i);
}

/** The option a key picks, by its letter (either case) or its number from 1; -1 when the key picks none. */
export function optionForKey(key: string, count: number): number {
  if (key.length !== 1) return -1;
  const n = /[1-9]/.test(key) ? Number(key) - 1 : key.toUpperCase().charCodeAt(0) - 65;
  return n >= 0 && n < count ? n : -1;
}
