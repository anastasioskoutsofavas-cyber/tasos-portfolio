import { describe, expect, it } from "vitest";
import { ask } from "@/lib/ask";
import { asked, LIVE_HOST, scrub } from "@/lib/asked";
import { knowledge } from "@/content/knowledge";

// The line the terminal sends to the question log (public/api/asked-lib.php) for each question typed at its prompt.
const line = (q: string, host = LIVE_HOST) => asked(q, ask(q), host);

describe("the question log's line", () => {
  it("is sent only from the live site: never from a preview, a test or a copy", () => {
    for (const host of ["localhost", "127.0.0.1", "tasos.outboxed.net.example", ""]) expect(line("what is your process?", host), host).toBeNull();
    expect(line("what is your process?")).toEqual({ q: "what is your process?", a: "process" });
  });

  it("names the answer it got: a written answer by its name, a page by its path, a link out by its site, a command, or none", () => {
    const a = (q: string) => line(q)?.a;
    expect(a("what is your process?")).toBe("process");
    expect(a("voy")).toBe("go:/work/voy/");
    expect(a("linkedin")).toBe("out:linkedin.com");
    expect(a("cv")).toBe("cmd:cv");
    // Printed in the terminal, a page is named as when it opened, so the report reads as before.
    expect(a("show me voy")).toBe("go:/work/voy/");
    expect(a("open voy")).toBe("go:/work/voy/");
    for (const q of ["work", "ls", "open the work"]) expect(a(q), q).toBe("cmd:work");
    expect(a("open the cv")).toBe("cmd:cv");
    // About prints the CV, so the report names it the CV.
    for (const q of ["about", "open about"]) expect(a(q), q).toBe("cmd:cv");
    expect(a("metal tech")).toBe("go:/work/metaltech/");
    expect(a("join")).toBe("join");
    for (const q of ["style guide", "open the style guide"]) expect(a(q), q).toBe("go:/design-system/");
    for (const q of ["word ascii", "open word ascii"]) expect(a(q), q).toBe("go:/word-ascii/");
    expect(a("message")).toBe("cmd:contact");
    expect(a("what is the capital of peru?")).toBe("none");
    // The server takes no other kind of name (asked-lib.php's ASKED_ANSWER).
    for (const q of ["hi", "voy", "open voy", "linkedin", "clear", "ls", "cv", "about", "metal tech", "join", "style guide", "word ascii", "what is your process?", "what is the capital of peru?"])
      expect(a(q), q).toMatch(/^(?:none|[a-z0-9-]{1,40}|cmd:[a-z]{1,12}|go:\/[a-z0-9\/#._-]{0,80}|out:[a-z0-9.-]{1,60})$/);
  });

  it("can name every written answer in a way the server takes", () => {
    for (const e of knowledge) expect(e.id).toMatch(/^[a-z0-9-]{1,40}$/);
  });

  it("takes out email addresses, phone numbers and links, and keeps the rest of the question", () => {
    expect(scrub("I'm at ada@lovelace.invalid, call +44 20 7946 0000 or see https://example.org/x?y=1 or www.example.org/a"))
      .toBe("I'm at [email], call [number] or see [link] or [link]");
    expect(line("can you email me at ada@lovelace.invalid?")?.q).toBe("can you email me at [email]?");
  });

  it("keeps a year or a count, which are part of a question", () => {
    expect(scrub("what did you do in 2014, across 3 teams?")).toBe("what did you do in 2014, across 3 teams?");
  });

  it("is one line of at most 300 characters", () => {
    expect(scrub("  what\n\nis   your\tprocess?  ")).toBe("what is your process?");
    expect(scrub("a".repeat(1000))).toHaveLength(300);
    expect(line("   ")).toBeNull();
  });
});
