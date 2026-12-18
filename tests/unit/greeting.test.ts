import { describe, expect, it } from "vitest";
import { GREETING_SCRIPT, GREETING_WORDS, greetingFor } from "@/lib/greeting";

describe("the greeting", () => {
  it("greets by the visitor's own hour: morning, afternoon, evening, and hello through the night", () => {
    expect([0, 4, 5, 11, 12, 17, 18, 22, 23].map(greetingFor)).toEqual([
      "Hello!",
      "Hello!",
      "Good morning!",
      "Good morning!",
      "Good afternoon!",
      "Good afternoon!",
      "Good evening!",
      "Good evening!",
      "Hello!",
    ]);
  });

  class At {
    constructor(private hour: number) {}
    getHours() {
      return this.hour;
    }
  }
  const run = (hour: number, words: { textContent: string } | null) => {
    const document = { querySelector: (s: string) => (s === `[${GREETING_WORDS}]` ? words : null) };
    const FixedDate = function () {
      return new At(hour);
    };
    new Function("document", "Date", GREETING_SCRIPT)(document, FixedDate);
  };

  it("is set before the page is first drawn by a script after the window, which greets exactly as the page does", () => {
    for (const hour of [2, 9, 15, 20]) {
      const words = { textContent: "Hello!" };
      run(hour, words);
      expect(words.textContent, `${hour}:00`).toBe(greetingFor(hour));
    }
  });

  it("leaves a page without the greeting as it is", () => {
    expect(() => run(9, null)).not.toThrow();
  });
});
