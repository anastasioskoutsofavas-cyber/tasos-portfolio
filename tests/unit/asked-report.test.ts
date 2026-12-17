import { describe, expect, it } from "vitest";
import { report } from "../../scripts/asked-report-lib.mjs";

const lines = [
  { date: "2027-01-02", q: "Do you need sponsorship?", a: "none" },
  { date: "2027-01-03", q: "what is your process?", a: "process" },
  { date: "2027-01-04", q: "do you need  sponsorship", a: "none" },
  { date: "2027-01-05", q: "voy", a: "go:/work/voy/" },
  { date: "2027-01-06", q: "What is your process", a: "process" },
  { date: "2027-01-07", q: "what's the weather?", a: "none" },
].map((l) => JSON.stringify(l));

describe("the question log's report", () => {
  it("puts what got no answer first, most asked first, the same question counted once however it was typed", () => {
    const text: string = report(lines);
    const none = text.indexOf("No answer");
    const answered = text.indexOf("Answered");
    expect(none).toBeGreaterThanOrEqual(0);
    expect(answered).toBeGreaterThan(none);
    const unanswered = text.slice(none, answered);
    expect(unanswered.indexOf("2 × do you need sponsorship")).toBeGreaterThanOrEqual(0);
    expect(unanswered.indexOf("2 × do you need sponsorship")).toBeLessThan(unanswered.indexOf("1 × what's the weather"));
    expect(text.slice(answered)).toMatch(/process[^\n]*\n\s+2 × what is your process/);
    expect(text).toContain("6 questions, 2027-01-02 to 2027-01-07");
  });

  it("skips a line it can't read, and says so", () => {
    expect(report([...lines, "not json"])).toContain("1 line could not be read");
  });
});
