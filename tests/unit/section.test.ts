import { describe, expect, it } from "vitest";
import { sectionHere } from "@/lib/section";

describe("sectionHere", () => {
  it("names the section when the link is to the address the page is already at", () => {
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/#work" })).toBe("work");
  });

  it("names the page's top, the empty name as # is in HTML, when the link is to the very page you're on", () => {
    // The owner typed home page on the home page and nothing happened: Next.js ignores these too.
    expect(sectionHere("/", { href: "https://tasos.outboxed.net/" })).toBe("");
    expect(sectionHere("/cv/", { href: "https://tasos.outboxed.net/cv/" })).toBe("");
    expect(sectionHere("/work/voy/", { href: "https://tasos.outboxed.net/work/voy/" })).toBe("");
  });

  it("leaves every other link to Next.js, which handles them", () => {
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/" })).toBeNull();
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/cv/#work" })).toBeNull();
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/?view=list#work" })).toBeNull();
    expect(sectionHere("/cv/", { href: "https://tasos.outboxed.net/" })).toBeNull();
    // From the work to the top of the same page is a new address: Next.js moves for it.
    expect(sectionHere("/", { href: "https://tasos.outboxed.net/#work" })).toBeNull();
    expect(sectionHere("https://example.com/#work", { href: "https://tasos.outboxed.net/#work" })).toBeNull();
  });
});
