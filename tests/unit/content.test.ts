import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { projects } from "@/content/projects";
import { caseStudies } from "@/content/case-studies";
import { site, projectHref } from "@/content/site";
import cv from "@/content/cv.json";

const publicFile = (p: string) => new URL(`../../public${p}`, import.meta.url);

describe("projects", () => {
  it("lists the 35 projects of the original portfolio with unique slugs", () => {
    expect(projects).toHaveLength(35);
    expect(new Set(projects.map((p) => p.slug)).size).toBe(35);
    expect(projects[0].name).toBe("Eucalyptus Design System");
  });

  it("has a preview image for every project", () => {
    for (const p of projects) expect(existsSync(publicFile(`/previews/${p.slug}.webp`)), p.slug).toBe(true);
  });

  it("links live projects, and never links an archived one to its dead address", () => {
    for (const p of projects) {
      if (p.status === "live") expect(p.href, p.slug).toMatch(/^https?:\/\//);
      else expect(p.href, p.slug).toBeUndefined();
    }
  });

  it("links an archived project only once the re-hosted copies are online", () => {
    const trainline = projects.find((p) => p.slug === "trainline-design-system")!;
    const fundmap = projects.find((p) => p.slug === "fundmap")!;
    expect(projectHref(trainline, { ...site, archiveBase: null })).toBeNull();
    expect(projectHref(trainline, { ...site, archiveBase: "https://outboxed.net/work/" })).toBe(
      "https://outboxed.net/work/trainline-design-system/",
    );
    expect(projectHref(fundmap, { ...site, archiveBase: "https://outboxed.net/work/" })).toBeNull();
  });

  it("links the studio's work on outboxed.net, now that it is hosted there", () => {
    expect(site.outboxed).toBe("https://outboxed.net/");
    expect(site.archiveBase).toBe("https://outboxed.net/work/");
    for (const p of projects) expect(p.href ?? "", p.slug).not.toContain("outboxed.webflow.io");
    const hfm = projects.find((p) => p.slug === "hedge-fund-magazine")!;
    expect(projectHref(hfm)).toBe("https://outboxed.net/projects/hfm");
  });
});

describe("case studies", () => {
  it("are the seven chosen: AI Code Components, the booking engine, then samothraki.com", () => {
    expect(caseStudies.map((c) => c.slug)).toEqual([
      "voy",
      "booking-engine",
      "samothraki",
      "eucalyptus",
      "trainline",
      "zebra",
      "alexandroupolis",
    ]);
  });

  it("word the role and dates exactly as the CV does", () => {
    for (const c of caseStudies) {
      const role = cv.experience.find((r) => r.id === c.cvRole);
      expect(role, c.slug).toBeDefined();
      expect(c.role, c.slug).toBe(role!.title);
      expect(c.dates, c.slug).toBe(`${role!.start} – ${role!.end}`);
    }
  });

  it("show Voy in writing and diagrams only, with no screens", () => {
    const voy = caseStudies.find((c) => c.slug === "voy")!;
    expect(voy.images).toEqual([]);
    expect(voy.diagram).toBeDefined();
  });

  it("offer the booking engine as white-label, never as sold", () => {
    const b = caseStudies.find((c) => c.slug === "booking-engine")!;
    expect(b.kind).toBe("Product");
    expect(b.cvRole).toBe("samothraki");
    expect(b.diagram).toBe("booking");
    expect(b.images.length).toBeGreaterThanOrEqual(2);
    const text = [b.title, b.summary, b.note ?? "", ...b.problem, ...b.did, ...b.proof].join(" ");
    expect(text).toMatch(/white-label/);
    expect(text).not.toMatch(/\bsold\b|\bclients?\b|\d+ ?%/);
  });

  it("claim no real bookings or payouts for the booking engine, only that guests can book", () => {
    const b = caseStudies.find((c) => c.slug === "booking-engine")!;
    const text = [b.summary, ...b.problem, ...b.did, ...b.proof].join(" ");
    expect(text).toMatch(/guests can book and pay/);
    expect(text).not.toMatch(/guests book and pay|bookings so far|revenue|paid out/i);
  });

  it("show the booking engine's guest and host screens, each captioned as sample, demo or test data", () => {
    const b = caseStudies.find((c) => c.slug === "booking-engine")!;
    expect(b.images.length).toBeGreaterThanOrEqual(7);
    for (const img of b.images) expect(img.caption ?? "", img.src).toMatch(/sample|demo|test/i);
  });

  it("name Voy's two Figma plugins only in the owner's words", () => {
    const voy = caseStudies.find((c) => c.slug === "voy")!;
    const plugins = voy.did.find((d) => /two Figma plugins/.test(d))!;
    expect(plugins).toMatch(/through Linear and GitHub/);
    expect(plugins).not.toMatch(/pull request|GitHub issue/i);
  });

  it("tell AI Code Components' whole flow, from a Slack request to a library release", () => {
    const voy = caseStudies.find((c) => c.slug === "voy")!;
    const did = voy.did.join(" ");
    expect(did).toMatch(/ask in Slack/);
    expect(did).toMatch(/every hour/i);
    expect(did).toMatch(/Linear ticket/);
    expect(did).toMatch(/a corrective, a token corrective, a build, a probe, an extraction/);
    expect(did).toMatch(/improve themselves/);
    expect(did).toMatch(/until every level is 100% right/);
    expect(did).toMatch(/approves it in Slack/);
    expect(did).toMatch(/library release/);
    expect(did).toMatch(/Webflow for the Webflow components and Ship Studio for/);
    expect(did).toMatch(/through MCP, in one repo/);
  });

  it("credit the method, not the owner, with what the owner said the method does", () => {
    const did = caseStudies.find((c) => c.slug === "voy")!.did.join(" ");
    expect(did).toMatch(/The work runs as skills/);
    expect(did).toMatch(/the method also fixes and completes the variable libraries/);
    expect(did).not.toMatch(/Wrote the work as skills|fixed and completed the variable libraries/);
  });

  it("say in the owner's stronger words that the method replaces front-end development", () => {
    const voy = caseStudies.find((c) => c.slug === "voy")!;
    expect(voy.proof.join(" ")).toMatch(/replaces front-end development and CMS development/);
    expect(voy.proof.join(" ")).not.toMatch(/in place of separate/);
  });

  it("link samothraki.com to its style guide and to the booking engine", () => {
    const s = caseStudies.find((c) => c.slug === "samothraki")!;
    expect(s.links.map((l) => l.href)).toEqual(
      expect.arrayContaining(["https://www.samothraki.com/style-guide", "/work/booking-engine/"]),
    );
  });

  it("have every image they reference, each with alt text", () => {
    for (const c of caseStudies) {
      for (const img of [c.cover, ...c.images].filter(Boolean)) {
        expect(existsSync(publicFile(img!.src)), img!.src).toBe(true);
        expect(img!.alt.length, img!.src).toBeGreaterThan(10);
      }
    }
  });

  it("have a problem, what was done and the proof", () => {
    for (const c of caseStudies) {
      expect(c.problem.length, c.slug).toBeGreaterThan(0);
      expect(c.did.length, c.slug).toBeGreaterThan(1);
      expect(c.proof.length, c.slug).toBeGreaterThan(0);
    }
  });
});

describe("the home page's one list of work", () => {
  it("gives every item one of four types, from the case study's kind or the project's own words", async () => {
    const { workList } = await import("@/content/work-list");
    const list = workList();
    const typeOf = (name: string) => list.find((w) => w.name === name)?.type;
    expect(new Set(list.map((w) => w.type))).toEqual(new Set(["ai-pipeline", "product", "design-system", "website"]));
    expect(typeOf("AI Code Components")).toBe("ai-pipeline");
    expect(typeOf("samothraki.com")).toBe("product");
    expect(typeOf("Eucalyptus Design System")).toBe("design-system");
    expect(typeOf("Deriv")).toBe("design-system");
    expect(typeOf("Euroglass")).toBe("website");
  });

  it("names Playwright in no case study and no CV line: the owner says it is a small part of the work", async () => {
    const { caseStudies } = await import("@/content/case-studies");
    const cv = (await import("@/content/cv.json")).default;
    expect(JSON.stringify(caseStudies)).not.toMatch(/playwright/i);
    expect(JSON.stringify(cv)).not.toMatch(/playwright/i);
  });

  it("tags no project with Playwright: the owner says testing tools are a small part of the work", async () => {
    const { workList } = await import("@/content/work-list");
    const tagged = workList().filter((w) => w.tags.some((t) => /playwright/i.test(t)));
    expect(tagged.map((w) => w.name)).toEqual([]);
  });

  it("puts the seven case studies first, linking here, then the other projects in the original order", async () => {
    const { workList } = await import("@/content/work-list");
    const { caseStudies } = await import("@/content/case-studies");
    const list = workList();
    expect(list).toHaveLength(38);
    expect(list.slice(0, 7).map((w) => w.href)).toEqual(caseStudies.map((c) => `/work/${c.slug}/`));
    expect(list.slice(0, 7).map((w) => w.name)).toEqual([
      "AI Code Components",
      "Booking engine",
      "samothraki.com",
      "Eucalyptus Design System",
      "Design System for Trainline",
      "Design System for Zebra Technologies",
      "alexandroupolis.com",
    ]);
    expect(list.slice(7).every((w) => !w.caseStudy)).toBe(true);
    const keys = list.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
    const names = list.map((w) => w.name);
    expect(new Set(names).size).toBe(names.length); // a project with a case study appears once, as the study
    expect(list[0].preview).toBeNull();
    expect(list.every((w) => w.tags.length > 0)).toBe(true);
  });
});
