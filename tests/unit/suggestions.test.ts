import { describe, expect, it } from "vitest";
import { tokens } from "@/tokens/tokens";
import { ask } from "@/lib/ask";
import { NUDGE, SUGGESTIONS, suggestionsInOrder } from "@/content/suggestions";

describe("what the prompt types by itself", () => {
  it("starts with the work, then the rest in a new order each visit, each one once", () => {
    const seq = [0.9, 0.1, 0.5, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6, 0.05];
    let i = 0;
    const order = suggestionsInOrder(() => seq[i++ % seq.length]);
    expect(order[0]).toBe("view the work");
    expect([...order].sort()).toEqual([...SUGGESTIONS].sort());
    expect(order).not.toEqual(SUGGESTIONS);
    expect(SUGGESTIONS.length).toBeGreaterThanOrEqual(8);
  });

  it("only suggests what the terminal can answer", () => {
    for (const s of SUGGESTIONS) expect(ask(s).kind, s).not.toBe("none");
  });
});

describe("the nudge", () => {
  it("comes once the cursor has blinked about forty times, as it says", () => {
    const blink = parseFloat(tokens.terminal.cursor.blink) * 1000;
    const blinks = Math.round(NUDGE.after / blink);
    expect(blinks).toBeGreaterThanOrEqual(35);
    expect(blinks).toBeLessThanOrEqual(45);
    expect(NUDGE.text).toContain("blinked about forty times");
  });

  it("asks how the visitor's day is going, and has a written reply for each of its three answers", () => {
    expect(NUDGE.text).toMatch(/How’s your day going\?$/);
    const replies = NUDGE.days.map(([label, word]) => {
      const r = ask(word);
      return `${label}: ${r.kind === "answer" ? r.entry.id : r.kind}`;
    });
    expect(replies).toEqual(["Good: day-good", "Busy: day-busy", "Just looking: day-browsing"]);
  });
});
