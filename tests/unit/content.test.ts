import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { projects } from "@/content/projects";
import { caseStudies } from "@/content/case-studies";
import { readFileSync } from "node:fs";
import { site, projectHref, projectLinks } from "@/content/site";
import cv from "@/content/cv.json";

const publicFile = (p: string) => new URL(`../../public${p}`, import.meta.url);

/** The projects on outboxed.net that the original portfolio left out, in outboxed.net's order. */
const FROM_OUTBOXED = [
  "global-m2m-communications",
  "sapon-soaps",
  "elite-resort",
  "honda-mobile",
  "w-bac",
  "my-drupal",
  "tatarna-font",
  "blackstock",
  "metaltech",
  "t-caine",
  "alcatel-lucent",
  "fotografia-en-curs",
  "callisto",
  "figure-eat-out",
  "pitsos",
  "messinia",
];

/** Pictures left out as near-empty (a logo guide in pale lines, a blank page) or as a repeat of another. */
const DROPPED = [
  "aegean-ionian-properties/03",
  "blackstock/02",
  "blackstock/03",
  "elite-resort/03",
  "euroglass/03",
  "euroglass/06",
  "fotografia-en-curs/03",
  "metaltech/03",
  "my-drupal/03",
  "noodio/05",
  "t-caine/02",
  "w-bac/02",
  "w-bac/03",
  "hedge-fund-magazine/03",
  "rist/07",
  "one-dealer/05",
  "one-dealer/06",
  "one-dealer/07",
  "pitsos/04",
];

/** Sites never to link: ones the owner ruled out, ones that are gone, and ones nobody could check. */
const NEVER_LINKED = /mydrupal\.gr|honda-motorcycles\.gr|elite\.com\.gr|withintelligence\.com|hfm\.global|playfields\.co|t-caine\.com|fotografiaencurs\.org|facebook\.com\/pitsos/i;

/** The projects told by a case study, whose page that is. */
const TOLD_BY_A_STUDY = new Set(caseStudies.flatMap((c) => (c.listedAs ? [c.listedAs] : [])));

