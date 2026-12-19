/**
 * Round 2's fresh exam, kept: the questions sealed (round-2-seal.ts) before the training they were held out from, and
 * their labels sealed before the one scoring run. That run, at 0503f00, got 178 of 275 right in set a (a recruiter's
 * questions), 230 of 325 in b (a visitor's) and 164 of 240 in c (other languages, greetings, follow-ups and long
 * questions). From here the terminal may only do better on them. Round 3 trained it on them: now every line is right,
 * by its label or by a ruling (round-2-rulings.ts) that its label disagrees with a question the terminal was already
 * trained on, counted apart.
 */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { outcome, right } from "./exam/outcome";
import { RULINGS } from "./exam/round-2-rulings";
import { FRESH, LABELLED } from "./exam/round-2-seal";

const SCORED = { a: 178, b: 230, c: 164 } as const;
const RULED = new Map(RULINGS.map(([set, q, expected]) => [`${set} ${q}`, expected]));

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

    it(`set ${set} is all right now, by its labels or the rulings`, () => {
      const wrong = rows(labels)
        .map((r) => ({ q: r.q, expected: RULED.get(`${set} ${r.q}`) ?? r.expected!, got: outcome(r.q) }))
        .filter((r) => !right(r.got, r.expected));
      expect(wrong).toEqual([]);
    });
  }

  it("rules each line once, and only lines in the sets, each ruling keeping its label's answers", () => {
    const keys = RULINGS.map(([set, q]) => `${set} ${q}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const [set, q, expected, , why] of RULINGS) {
      const label = rows(file(`heldout-${set}.labels.jsonl`)).find((r) => r.q === q);
      expect(label, q).toBeDefined();
      expect(expected.split("|"), q).toEqual(expect.arrayContaining(label!.expected!.split("|")));
      expect(why.length, q).toBeGreaterThan(10);
    }
  });

  it("says what each ruling rests on: 4 the same trained question, 22 a near one, 1 the CV, 3 judgment", () => {
    const count = (basis: string) => RULINGS.filter((r) => r[3] === basis).length;
    expect([count("same"), count("near"), count("cv"), count("judgment")]).toEqual([4, 22, 1, 3]);
  });
});
