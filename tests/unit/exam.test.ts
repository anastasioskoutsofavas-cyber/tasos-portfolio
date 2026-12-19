import { describe, expect, it } from "vitest";
import { misses } from "./exam/outcome";
import { TRAIN } from "./exam/questions";
import { ROUND_1_DEV, ROUND_1_SEALED } from "./exam/round-1";

/** Every question the terminal is trained on: the training exam, and round 1's held-out exam, trained on from round 2. */
const TRAINED = [...TRAIN, ...ROUND_1_DEV, ...ROUND_1_SEALED];

// The Terminal's exam (tests/unit/exam/): what visitors type, each with the answer it should get. The terminal has no
// AI: what it knows was written ahead of time, and this is how that writing is checked.
describe("the Terminal's exam", () => {
  it("asks each question once", () => {
    const seen = TRAINED.map(([q]) => q.toLowerCase());
    expect(seen.filter((q, i) => seen.indexOf(q) !== i)).toEqual([]);
  });

  it("passes every question it was trained on", () => {
    const missed = misses(TRAINED);
    expect(missed, `${missed.length} of ${TRAINED.length} missed`).toEqual([]);
  });
});