describe("projects", () => {
  it("lists Voy Webflow, then the original portfolio's 35 projects, then the 16 more from outboxed.net, with unique slugs", () => {
    expect(projects).toHaveLength(52);
    expect(new Set(projects.map((p) => p.slug)).size).toBe(52);
    expect(projects[0].slug).toBe("voy-webflow");
    expect(projects[1].name).toBe("Eucalyptus Design System");
    expect(projects.slice(36).map((p) => p.slug)).toEqual(FROM_OUTBOXED);
  });

  it("gives every project with a page of its own pictures for it, each one on disk and with alt text", () => {
    expect(TOLD_BY_A_STUDY.size).toBe(4);
    for (const p of projects.filter((q) => !TOLD_BY_A_STUDY.has(q.slug))) {
      expect(p.images.length, p.slug).toBeGreaterThan(0);
      for (const img of p.images) {
        expect(existsSync(publicFile(img.src)), img.src).toBe(true);
        expect(img.alt.trim().length, img.src).toBeGreaterThan(10);
      }
      expect(new Set(p.images.map((i) => i.src)).size, p.slug).toBe(p.images.length);
    }
  });

  it("shows none of the pictures left out as near-empty or as repeats", () => {
    const shown = new Set(projects.flatMap((p) => p.images.map((i) => i.src)));
    for (const d of DROPPED) {
      expect(shown.has(`/work/${d}.webp`), d).toBe(false);
      expect(existsSync(publicFile(`/work/${d}.webp`)), d).toBe(false);
    }
  });

  it("shows Voy's screens on the Voy Webflow page only", () => {
    for (const p of projects) {
      const voy = p.images.filter((i) => /voy/i.test(i.src));
      expect(voy.length > 0, p.slug).toBe(p.slug === "voy-webflow");
    }
  });

  it("says what each project is: outboxed.net's own words, the CV's, or at least what was done", () => {
    for (const p of projects) expect(Boolean(p.summary) || p.tags.length > 0, p.slug).toBe(true);
    const euroglass = projects.find((p) => p.slug === "euroglass")!;
    expect(euroglass.summary).toMatch(/Greek glass packaging market/);
    expect(euroglass.outboxed).toBe("https://www.outboxed.net/projects/euroglass.html");
    const deriv = projects.find((p) => p.slug === "deriv")!;
    expect(deriv.did).toEqual(cv.experience.find((e) => e.id === "deriv")!.bullets);
    expect(projects.find((p) => p.slug === "nevris-furs")!.awards).toEqual(["Awwwards"]);
  });

  it("keeps every word and picture description in the site font's letters", () => {
    const range = /unicode-range:([^;]+);/.exec(readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8"))![1];
    const spans = range.split(",").map((r) => r.trim().replace(/^U\+/, "").split("-").map((h) => parseInt(h, 16)));
    const covered = (c: number) => spans.some(([a, b = a]) => c >= a && c <= b);
    for (const p of projects) {
      const words = JSON.stringify(p);
      const missing = [...new Set([...words].filter((ch) => !covered(ch.codePointAt(0)!)))];
      expect(missing, p.slug).toEqual([]);
    }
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

  it("never links the sites the owner ruled out, nor ones that are gone or could not be checked", () => {
    for (const p of projects) {
      for (const l of projectLinks(p)) expect(l.href, p.slug).not.toMatch(NEVER_LINKED);
    }
    expect(projects.find((p) => p.slug === "process-hub")!.status).toBe("archived");
  });

  it("links each project's own site, its re-hosted copy and its page on outboxed.net, each said in words", () => {
    const links = (slug: string) => projectLinks(projects.find((p) => p.slug === slug)!);
    expect(links("euroglass")).toEqual([
      { label: "Visit euro-glass.com.gr", href: "http://www.euro-glass.com.gr" },
      { label: "See it on outboxed.net", href: "https://www.outboxed.net/projects/euroglass.html" },
    ]);
    expect(links("digitas-2021")).toEqual([{ label: "See the re-hosted copy", href: "https://outboxed.net/work/digitas-2021/" }]);
    expect(links("elite-resort")).toEqual([{ label: "See it on outboxed.net", href: "https://www.outboxed.net/projects/elite-resort.html" }]);
    expect(links("fundmap")).toEqual([]);
    // Its build left Webflow with the owner's account: the page shows the copy kept here (tests/unit/voy-build.test.ts).
    expect(links("voy-webflow").map((l) => l.href)).toEqual([
      "https://www.joinvoy.com/",
      "https://pagespeed.web.dev/analysis/https-voy-assessment-webflow-io/ix9drmt39izj8p9k7886hq?form_factor=mobile",
      "/work/voy/",
    ]);
  });

  it("links the studio's work on outboxed.net, now that it is hosted there", () => {
    expect(site.outboxed).toBe("https://outboxed.net/");
    expect(site.archiveBase).toBe("https://outboxed.net/work/");
    for (const p of projects) expect(p.href ?? "", p.slug).not.toContain("outboxed.webflow.io");
    const hfm = projects.find((p) => p.slug === "hedge-fund-magazine")!;
    expect(projectHref(hfm)).toBe("https://www.outboxed.net/projects/hfm.html");
  });
});

describe("case studies", () => {
  it("are the eight chosen: AI Code Components, the booking engine, then samothraki.com, and this site last", () => {
    expect(caseStudies.map((c) => c.slug)).toEqual([
      "voy",
      "booking-engine",
      "samothraki",
      "eucalyptus",
      "trainline",
      "zebra",
      "alexandroupolis",
      "tasos-portfolio",
    ]);
  });

  it("word the role and dates exactly as the CV does, for the work that is on it", () => {
    for (const c of caseStudies.filter((c) => c.cvRole)) {
      const role = cv.experience.find((r) => r.id === c.cvRole);
      expect(role, c.slug).toBeDefined();
      expect(c.role, c.slug).toBe(role!.title);
      expect(c.dates, c.slug).toBe(`${role!.start} – ${role!.end}`);
    }
  });

  it("date this site's study by when it was built, in the site's own role, as the site isn't on the CV", () => {
    expect(caseStudies.filter((c) => !c.cvRole).map((c) => c.slug)).toEqual(["tasos-portfolio"]);
    const own = caseStudies.find((c) => c.slug === "tasos-portfolio")!;
    expect(own.role).toBe(site.role);
    expect(own.dates).toBe("Dec 2026");
    expect(own.title).toBe("tasos.outboxed.net");
  });

  it("tell how and why this site was built, with its proof, its code and its pictures", () => {
    const own = caseStudies.find((c) => c.slug === "tasos-portfolio")!;
    expect(own.kind).toBe("Product");
    expect(own.also).toEqual(["design-system"]);
    expect(own.problem.join(" ")).toMatch(/shows how I work as well as what I’ve made/);
    expect(own.did.join(" ")).toMatch(/directed Claude Code in Ship Studio/);
    expect(own.did.join(" ")).toMatch(/test-first/);
    expect(own.proof).toEqual([
      "Over 650 tests run before every upload: if one fails, nothing goes live.",
      "Every text colour in the design tokens passes WCAG AA contrast on its ground, in light and in dark.",
      "Motion follows the visitor’s system setting: with reduced motion on, no animation plays.",
      "The code is public.",
    ]);
    expect(own.links.map((l) => l.href)).toEqual([site.repoUrl, "/design-system/", "/word-ascii/"]);
    expect(own.images.map((i) => i.src)).toEqual([
      "/work/tasos-portfolio/home.webp",
      "/work/tasos-portfolio/terminal.webp",
      "/work/tasos-portfolio/dark.webp",
      "/work/tasos-portfolio/style-guide.webp",
    ]);
    expect(own.cover).toEqual(own.images[0]);
    for (const img of own.images) expect(existsSync(`public${img.src}`), img.src).toBe(true);
    // The owner: testing tools are a small part of the work, so none is named.
    expect(JSON.stringify(own)).not.toMatch(/playwright/i);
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
  it("gives every item one or more of five types: a case study's kind and any it also is, or outboxed.net's sections and the project's own words", async () => {
    const { workList } = await import("@/content/work-list");
    const list = workList();
    const typesOf = (name: string) => list.find((w) => w.name === name)?.types;
    expect(new Set(list.flatMap((w) => w.types))).toEqual(new Set(["ai-pipeline", "product", "design-system", "website", "branding"]));
    for (const w of list) {
      expect(w.types.length, w.name).toBeGreaterThan(0);
      expect(new Set(w.types).size, w.name).toBe(w.types.length);
    }
    // The owner: AI Code Components is more of a product too; the booking engine is one.
    expect(typesOf("AI Code Components")).toEqual(["ai-pipeline", "product"]);
    expect(typesOf("Booking engine")).toEqual(["product"]);
    expect(typesOf("samothraki.com")).toEqual(["product"]);
    expect(typesOf("Eucalyptus Design System")).toEqual(["design-system"]);
    expect(typesOf("Deriv")).toEqual(["design-system", "website"]);
    expect(typesOf("Euroglass")).toEqual(["website", "branding"]);
    expect(typesOf("Noodio.fm")).toEqual(["product", "website", "branding"]);
    expect(typesOf("Elite Resort")).toEqual(["branding"]);
    expect(typesOf("One Dealer")).toEqual(["website"]);
    expect(typesOf("Voy Webflow")).toEqual(["design-system", "website"]);
  });

  it("links every item to its own page here, never straight to another site", async () => {
    const { workList } = await import("@/content/work-list");
    for (const w of workList()) expect(w.href, w.name).toBe(`/work/${w.key}/`);
  });

  it("gives every item its symbol, as the periodic table does: two letters from its name, never the same twice", async () => {
    const { workList } = await import("@/content/work-list");
    const list = workList();
    for (const w of list) expect(w.symbol, w.name).toMatch(/^[A-Z][a-z]$/);
    expect(new Set(list.map((w) => w.symbol)).size).toBe(list.length);
    const symbol = (name: string) => list.find((w) => w.name === name)?.symbol;
    // The brand's first two letters, past "Design System for", "The" and a web address's ending…
    expect(symbol("AI Code Components")).toBe("Ai");
    expect(symbol("Eucalyptus Design System")).toBe("Eu");
    expect(symbol("Design System for Zebra Technologies")).toBe("Ze");
    expect(symbol("samothraki.com")).toBe("Sa");
    expect(symbol("The Digitas 2021 review")).toBe("Di");
    // …or, when an item before it has them, its first letter and the next word's…
    expect(symbol("Sapon Soaps")).toBe("Ss");
    expect(symbol("One Dealer")).toBe("Od");
    expect(symbol("W-BAC")).toBe("Wb");
    // …or its first letter and the next of its letters that is still free.
    expect(symbol("Builder.ai")).toBe("Bi");
    expect(symbol("Euroglass")).toBe("Er");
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

  it("puts the eight case studies first, then Voy Webflow, the other projects in the original order and outboxed.net's", async () => {
    const { workList } = await import("@/content/work-list");
    const { caseStudies } = await import("@/content/case-studies");
    const list = workList();
    expect(list).toHaveLength(56);
    expect(list[8].name).toBe("Voy Webflow");
    expect(list.slice(-16).map((w) => w.key)).toEqual(FROM_OUTBOXED);
    expect(list.slice(0, 8).map((w) => w.href)).toEqual(caseStudies.map((c) => `/work/${c.slug}/`));
    expect(list.slice(0, 8).map((w) => w.name)).toEqual([
      "AI Code Components",
      "Booking engine",
      "samothraki.com",
      "Eucalyptus Design System",
      "Design System for Trainline",
      "Design System for Zebra Technologies",
      "alexandroupolis.com",
      "tasos.outboxed.net",
    ]);
    expect(list.slice(8).every((w) => !w.caseStudy)).toBe(true);
    const keys = list.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
    const names = list.map((w) => w.name);
    expect(new Set(names).size).toBe(names.length); // a project with a case study appears once, as the study
    expect(list.every((w) => w.tags.length > 0)).toBe(true);
  });
});
