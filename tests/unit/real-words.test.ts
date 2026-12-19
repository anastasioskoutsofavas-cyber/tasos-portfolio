import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { REAL_WORDS } from "@/content/real-words";
import { KNOWN, SLIP_TERMS } from "@/lib/ask";
import { alike, slipped } from "@/lib/ask-now";

const DICT = "/usr/share/dict/words";
/**
 * The dictionary the list was made from: macOS's copy of Webster's Second (1934), 235,976 words. Another system's
 * dictionary would make another list, so the test runs only beside this one (GitHub's Linux machines skip it).
 */
const DICT_SHA256 = "be41ad97963bf8dabedd5871d5d691596175269d540956b0f9965a885c2bbab9";
const SAME_DICT = existsSync(DICT) && createHash("sha256").update(readFileSync(DICT)).digest("hex") === DICT_SHA256;
const FILE = fileURLToPath(new URL("../../src/content/real-words.ts", import.meta.url));

/** ROT13: each letter moved 13 places along the alphabet, so the same step encodes and decodes. */
const rot13 = (w: string) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));

/**
 * Rude words on the list, here in ROT13: real words all the same, so a slip can't read them as a site word ("cevpx"
 * isn't "price"). The list stores them in ROT13 too, so they don't show in plain text there or in the page's code.
 */
const RUDE = ["juber", "fyhg", "cevpx", "cevpxvat", "ohttre"].map(rot13);

/**
 * Words the 1934 dictionary lacks that visitors type, spelled right: any of them within a slip of a word the terminal
 * knows joins the list ("photoshoot" isn't "photoshop").
 */
const MODERN =
  "photoshoot photoshoots website websites online offline email emails inbox blog blogs blogger vlog app apps startup startups smartphone laptop laptops podcast podcasts selfie selfies emoji emojis meme memes wifi username login logout signup upload uploads download downloads webinar ebook ecommerce fintech devops backend frontend fullstack timeline timelines workflow workflows dropdown checkbox chatbot chatbots".split(" ");

/**
 * Every word spelled right that the terminal would otherwise read as a slip for one it knows: the dictionary's words
 * in lower case (not its names: "helios" is HeliosX) and the modern words above. A word that is a known word with an
 * ending stays out: it reads as that word ("closed" is "close"). The dictionary has no plurals: a word's plural joins
 * when it would read as a slip for a plural ("changes" isn't "charges"), never for a word that isn't one ("helios",
 * though "helio" is a word, is HeliosX).
 */
function slipping(): string[] {
  const terms = new Map<string, string[]>();
  for (const t of SLIP_TERMS) if (t.length >= 5) terms.set(`${t[0]}${t.length}`, [...(terms.get(`${t[0]}${t.length}`) ?? []), t]);
  const listed = readFileSync(DICT, "utf8").split("\n").map((w) => w.trim()).filter((w) => /^[a-z]{4,}$/.test(w));
  const words = new Set([...listed, ...MODERN].filter((w) => w.length >= 4));
  const near = (w: string) => [-2, -1, 0, 1, 2].flatMap((d) => terms.get(`${w[0]}${w.length + d}`) ?? []);
  const found = new Set<string>();
  for (const w of words) {
    if (!KNOWN.has(w) && near(w).some((t) => !alike(w, t) && !w.startsWith(t) && slipped(w, t))) found.add(w);
    const plural = `${w}s`;
    if (words.has(plural) || KNOWN.has(plural)) continue;
    if (near(plural).some((t) => t.endsWith("s") && !alike(plural, t) && !plural.startsWith(t) && slipped(plural, t))) found.add(plural);
  }
  return [...found].sort();
}

/**
 * The list as src/content/real-words.ts holds it: its words in lines of about a hundred characters, and its rude ones
 * apart, in ROT13, turned back into words as the list loads.
 */
function render(words: string[]): string {
  const lines: string[] = [];
  for (const w of words.filter((w) => !RUDE.includes(w))) {
    if (lines.length && lines[lines.length - 1].length + w.length < 100) lines[lines.length - 1] += ` ${w}`;
    else lines.push(w);
  }
  return `/**
 * Words spelled right that the terminal would otherwise read as a slip for one it knows: "spring" isn't "spying",
 * "contrast" isn't "contract", "abort" isn't "about". Every word of the system dictionary (and a few it's too old to
 * hold) within a slip of a word the answers, the places or the one-word commands hold. Generated, never edited by
 * hand: when the phrases change, run
 * UPDATE_REAL_WORDS=1 npx vitest run tests/unit/real-words.test.ts
 */
const SPELLED = \`
${lines.join("\n")}
\`
  .trim()
  .split(/\\s+/);

/** Rude words that are real words all the same, in ROT13, so they don't show in plain text here or in the page's code. */
const ROT13: readonly string[] = [${words.filter((w) => RUDE.includes(w)).map((w) => `"${rot13(w)}"`).join(", ")}];

/** ROT13: each letter moved 13 places along the alphabet, so the same step encodes and decodes. */
const rot13 = (w: string) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));

export const REAL_WORDS: readonly string[] = [...SPELLED, ...ROT13.map(rot13)];
`;
}

describe("the words spelled right", () => {
  it("keeps its rude words out of plain sight: stored in ROT13, still read as words", () => {
    const text = readFileSync(FILE, "utf8");
    for (const w of RUDE) {
      expect(new RegExp(`\\b${w}\\b`).test(text), `${rot13(w)} shows in plain text`).toBe(false);
      expect(REAL_WORDS.includes(w), `${rot13(w)} is off the list`).toBe(true);
    }
  });

  it.skipIf(!SAME_DICT)("holds every dictionary word that would read as a slip, and only those", { timeout: 60_000 }, () => {
    const want = slipping();
    if (process.env.UPDATE_REAL_WORDS) writeFileSync(FILE, render(want));
    const have = new Set(REAL_WORDS);
    const missing = want.filter((w) => !have.has(w));
    const extra = REAL_WORDS.filter((w) => !want.includes(w));
    expect({ missing: missing.slice(0, 20), extra: extra.slice(0, 20), counts: [missing.length, extra.length] }, "run UPDATE_REAL_WORDS=1 npx vitest run tests/unit/real-words.test.ts").toEqual({ missing: [], extra: [], counts: [0, 0] });
  });
});
