import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { toPublicCv } from "../../scripts/export-cv-lib.mjs";

const master = {
  name: "Anastasios (Tasos) Koutsofavas",
  headline: "AI-first Design Engineer",
  contact: {
    email: "someone@example.com",
    phone: "+44 7000 000000",
    location: "London, UK",
    links: [
      { label: "LinkedIn", url: "https://www.linkedin.com/in/example/" },
      { label: "Portfolio", url: "https://old.webflow.io/" },
    ],
  },
  summary: "Design Engineer who designs and writes the code.",
  summarySources: ["linkedin:headline"],
  experience: [
    {
      id: "voy",
      org: "Voy",
      title: "AI-first Design Engineer",
      location: "London",
      start: "Apr 2026",
      end: "Dec 2026",
      bullets: [
        { text: "First.", source: "linkedin:voy" },
        { text: "Second.", source: "linkedin:voy", keepAfterPrevious: true },
      ],
    },
  ],
  earlier: "Earlier experience.",
  earlierRoles: [{ org: "Dalton Maag", title: "Type design intern", start: "Mar 2002", end: "Jan 2003", source: "linkedin:daltonmaag" }],
  skills: [{ group: "Design engineering", items: ["TypeScript"], sources: ["linkedin:skills"] }],
  education: [{ qualification: "MA", institution: "Lincoln", year: "2004" }],
  certifications: [{ name: "Webflow Expert", issuer: "Webflow", year: "2017" }],
  projects: [{ group: "x", items: [{ name: "p", source: "portfolio:x" }] }],
};

const hasKeyDeep = (value: unknown, key: string): boolean =>
  Array.isArray(value)
    ? value.some((v) => hasKeyDeep(v, key))
    : typeof value === "object" && value !== null
      ? Object.entries(value).some(([k, v]) => k === key || hasKeyDeep(v, key))
      : false;

describe("toPublicCv", () => {
  const cv = toPublicCv(master);

  it("drops every evidence id", () => {
    for (const key of ["source", "sources", "summarySources", "keepAfterPrevious"]) {
      expect(hasKeyDeep(cv, key)).toBe(false);
    }
  });

  it("never carries an email or a phone number, even when the input has them", () => {
    const text = JSON.stringify(cv);
    expect(text).not.toContain("someone@example.com");
    expect(text).not.toContain("7000");
    expect(hasKeyDeep(cv, "email")).toBe(false);
    expect(hasKeyDeep(cv, "phone")).toBe(false);
  });

  it("keeps the location and LinkedIn, and drops the link to the old portfolio", () => {
    expect(cv.location).toBe("London, UK");
    expect(cv.links).toEqual([{ label: "LinkedIn", url: "https://www.linkedin.com/in/example/" }]);
  });

  it("flattens bullets to their text, in order", () => {
    expect(cv.experience[0].bullets).toEqual(["First.", "Second."]);
    expect(cv.experience[0]).toMatchObject({ id: "voy", org: "Voy", title: "AI-first Design Engineer", start: "Apr 2026", end: "Dec 2026" });
  });

  it("keeps earlier roles, skills, education and certifications, and leaves the project list out", () => {
    expect(cv.earlierRoles[0]).toEqual({ org: "Dalton Maag", title: "Type design intern", start: "Mar 2002", end: "Jan 2003" });
    expect(cv.skills).toEqual([{ group: "Design engineering", items: ["TypeScript"] }]);
    expect(cv.education).toHaveLength(1);
    expect(cv.certifications).toHaveLength(1);
    expect(hasKeyDeep(cv, "projects")).toBe(false);
  });
});

describe("the committed public CV", () => {
  const file = new URL("../../src/content/cv.json", import.meta.url);

  it("exists and has no evidence ids, emails or phone numbers", () => {
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, "utf8");
    expect(hasKeyDeep(JSON.parse(text), "source")).toBe(false);
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toMatch(/(\+44|\b0)\s?7\d{3}\s?\d{3}\s?\d{3}/);
  });
});
