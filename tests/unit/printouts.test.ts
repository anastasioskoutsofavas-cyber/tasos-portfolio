import { describe, expect, it } from "vitest";
import cv from "@/content/cv.json";
import { caseStudies } from "@/content/case-studies";
import { roleTypes } from "@/content/cv-work";
import { WORK } from "@/content/places";
import { projects } from "@/content/projects";
import { projectLinks } from "@/content/site";
import { ownProject, projectDetails, studyDetails, studyLinks } from "@/content/work-pages";
import { workList } from "@/content/work-list";
import { printout, type Bit, type Block, type Printout } from "@/lib/printouts";

/** Every word a run of bits says, as one string. */
const say = (bits: Bit[]): string =>
  bits
    .map((b) =>
      typeof b === "string" ? b : "type" in b ? b.type : "muted" in b ? b.muted : "strong" in b ? b.strong : "link" in b ? b.link : b.label,
    )
    .join("");
const blockWords = (b: Block): string[] =>
  "h" in b ? [b.h] : "p" in b ? [say(b.p)] : "ul" in b ? b.ul.map(say) : "ol" in b ? b.ol.map(say) : "dl" in b ? b.dl.flat() : b.links.map((l) => l.label);
/** All a printout says, line by line. */
const lines = (p: Printout) => [p.title, say(p.sub), ...p.body.flatMap(blockWords)];
const words = (p: Printout) => lines(p).join("\n");
const headings = (p: Printout) => p.body.flatMap((b) => ("h" in b ? [b.h] : []));
const types = (bits: Bit[]) => bits.flatMap((b) => (typeof b === "object" && "type" in b ? [b.type] : []));
/** Every link a printout holds: in its link lines and inside its words. */
const links = (p: Printout) => [
  ...p.body.flatMap((b) => ("links" in b ? b.links.map(({ label, href }) => ({ label, href })) : [])),
  ...[p.sub, ...p.body.flatMap((b) => ("p" in b ? [b.p] : "ul" in b ? b.ul : "ol" in b ? b.ol : []))]
    .flat()
    .flatMap((b) => (typeof b === "object" && "link" in b ? [{ label: b.link, href: b.href }] : [])),
];
const item = (key: string) => workList().find((w) => w.key === key)!;

