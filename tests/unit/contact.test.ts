import { describe, expect, it } from "vitest";
import { ASK, STEPS, TOPICS, answerStep, answered, backStep, checkStep, draftFrom, startFlow, subjectFor } from "@/lib/contact";
import { findLeaks } from "../../scripts/check-out-lib.mjs";

describe("the terminal's questions", () => {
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

describe("the terminal asks one question at a time", () => {
  it("starts at what it's about, or past whatever it was handed", () => {
    expect(startFlow().step).toBe("topic");
    // A question the terminal couldn't answer is already the message: it asks the name next.
    const handed = startFlow({ topic: "question", message: "Do you mentor juniors?" });
    expect(handed.step).toBe("name");
    expect(handed.draft.message).toBe("Do you mentor juniors?");
  });

  it("moves on with a good answer and stays, saying what's wrong, with one that won't do", () => {
    let f = answerStep(startFlow(), { topic: "project" });
    expect([f.step, f.error]).toEqual(["message", null]);
    f = answerStep(f, { message: "   " });
    expect([f.step, f.error]).toEqual(["message", "Write your message."]);
    f = answerStep(f, { message: "A design system for a bank." });
    f = answerStep(f, { name: "Jane" });
    f = answerStep(f, { email: "jane@example" });
    expect([f.step, f.error]).toEqual(["email", "Write your full email address, so I can reply."]);
    f = answerStep(f, { email: "jane@example.org" });
    expect([f.step, f.error]).toEqual(["review", null]);
    expect(f.draft).toEqual({ topic: "project", other: "", message: "A design system for a bank.", name: "Jane", email: "jane@example.org" });
  });

  it("goes back a step, keeping the answers, and out from the first", () => {
    const f = answerStep(answerStep(startFlow(), { topic: "role" }), { message: "Hello" });
    expect(backStep(f)).toMatchObject({ step: "message", error: null, draft: { topic: "role", message: "Hello" } });
    expect(backStep(startFlow())).toBeNull();
  });

  it("asks in four questions, and keeps each answer above the next, as Claude Code keeps what you answered", () => {
    expect(ASK).toEqual({
      topic: "What’s it about?",
      message: "What would you like to say?",
      name: "What’s your name?",
      email: "And your email, so I can reply?",
    });
    expect(answered(startFlow())).toEqual([]);
    let f = answerStep(startFlow(), { topic: "other", other: "A talk" });
    f = answerStep(f, { message: "At a meetup.\nIn May." });
    expect(answered(f)).toEqual([
      ["What’s it about?", "Something else: A talk"],
      ["What would you like to say?", "At a meetup.\nIn May."],
    ]);
    f = answerStep(answerStep(f, { name: " Ada " }), { email: "ada@lovelace.dev" });
    expect(answered(f).map(([, a]) => a)).toEqual(["Something else: A talk", "At a meetup.\nIn May.", "Ada", "ada@lovelace.dev"]);
  });
});
