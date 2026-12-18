import { describe, expect, it } from "vitest";
import { sectionHere } from "@/lib/section";

describe("sectionHere", () => {
  it("names the section when the link is to the address the page is already at", () => {
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/#work" })).toBe("work");
  });

  it("leaves every other link to Next.js, which handles them", () => {
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/" })).toBeNull();
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/cv/#work" })).toBeNull();
    expect(sectionHere("/#work", { href: "https://tasos.outboxed.net/?view=list#work" })).toBeNull();
    expect(sectionHere("/cv/", { href: "https://tasos.outboxed.net/cv/" })).toBeNull();
    expect(sectionHere("https://example.com/#work", { href: "https://tasos.outboxed.net/#work" })).toBeNull();
  });
});
