import { describe, expect, it } from "vitest";
import { ask } from "@/lib/ask";
import { knowledge, TOPICS } from "@/content/knowledge";
import { WORK } from "@/content/places";
import { site } from "@/content/site";
import { workList } from "@/content/work-list";

const id = (q: string) => {
  const r = ask(q);
  return r.kind === "answer" ? r.entry.id : r.kind === "command" ? `cmd:${r.command}` : r.kind === "go" ? `go:${r.href}` : "none";
};

describe("the ask-me line's answers", () => {
  it("answers the questions people ask, from the CV, the case studies and the profile", () => {
    expect(id("did you work at Trainline?")).toBe("role-trainline");
    expect(id("What did you do at Zebra")).toBe("role-zebra");
    expect(id("tell me about the AI pipeline at Voy")).toBe("work-voy");
    expect(id("how do you build design systems?")).toBe("skill-design-systems");
    expect(id("do you know react and next.js")).toBe("skill-code");
    expect(id("do you use Claude Code?")).toBe("skill-ai");
    expect(id("are you open to work?")).toBe("availability");
    expect(id("can you do contract work")).toBe("availability");
    expect(id("how was this site built")).toBe("site");
    expect(id("tell me about the booking engine")).toBe("work-booking-engine");
    expect(id("Webflow experience?")).toBe("skill-webflow");
    expect(id("accessibility")).toBe("skill-accessibility");
    expect(id("how do you work")).toBe("process");
    expect(id("what's your education")).toBe("education");
  });

  it("forgives a typo or two", () => {
    // A bare name opens its page, slip and all; asked as a question, it's the answer.
    expect(id("trainlne")).toBe("go:/work/trainline/");
    expect(id("did you work at trainlne?")).toBe("role-trainline");
    expect(id("desing systems")).toBe("skill-design-systems");
    expect(id("availabilty")).toBe("availability");
  });

  it("runs the commands: work, cv, contact, ask and help", () => {
    expect(id("work")).toBe("cmd:work");
    expect(id("view the work")).toBe("cmd:work");
    expect(id("cv")).toBe("cmd:cv");
    expect(id("open the cv")).toBe("cmd:cv");
    expect(id("contact")).toBe("cmd:contact");
    expect(id("send me a request")).toBe("cmd:contact");
    // The owner: the terminal takes a message when asked for one in any of the usual words.
    for (const q of ["message", "send a message", "send me a message", "write to me", "email", "mail", "reach out", "let's talk", "talk to tasos", "can I message you?", "I'd like to send you a message", "how do I get in touch?"]) {
      expect(id(q), q).toBe("cmd:contact");
    }
    // The owner: "?" opens the questions for a message straight away; help is "help".
    expect(id("?")).toBe("cmd:contact");
    expect(id(" ? ")).toBe("cmd:contact");
    // The owner's own tries: a typo still finds the message, once there's no written answer; home goes home.
    expect(id("can i sedn you a message?")).toBe("cmd:contact");
    expect(id("whats your contact")).toBe("cmd:contact");
    expect(id("can you talk about voy")).toBe("role-voy");
    for (const q of ["home", "home page", "homepage", "go home", "cd ~"]) expect(id(q), q).toBe("cmd:home");
    expect(id("help")).toBe("cmd:help");
    expect(id("ask a question")).toBe("cmd:ask");
  });

  it("answers what it can't with the list of what it can, and says nothing personal", () => {
    for (const q of ["how old are you", "where do you live", "are you married", "asdfghjkl", ""]) {
      const r = ask(q);
      expect(r.kind, q).toBe("none");
      if (r.kind === "none") expect(r.topics).toEqual(TOPICS);
    }
  });

  it("talks about rates only to say they are discussed directly", () => {
    const r = ask("what is your day rate?");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") {
      expect(r.entry.id).toBe("rates");
      expect(r.entry.answer).not.toMatch(/[£$€]\s?\d|\d+\s?(k|per day|an hour)/i);
    }
  });

  it("copes with very long and odd input", () => {
    expect(() => ask("design ".repeat(80))).not.toThrow();
    expect(() => ask("?!.,;:'\"()[]{}<>")).not.toThrow();
    expect(id("DESIGN SYSTEMS!!!")).toBe("skill-design-systems");
  });

  it("holds no contact details, nothing personal and no Playwright", () => {
    const text = JSON.stringify(knowledge);
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toMatch(/\+?\d[\d\s()-]{8,}\d/);
    expect(text).not.toMatch(/playwright/i);
    expect(text).not.toMatch(/married|wife|husband|children|born in|years old/i);
  });

  it("gives every answer a topic, words to match and links only to the site or the owner's profile", () => {
    const ids = new Set<string>();
    for (const e of knowledge) {
      expect(ids.has(e.id), e.id).toBe(false);
      ids.add(e.id);
      expect(TOPICS).toContain(e.topic);
      expect(e.match.length, e.id).toBeGreaterThan(0);
      expect(e.answer.length, e.id).toBeGreaterThan(20);
      for (const l of e.links ?? []) expect(l.href, e.id).toMatch(/^(\/|https:\/\/(www\.)?linkedin\.com\/|https:\/\/[\w.-]+\.\w+)/);
    }
  });

  it("answers the latest job or project from the CV's newest role, so the answer moves with the CV", async () => {
    const cv = (await import("@/content/cv.json")).default;
    const newest = cv.experience[0];
    for (const q of ["what's your latest job?", "latest role", "current position", "what are you working on these days?", "what is your latest project", "what did you do most recently"]) {
      const r = ask(q);
      expect(r.kind, q).toBe("answer");
      if (r.kind !== "answer") continue;
      expect(r.entry.id, q).toBe("latest");
      expect(r.entry.answer).toContain(newest.org);
      expect(r.entry.answer).toContain(newest.title);
    }
    // A plain question about jobs is still about availability.
    const job = ask("are you looking for a job?");
    expect(job.kind === "answer" && job.entry.id).toBe("availability");
  });

  it("goes to every page here, and to the site's own links, by name, as it goes home", () => {
    const go = (q: string) => {
      const r = ask(q);
      return r.kind === "go" ? r.href : `not a place: ${r.kind === "answer" ? r.entry.id : r.kind}`;
    };
    // The owner: "same for every page or link in this project overall".
    expect(go("voy")).toBe("/work/voy/");
    expect(go("AI Code Components")).toBe("/work/voy/");
    expect(go("open trainline")).toBe("/work/trainline/");
    expect(go("go to the trainline page")).toBe("/work/trainline/");
    expect(go("samothraki.com")).toBe("/work/samothraki/");
    expect(go("zebra technologies")).toBe("/work/zebra/");
    expect(go("Builder.ai")).toBe("/work/builder-ai/");
    expect(go("cd fundmap")).toBe("/work/fundmap/");
    expect(go("style guide")).toBe("/design-system/");
    expect(go("system")).toBe("/design-system/");
    expect(go("word-ascii")).toBe("/word-ascii/");
    expect(go("linkedin")).toBe(site.linkedin);
    expect(go("open github")).toBe(site.repoUrl);
    for (const w of workList()) {
      expect(go(w.name), w.name).toBe(w.href);
      expect(go(w.key.replace(/-/g, " ")), w.key).toBe(w.href);
    }
    // A question about a place still gets its written answer, and the commands stay commands.
    expect(ask("what did you build at voy?").kind).toBe("answer");
    expect(ask("voy?").kind).toBe("answer");
    expect(go("design system")).toBe("not a place: skill-design-systems");
    expect(go("open design system")).toBe("/design-system/");
    expect(go("go to the cv")).toBe("not a place: command");
    expect(go("cv")).toBe("not a place: command");
  });

  it("keeps its index of pages in step with the home page's list of work", () => {
    expect(WORK.map(([key, name]) => [key, name])).toEqual(workList().map((w) => [w.key, w.name]));
  });
});

