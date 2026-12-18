import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { ask } from "@/lib/ask";
import { askNow } from "@/lib/ask-now";
import { HELD_OUT_DEV, HELD_OUT_SEALED } from "./exam/held-out";
import { TRAIN } from "./exam/questions";

// What the terminal knows before its written answers have loaded (src/lib/ask-now.ts): what the page alone can tell.
describe("the terminal's first stage, before the written answers load", () => {
  it("knows a command, a page, a printout, the message line and a link out at once, as the whole matcher does", () => {
    for (const q of [
      "help", "clear", "home", "cd ~", "open the cv", "go to the work", "cv", "work", "ls", "about", "message", "?",
      "linkedin", "github", "open linkedin", "voy", "trainline", "cd voy", "show me the cv", "where's the work?",
      "open the style guide", "how do I get in touch?",
    ]) {
      const now = askNow(q);
      expect(now, q).toBeDefined();
      expect(now, q).toEqual(ask(q));
    }
  });

  it("leaves every written answer, and every slip it can't judge without them, to the second stage", () => {
    for (const q of [
      "who are you?", "hello", "what's your day rate?", "trainline?", "γεια σου", "claer", "🔥", "!!!",
      "this site is amazing, are you available?", "", "   ",
    ])
      expect(askNow(q), JSON.stringify(q)).toBeUndefined();
  });

  it("never answers otherwise than the whole matcher would, over every question in the exam", () => {
    const lines = [...TRAIN, ...HELD_OUT_DEV, ...HELD_OUT_SEALED].map(([q]) => q);
    const known = lines.filter((q) => askNow(q) !== undefined);
    const differ = known.filter((q) => !isDeepStrictEqual(askNow(q), ask(q)));
    expect(differ).toEqual([]);
    // It knows a real share of them at once: the commands, pages and links visitors type.
    expect(known.length).toBeGreaterThan(50);
  });

  it("returns quickly for a long line or one of punctuation", () => {
    const start = performance.now();
    for (const q of ["x".repeat(500), "?!.,;:".repeat(80), "a ".repeat(250)]) askNow(q);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
