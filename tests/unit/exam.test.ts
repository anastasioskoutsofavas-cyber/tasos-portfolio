import { describe, expect, it } from "vitest";
import { HELD_OUT_DEV, HELD_OUT_SEALED } from "./exam/held-out";
import { misses, outcome, right } from "./exam/outcome";
import { TRAIN, type Expected } from "./exam/questions";

/** How many of a held-out half the terminal answers as labelled, answers otherwise, or has no answer for. */
function score(half: readonly (readonly [string, Expected])[]) {
  const got = half.map(([q, e]) => [outcome(q), e] as const);
  const ok = got.filter(([g, e]) => right(g, e)).length;
  const none = got.filter(([g, e]) => !right(g, e) && g === "none").length;
  return { right: ok, wrong: half.length - ok - none, none };
}

// The Terminal's exam (tests/unit/exam/): what visitors type, each with the answer it should get. The terminal has no
// AI: what it knows was written ahead of time, and this is how that writing is checked.
describe("the Terminal's exam", () => {
  it("asks each question once", () => {
    const seen = TRAIN.map(([q]) => q.toLowerCase());
    expect(seen.filter((q, i) => seen.indexOf(q) !== i)).toEqual([]);
  });

  it("passes every question it was trained on", () => {
    const missed = misses(TRAIN);
    expect(missed, `${missed.length} of ${TRAIN.length} missed`).toEqual([]);
  });

  // The held-out halves (tests/unit/exam/held-out.ts): questions the training never saw. Each gate sits just under what
  // its half scored, so a later change can't quietly lose what the training won. The plan aimed at 85% right and 3%
  // wrong; the sealed half's first run fell short of both (229 right, 81 wrong), and that is reported, not trained away.
  // It ran once more, for its counts alone, after the review's fixes, which were made without it.
  it("answers the held-out dev half at least as it scored after the training: 308 right and 29 wrong of 338", () => {
    const s = score(HELD_OUT_DEV);
    expect(HELD_OUT_DEV).toHaveLength(338);
    expect(s.right, JSON.stringify(s)).toBeGreaterThanOrEqual(307);
    expect(s.wrong, JSON.stringify(s)).toBeLessThanOrEqual(30);
  });

  it("answers the sealed half at least as it scored after the review's fixes: 231 right and 77 wrong of 339", () => {
    const s = score(HELD_OUT_SEALED);
    expect(HELD_OUT_SEALED).toHaveLength(339);
    expect(s.right, JSON.stringify(s)).toBeGreaterThanOrEqual(230);
    expect(s.wrong, JSON.stringify(s)).toBeLessThanOrEqual(78);
  });
});