describe("the terminal's printouts of the site's pages", () => {
  it("prints the work as the home page lists it: every item in its order, case studies first, each name picked to print it here", () => {
    // The owner: "the same project lists but in terminal view".
    const p = printout("/work/")!;
    expect(p.page).toBe("/work/");
    expect(p.title).toBe("The work");
    const list = p.body.find((b) => "ol" in b) as { ol: Bit[][] };
    expect(list.ol).toHaveLength(workList().length);
    list.ol.forEach((line, i) => {
      const w = workList()[i];
      expect(line[0], w.name).toEqual({ show: w.href, label: w.name });
      expect(types(line), w.name).toEqual(w.types);
      expect(say(line), w.name).toContain(w.tags.join(", "));
    });
    expect(say(p.sub)).toContain(`${workList().length} projects`);
    expect(links(p)).toContainEqual({ label: "The work page", href: "/work/" });
  });

  it("prints a case study whole, in its page's words: types, whose, summary, details, the problem, what I did, the proof and its links", () => {
    // The owner: "print all at once".
    for (const c of caseStudies) {
      const page = `/work/${c.slug}/`;
      const p = printout(page)!;
      expect(p.title, c.slug).toBe(c.title);
      expect(p.kind, c.slug).toBe(item(c.slug).types[0]);
      expect(types(p.sub), c.slug).toEqual(item(c.slug).types);
      expect(say(p.sub), c.slug).toContain(c.org);
      const all = words(p);
      for (const said of [c.summary, ...(c.note ? [c.note] : []), ...c.problem, ...c.did, ...c.proof]) expect(all, c.slug).toContain(said);
      const details = p.body.find((b) => "dl" in b) as { dl: [string, string][] };
      expect(details.dl, c.slug).toEqual(studyDetails(c));
      expect(headings(p), c.slug).toEqual(["The problem", "What I did", ...(c.diagram ? ["How it works"] : []), "The proof", "See it"]);
      for (const l of studyLinks(c)) expect(links(p), c.slug).toContainEqual(l);
      // Its pictures and drawings stay on its page, which the printout says, and links.
      const full = links(p).find((l) => l.href === page);
      expect(full, c.slug).toBeDefined();
      if (c.images.length) expect(full!.label, c.slug).toContain(`${c.images.length} picture${c.images.length > 1 ? "s" : ""}`);
      if (c.diagram) expect(links(p), c.slug).toContainEqual({ label: "the drawings, on its page", href: `${page}#how` });
    }
  });

  it("prints a project whole, in its page's words: types, what it is, its details, what I did, results, the build and where to see it", () => {
    const own = workList().filter((w) => !w.caseStudy);
    expect(own.length).toBeGreaterThan(40);
    for (const w of own) {
      const project = ownProject(w.key)!;
      const p = printout(w.href)!;
      expect(p.title, w.key).toBe(project.name);
      expect(p.kind, w.key).toBe(project.types[0]);
      expect(types(p.sub), w.key).toEqual(project.types);
      const all = words(p);
      if (project.summary) expect(all, w.key).toContain(project.summary);
      const details = projectDetails(project);
      if (details.length) expect(p.body, w.key).toContainEqual({ dl: details });
      for (const d of project.did ?? [`${project.tags.join(", ")}.`]) expect(all, w.key).toContain(d);
      if (project.scoresNote) expect(all, w.key).toContain(project.scoresNote);
      for (const sc of project.scores ?? []) expect(all, w.key).toContain(sc.value);
      if (project.build) {
        expect(all, w.key).toContain(project.build.about);
        expect(links(p), w.key).toContainEqual({ label: "Open the build on its own", href: project.build.src });
      }
      for (const l of projectLinks(project)) expect(links(p), w.key).toContainEqual(l);
      expect(links(p).some((l) => l.href === w.href), w.key).toBe(true);
    }
  });

  it("prints the CV whole: headline, summary, every role with its types and bullets, the earlier roles, skills, education and links", () => {
    const p = printout("/cv/")!;
    expect(p.title).toBe(cv.name);
    const all = words(p);
    for (const said of [cv.headline, cv.summary, cv.location]) expect(all).toContain(said);
    expect(headings(p)).toEqual(["Experience", "Earlier experience", "Skills", "Education", "Certifications", "Contact"]);
    for (const r of cv.experience) {
      expect(all, r.id).toContain(r.title);
      expect(all, r.id).toContain(`${r.start} – ${r.end}`);
      for (const b of r.bullets) expect(all, r.id).toContain(b);
      // Each role wears its colours, as on the CV page: its types in theirs, its bullets in its first.
      const bullets = p.body.find((b) => "ul" in b && say(b.ul[0]) === r.bullets[0]) as { ul: Bit[][]; kind?: string };
      expect(bullets?.kind, r.id).toBe(roleTypes(r.id)[0]);
    }
    expect(p.body.flatMap((b) => ("p" in b ? [types(b.p)] : [])).filter((t) => t.length)).toEqual(cv.experience.map((r) => roleTypes(r.id)));
    for (const r of cv.earlierRoles) expect(all).toContain(r.org);
    for (const g of cv.skills) expect(all, g.group).toContain(g.items.join(", "));
    for (const e of cv.education) expect(all).toContain(e.qualification);
    for (const c of cv.certifications) expect(all).toContain(c.name);
    for (const l of cv.links) expect(links(p)).toContainEqual({ label: l.label, href: l.url });
    expect(links(p)).toContainEqual({ label: "The CV page", href: "/cv/" });
  });

  it("prints every page of the work the terminal knows by name, and nothing for a page it doesn't print", () => {
    for (const [key] of WORK) expect(printout(`/work/${key}/`), key).not.toBeNull();
    for (const page of ["/work/nope/", "/nope/", "", "/work", "/design-system/", "/word-ascii/", "/"]) expect(printout(page), page).toBeNull();
  });

  it("says no email address or phone number, and links none", () => {
    for (const page of ["/work/", "/cv/", ...WORK.map(([key]) => `/work/${key}/`)]) {
      const p = printout(page)!;
      expect(words(p), page).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+|\+?\d[\d\s().-]{8,}\d/);
      for (const l of links(p)) expect(l.href, page).not.toMatch(/^(mailto|tel):/);
    }
  });

  it("reads the very words the pages read: the projects and case studies are the content's own", () => {
    // One source: a change to a project's words changes its page and its printout alike.
    const study = caseStudies[0];
    expect(words(printout(`/work/${study.slug}/`)!)).toContain(study.problem[0]);
    const euroglass = projects.find((p) => p.slug === "euroglass")!;
    expect(printout("/work/euroglass/")!.title).toBe(euroglass.name);
  });
});
