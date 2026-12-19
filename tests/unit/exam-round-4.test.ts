/**
 * Round 4's fresh exam, kept: the questions sealed (round-4-seal.ts) before the training they were held out from, and
 * their labels sealed before the one scoring run. That run, at b86d5dc (the matcher as deployed in deploy 49), got
 * 213 of 295 right in set a (a recruiter's questions), 230 of 292 in b (a visitor's) and 243 of 295 in c (other
 * languages, greetings, follow-ups and long questions).
 *
 * The number the seal put first, a's and b's lines that weren't among the questions known before, was 322 of 462
 * (69.7%; round 3's 65.7%). That is under the 71.7% the seal set, so as it decided, the rounds of training stop
 * here. From here the terminal may only do better on these questions.
 */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { outcome, right } from "./exam/outcome";
import { FRESH, LABELLED } from "./exam/round-4-seal";

const SCORED = { a: 213, b: 230, c: 243 } as const;

const file = (name: string) => readFileSync(new URL(`./exam/round-4/${name}`, import.meta.url));
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const rows = (bytes: Buffer): { q: string; expected?: string }[] =>
  bytes
    .toString("utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

describe("round 4's fresh exam", () => {
  for (const set of ["a", "b", "c"] as const) {
    const questions = file(`heldout-${set}.jsonl`);
    const labels = file(`heldout-${set}.labels.jsonl`);

    it(`set ${set} is the sealed questions, with the labels sealed before the run`, () => {
      expect(sha(questions)).toBe(FRESH[set].sha256);
      expect(sha(labels)).toBe(LABELLED[set].sha256);
      expect(rows(questions)).toHaveLength(FRESH[set].lines);
      expect(rows(labels).map((r) => r.q)).toEqual(rows(questions).map((r) => r.q));
    });

    it(`set ${set} gets at least the ${SCORED[set]} right that the sealed run did`, () => {
      const got = rows(labels).filter((r) => right(outcome(r.q), r.expected!)).length;
      expect(got).toBeGreaterThanOrEqual(SCORED[set]);
    });
  }
});
