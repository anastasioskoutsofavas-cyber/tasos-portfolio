import { describe, expect, it } from "vitest";
import { THINKING, thinkingWord } from "@/content/thinking";
import { tokens } from "@/tokens/tokens";

describe("the window's thinking words", () => {
  it("are Greek-rooted verbs in -ing, UK spelling, the owner's three among them, none repeated", () => {
    expect(THINKING.length).toBeGreaterThanOrEqual(30);
    expect(new Set(THINKING).size).toBe(THINKING.length);
    for (const w of ["Metamorphosing", "Plethorising", "Atomising"]) expect(THINKING).toContain(w);
    for (const w of THINKING) {
      expect(w).toMatch(/^[A-Z][a-z]+ing$/);
      expect(w, "UK spelling").not.toMatch(/iz(ing)$/);
    }
  });

  it("are picked at random, never the same word twice in a row", () => {
    let prev = thinkingWord();
    const seen = new Set([prev]);
    for (let i = 0; i < 200; i++) {
      const next = thinkingWord(prev);
      expect(next).not.toBe(prev);
      expect(THINKING).toContain(next);
      seen.add(next);
      prev = next;
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  it("spin through glyphs the site's font can draw, growing into a star and back", () => {
    expect(tokens.claude.spinner.frames).toEqual(["·", "+", "*", "✶", "*", "+"]);
    expect(tokens.claude.spinner.interval).toBe(120);
  });
});
