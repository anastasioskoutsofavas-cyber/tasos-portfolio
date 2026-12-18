import { describe, expect, it } from "vitest";
import { knowledge } from "@/content/knowledge";
import { UNLISTED, unlistedId } from "@/content/tech";

const entry = (id: string) => {
  const e = knowledge.find((x) => x.id === id);
  if (!e) throw new Error(`no answer ${id}`);
  return e;
};

// The Terminal's written answers (src/content/knowledge.ts): what they may say, whatever is added to them.
describe("the Terminal's written answers", () => {
  it("hold no email address, phone number or price", () => {
    for (const e of knowledge) {
      expect(e.answer, e.id).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      expect(e.answer, e.id).not.toMatch(/\+?\d[\d\s()-]{8,}\d/);
      expect(e.answer, e.id).not.toMatch(/[£$€]\s?\d|\d\s?(k|per day|an hour|a day)\b/i);
    }
  });

  it("never say sold or clients about the booking engine", () => {
    for (const e of knowledge.filter((x) => /booking/i.test(x.answer))) expect(e.answer, e.id).not.toMatch(/\b(sold|clients?)\b/i);
  });

  it("offer to send the question whenever they hand it over", () => {
    for (const e of knowledge.filter((x) => x.handover)) expect(e.answer, e.id).toMatch(/send me the question/i);
  });

  it("hand every technology that isn't on the CV to Tasos, by its name, claiming nothing", () => {
    for (const t of UNLISTED) {
      const e = entry(unlistedId(t));
      expect(e.handover, e.id).toBe(true);
      expect(e.answer, e.id).toContain(t.name);
      expect(e.answer, e.id).not.toMatch(/\b(yes|no|never|expert|years)\b/i);
    }
  });

  it("listen for a technology only by its own names, never an everyday word or another answer's", () => {
    const everyday = ["go", "less", "spring", "express", "sketch", "notion", "excel", "drupal", "maya", "dart", "rails", "unity", "remix", "sanity", "linear", "slack", "blender", "canvas", "c", "net", "react", "figma", "webflow"];
    const words = UNLISTED.flatMap((t) => t.words);
    for (const w of words) expect(everyday, w).not.toContain(w);
    // Each word belongs to one technology, and to no other answer: a written answer keeps its words.
    expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([]);
    const others = new Set(knowledge.filter((e) => !e.id.startsWith("unlisted-")).flatMap((e) => e.match));
    for (const w of words) expect(others.has(w), w).toBe(false);
  });

  it("say where Tasos is from as the CV does: UK based, Greek his first language, no city", () => {
    const from = entry("from").answer;
    expect(from).toContain("UK based");
    expect(from).toMatch(/Greek is my first language/);
    expect(from).not.toMatch(/London|Athens|Thessaloniki/);
  });

  it("say what is kept in the site's own words, and nothing of how the server works", () => {
    const privacy = entry("privacy").answer;
    expect(privacy).toContain("Questions are kept to improve the answers, never who asked");
    expect(privacy).not.toMatch(/flood|limit|hash|salt|server|nothing (is )?(kept|stored)|we don.t (keep|store)/i);
  });

  it("never call the portrait's words my skills: the portrait keeps words the site doesn't claim", () => {
    // "a free skill for Claude" is the tool; "my skills" would vouch for every word drawn.
    expect(entry("portrait").answer).not.toMatch(/my skills/i);
  });

  it("hand over what the CV doesn't show, without leaning to a yes or a no", () => {
    // Native apps and Python: the site shows sites for any screen and one tool in Python, nothing more.
    for (const id of ["mobile", "python"]) {
      const e = entry(id);
      expect(e.handover, id).toBe(true);
      expect(e.answer, id).not.toMatch(/\b(yes|no|never|expert)\b|aren.t on my CV|isn.t on my CV|where a tool needs it/i);
    }
  });

  it("describe moving and resizing the window only where it can be done", () => {
    // Under the wide width the window is the screen: it neither drags sideways nor resizes (HeroWindow.tsx).
    expect(entry("lights").answer).toMatch(/On a wider screen, drag/);
  });

  it("keep the answer about what the Terminal is, word for word", () => {
    expect(entry("bot").answer).toBe(
      "Not a live AI: I wrote every answer here ahead of time, from my CV and case studies, and the terminal matches your words to the right one. So nothing gets made up, and there’s no prompt to bend. What it can’t answer, it offers to send to me.",
    );
  });
});
