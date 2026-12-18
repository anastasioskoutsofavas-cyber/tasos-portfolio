import { describe, expect, it } from "vitest";
import { misses } from "./exam/outcome";
import { TRAIN } from "./exam/questions";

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
});
