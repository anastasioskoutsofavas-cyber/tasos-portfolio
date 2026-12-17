import { describe, expect, it } from "vitest";
import { STEPS, TOPICS, checkStep, draftFrom, subjectFor } from "@/lib/contact";
import { findLeaks } from "../../scripts/check-out-lib.mjs";

describe("the footer's questions", () => {
  it("asks what it's about with lettered options, the last one taking the visitor's own words", () => {
    expect(TOPICS.map((t) => [t.letter, t.key])).toEqual([
      ["A", "role"],
      ["B", "project"],
      ["C", "question"],
      ["D", "other"],
    ]);
    expect(TOPICS.at(-1)!.own).toBe(true);
    expect(STEPS).toEqual(["topic", "message", "name", "email", "review"]);
  });

  it("puts only a fixed subject in the mail, whatever the visitor wrote", () => {
    expect(subjectFor("role")).toBe("Portfolio: a role");
    expect(subjectFor("other")).toBe("Portfolio: something else");
    expect(TOPICS.map((t) => subjectFor(t.key)).every((s) => /^Portfolio: [a-z ]+$/.test(s))).toBe(true);
  });

  it("checks each answer before moving on, in words a visitor can act on", () => {
    const empty = draftFrom({});
    expect(checkStep("topic", empty)).toBe("Choose what it’s about.");
    expect(checkStep("topic", { ...empty, topic: "role" })).toBeNull();
    expect(checkStep("topic", { ...empty, topic: "other", other: " " })).toBe("Say in a few words what it’s about.");
    expect(checkStep("topic", { ...empty, topic: "other", other: "A talk" })).toBeNull();
    expect(checkStep("message", { ...empty, message: "  " })).toBe("Write your message.");
    expect(checkStep("message", { ...empty, message: "x".repeat(5001) })).toBe("Keep it under 5,000 characters.");
    expect(checkStep("name", { ...empty, name: "" })).toBe("Write your name.");
    expect(checkStep("email", { ...empty, email: "tasos" })).toBe("Write your full email address, so I can reply.");
    expect(checkStep("email", { ...empty, email: "a@b.co\nBcc: x@y.z" })).not.toBeNull();
    expect(checkStep("email", { ...empty, email: " ada@lovelace.dev " })).toBeNull();
    expect(checkStep("review", { ...empty, topic: "role", message: "Hi", name: "Ada", email: "ada@lovelace.dev" })).toBeNull();
  });

  it("starts from the terminal's question when the terminal has no written answer", () => {
    expect(draftFrom({ topic: "question", message: "Do you mentor?" })).toMatchObject({ topic: "question", message: "Do you mentor?", name: "", email: "" });
  });

  it("writes no address into the page: none of its words is one the build check would catch", () => {
    // The build fails on any address in a page, so the errors give no example address.
    const empty = draftFrom({});
    const words = STEPS.map((step) => checkStep(step, empty) ?? "").join(" ") + TOPICS.map((t) => t.label).join(" ");
    expect(findLeaks(words)).toEqual([]);
  });
});
