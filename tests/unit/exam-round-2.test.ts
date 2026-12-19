/**
 * Round 2's fresh exam, kept: the questions sealed (round-2-seal.ts) before the training they were held out from, and
 * their labels sealed before the one scoring run. That run, at 0503f00, got 178 of 275 right in set a (a recruiter's
 * questions), 230 of 325 in b (a visitor's) and 164 of 240 in c (other languages, greetings, follow-ups and long
 * questions). From here the terminal may only do better on them.
 */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { outcome, right } from "./exam/outcome";
import { FRESH, LABELLED } from "./exam/round-2-seal";

const SCORED = { a: 178, b: 230, c: 164 } as const;

const file = (name: string) => readFileSync(new URL(`./exam/round-2/${name}`, import.meta.url));
const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const rows = (bytes: Buffer): { q: string; expected?: string }[] =>
  bytes
    .toString("utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

describe("round 2's fresh exam", () => {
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
