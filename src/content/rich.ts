/**
 * Words kept in a content file that a page shows and the terminal prints (src/lib/printouts.ts), with what marks them:
 * a strong run, code, or a link to a page here. Plain text where nothing does.
 */
export type Rich = string | { strong: string } | { code: string } | { link: string; href: string };

/** Words with their marks, or plain words. */
export type RichText = string | readonly Rich[];

/** What they say, the marks left out. */
export function plain(text: RichText): string {
  if (typeof text === "string") return text;
  return text.map((r) => (typeof r === "string" ? r : "strong" in r ? r.strong : "code" in r ? r.code : r.link)).join("");
}

/** As a run of words: one plain string becomes a run of one. */
export const runOf = (text: RichText): readonly Rich[] => (typeof text === "string" ? [text] : text);
