import { describe, expect, it } from "vitest";
import { letter, optionForKey, toneColor } from "@/components/term/tone";

describe("Claude Code's parts", () => {
  it("letters options A, B, C…", () => {
    expect([0, 1, 2, 25].map(letter)).toEqual(["A", "B", "C", "Z"]);
  });

  it("picks an option by its letter, either case, or by its number, as Claude Code's questions do", () => {
    expect(optionForKey("b", 4)).toBe(1);
    expect(optionForKey("B", 4)).toBe(1);
    expect(optionForKey("1", 4)).toBe(0);
    expect(optionForKey("4", 4)).toBe(3);
    for (const k of ["e", "5", "0", "Enter", " ", "ArrowDown"]) expect(optionForKey(k, 4), k).toBe(-1);
  });

  it("colours a tone from the tokens: Claude Code's colours, the grey, the action colour or the text", () => {
    expect(toneColor("green")).toBe("var(--ansi-green)");
    expect(toneColor("pink")).toBe("var(--ansi-pink)");
    expect(toneColor("muted")).toBe("var(--color-muted)");
    expect(toneColor("action")).toBe("var(--color-action)");
    expect(toneColor("ink")).toBe("var(--color-ink)");
  });
});
