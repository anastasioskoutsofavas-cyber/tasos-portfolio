/**
 * Round 3's fresh exam, kept: the questions sealed (round-3-seal.ts) before the training they were held out from, and
 * their labels sealed before the one scoring run. That run, at 56ef43f (the matcher as deployed in deploy 46), got
 * 226 of 318 right in set a (a recruiter's questions), 218 of 298 in b (a visitor's) and 208 of 303 in c (other
 * languages, greetings, follow-ups and long questions).
 *
 * Round 4 then trained on it: rules made on two thirds of its lines, and the third held back (by a hash of each line,
 * named in round-4-seal.ts) scored once on those rules, at a60018e, before it was trained on too. That third went from
 * 210 of 305 right to 215; the two thirds the rules were made on, from 442 of 614 to 587. After the training the
 * terminal gets 272, 257 and 276 right; from here it may only do better on them.
 */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { outcome, right } from "./exam/outcome";
import { FRESH, LABELLED } from "./exam/round-3-seal";
import { HELD_BACK } from "./exam/round-4-seal";

const SCORED = { a: 226, b: 218, c: 208 } as const;
const TRAINED = { a: 272, b: 257, c: 276 } as const;

const file = (name: string) => readFileSync(new URL(`./exam/round-3/${name}`, import.meta.url));
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const rows = (bytes: Buffer): { q: string; expected?: string }[] =>
  bytes
    .toString("utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

describe("round 3's fresh exam", () => {
  for (const set of ["a", "b", "c"] as const) {
    const questions = file(`heldout-${set}.jsonl`);
    const labels = file(`heldout-${set}.labels.jsonl`);

    it(`set ${set} is the sealed questions, with the labels sealed before the run`, () => {
      expect(sha(questions)).toBe(FRESH[set].sha256);
      expect(sha(labels)).toBe(LABELLED[set].sha256);
      expect(rows(questions)).toHaveLength(FRESH[set].lines);
      expect(rows(labels).map((r) => r.q)).toEqual(rows(questions).map((r) => r.q));
    });

    it(`set ${set} gets at least the ${TRAINED[set]} right that round 4's training did (the sealed run, ${SCORED[set]})`, () => {
      const got = rows(labels).filter((r) => right(outcome(r.q), r.expected!)).length;
      expect(got).toBeGreaterThanOrEqual(TRAINED[set]);
    });
  }

  it("holds back from round 4's rules the third its seal names: each line whose sha256 divides by 3", () => {
    const held = (["a", "b", "c"] as const)
      .flatMap((set) => rows(file(`heldout-${set}.jsonl`)).map((r) => [set, r.q] as const))
      .filter(([, q]) => parseInt(sha(Buffer.from(q, "utf8")).slice(0, 8), 16) % 3 === 0)
      .map(([set, q]) => `${set}\t${q}`)
      .sort();
    expect(held).toHaveLength(HELD_BACK.lines);
    expect(sha(Buffer.from(held.join("\n"), "utf8"))).toBe(HELD_BACK.sha256);
  });
});
