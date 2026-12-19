/**
 * Round 3's fresh exam, kept: the questions sealed (round-3-seal.ts) before the training they were held out from, and
 * their labels sealed before the one scoring run. That run, at 56ef43f (the matcher as deployed in deploy 46), got
 * 226 of 318 right in set a (a recruiter's questions), 218 of 298 in b (a visitor's) and 208 of 303 in c (other
 * languages, greetings, follow-ups and long questions). From here the terminal may only do better on them.
 */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { outcome, right } from "./exam/outcome";
import { FRESH, LABELLED } from "./exam/round-3-seal";

const SCORED = { a: 226, b: 218, c: 208 } as const;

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

    it(`set ${set} gets at least the ${SCORED[set]} right that the sealed run did`, () => {
      const got = rows(labels).filter((r) => right(outcome(r.q), r.expected!)).length;
      expect(got).toBeGreaterThanOrEqual(SCORED[set]);
    });
  }
});
