import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cv from "@/content/cv.json";
import { caseStudies } from "@/content/case-studies";
import { roleTypes } from "@/content/cv-work";
import { designSystem } from "@/content/design-system";
import { WORK } from "@/content/places";
import { projects } from "@/content/projects";
import { plain } from "@/content/rich";
import { projectLinks } from "@/content/site";
import { wordAscii } from "@/content/word-ascii";
import { ownProject, projectDetails, studyDetails, studyLinks } from "@/content/work-pages";
import { workList } from "@/content/work-list";
import { contrast, textPairs } from "@/tokens/contrast";
import { tokens } from "@/tokens/tokens";
import { printout, type Bit, type Block, type Printout } from "@/lib/printouts";

/** What one bit says. */
const said = (b: Bit): string =>
  typeof b === "string"
    ? b
    : "type" in b
      ? b.type
      : "ansi" in b
        ? b.ansi
        : "muted" in b
          ? b.muted
          : "strong" in b
            ? b.strong
            : "code" in b
              ? b.code
              : "glyph" in b
                ? b.glyph
                : "link" in b
                  ? b.link
                  : b.label;
/** Every word a run of bits says, as one string. */
const say = (bits: Bit[]): string => bits.map(said).join("");
const blockWords = (b: Block): string[] =>
  "h" in b
    ? [b.h]
    : "h3" in b
      ? [b.h3]
      : "p" in b
        ? [say(b.p)]
        : "ul" in b
          ? b.ul.map(say)
          : "ol" in b
            ? b.ol.map(say)
            : "dl" in b
              ? b.dl.flat()
              : b.links.map((l) => l.label);
/** All a printout says, line by line. */
const lines = (p: Printout) => [p.title, say(p.sub), ...p.body.flatMap(blockWords)];
const words = (p: Printout) => lines(p).join("\n");
const headings = (p: Printout) => p.body.flatMap((b) => ("h" in b ? [b.h] : []));
const subheadings = (p: Printout) => p.body.flatMap((b) => ("h3" in b ? [b.h3] : []));
const types = (bits: Bit[]) => bits.flatMap((b) => (typeof b === "object" && "type" in b ? [b.type] : []));
/** Every run of words a printout prints: its line under the title, its paragraphs and its lists' items. */
const runs = (p: Printout) => [p.sub, ...p.body.flatMap((b) => ("p" in b ? [b.p] : "ul" in b ? b.ul : "ol" in b ? b.ol : []))];
/** Every link a printout holds: in its link lines and inside its words. */
const links = (p: Printout) => [
  ...p.body.flatMap((b) => ("links" in b ? b.links.map(({ label, href }) => ({ label, href })) : [])),
  ...runs(p)
    .flat()
    .flatMap((b) => (typeof b === "object" && "link" in b ? [{ label: b.link, href: b.href }] : [])),
];
const item = (key: string) => workList().find((w) => w.key === key)!;
/** Every page the terminal prints. */
const PRINTED = ["/work/", "/cv/", "/design-system/", "/word-ascii/", ...WORK.map(([key]) => `/work/${key}/`)];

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

  it("prints the style guide whole, under its page's headings: its words, and its values from the tokens", () => {
    // The owner: "Same for everything if they can be loaded in the terminal".
    const ds = designSystem;
    const p = printout("/design-system/")!;
    expect(p.title).toBe(ds.title);
    expect(say(p.sub)).toBe(ds.description);
    expect(headings(p)).toEqual(["The window", "Colour", "Type", "Space", "Focus", "Claude Code’s parts", "Diagrams", "Motion", "Bonus: the Word-ASCII skill", "See it"]);
    expect(subheadings(p)).toEqual(["Roles, in light and dark", "Text contrast", "Claude Code’s colours", "Project types", "Weights", "Rules", "Values"]);
    const all = words(p);
    for (const text of [ds.lead, ds.note, ds.window.text, ds.colour.text, ds.colour.ansi.text, ds.colour.types.text, ds.type.text, ds.space.gutters, ds.space.cards, ds.focus.text, ds.parts.text, ds.diagrams.text, ds.motion.text, ds.bonus.text])
      expect(all).toContain(plain(text));
    // Its values, as its tables give them.
    for (const row of ds.window.tokens) expect(all, row.token).toContain(row.token);
    for (const [name, , light, dark] of ds.colour.roles.rows) for (const v of [`--color-${name}`, light, dark]) expect(all, name).toContain(v);
    for (const pair of textPairs) expect(all, pair.name).toContain(`${contrast(pair.fg, pair.bg).toFixed(2)}:1`);
    for (const v of Object.values(tokens.ansi)) for (const shade of [v.light, v.dark]) expect(all).toContain(shade);
    // The guide lists every weight the site serves, and only those, each with what it sets.
    expect(ds.type.weights.map(([name]) => name)).toEqual(Object.keys(tokens.weight));
    for (const [name, use] of ds.type.weights) expect(all, name).toContain(`${name} ${tokens.weight[name]}: ${use}`);
    for (const [name, v] of Object.entries(tokens.space)) for (const said of [`--space-${name}`, v]) expect(all, name).toContain(said);
    expect(all).toContain("The work as cards: 2 columns from any width, 4 from 768px, 6 from 1280px, 7 from 1440px, 8 from 1920px.");
    for (const [k, means] of ds.parts.glyphs) for (const said of [`--glyph-${k}`, tokens.claude.glyph[k], means]) expect(all, k).toContain(said);
    for (const [lead] of ds.diagrams.rules) expect(all).toContain(lead);
    for (const [name, value, use] of ds.diagrams.values) for (const said of [name, value, use]) expect(all, name).toContain(said);
    // Claude Code's colours each by name, in the window's own shade of it; the project types each in theirs.
    const named = runs(p).filter((r) => typeof r[0] === "object" && "ansi" in r[0]);
    expect(named.map((r) => r[0])).toEqual(Object.keys(tokens.ansi).map((ansi) => ({ ansi })));
    const typed = runs(p).filter((r) => typeof r[0] === "object" && "type" in r[0]);
    expect(typed.map(types)).toEqual(Object.keys(tokens.kind).map((t) => [t]));
    // A colour's value is never printed in its colour: a light shade on the dark window can't be read.
    for (const b of runs(p).flat()) if (typeof b === "object" && ("ansi" in b || "type" in b)) expect(said(b)).not.toMatch(/#[0-9a-f]{3,8}/i);
    // What only the page has, the live parts, the swatches and the sample drawing, it links.
    expect(links(p).map((l) => l.href)).toEqual(expect.arrayContaining(["/design-system/#parts", "/design-system/#diagrams", "/design-system/"]));
    expect(links(p)).toContainEqual({ label: ds.bonus.link, href: "/word-ascii/" });
  });

  it("prints the Word-ASCII skill whole, under its page's headings: the zip to download, how to install and use it, and its pictures linked", () => {
    const w = wordAscii;
    const p = printout("/word-ascii/")!;
    expect(p.title).toBe(w.title);
    expect(headings(p)).toEqual(["Examples", "What you can make", "Install", "Use it", "Fonts", "See it"]);
    const all = words(p);
    for (const text of [w.lead, w.note, ...w.make.items, ...w.install.paragraphs, w.use.intro, ...w.use.prompts, w.use.words, w.use.style.intro, ...w.use.style.items, w.use.profile, w.fonts.text, ...w.fonts.items])
      expect(all).toContain(plain(text));
    const pictures = [...w.examples.avatars, ...w.examples.covers];
    for (const e of pictures) expect(all).toContain(e.caption);
    expect(links(p)).toContainEqual({ label: "AI-first Design Engineer", href: "/cv/" });
    // The zip downloads from the terminal, as from the page; the covers' full sizes are files too.
    const zip = p.body.flatMap((b) => ("links" in b ? b.links : [])).find((l) => l.href === w.zip.href);
    expect(zip).toEqual({ label: `Download word-ascii.zip (ZIP, ${w.zip.size})`, href: "/downloads/word-ascii.zip", download: true });
    for (const c of w.examples.covers) expect(links(p)).toContainEqual({ label: w.examples.fullLabel, href: c.full });
    expect(links(p)).toContainEqual({ label: `The full page, with its ${pictures.length} pictures`, href: "/word-ascii/" });
    expect(links(p).map((l) => l.href)).toContain("/word-ascii/#examples");
  });

  it("prints every page the terminal knows by name, and nothing for a page it doesn't print", () => {
    for (const page of PRINTED) expect(printout(page), page).not.toBeNull();
    for (const page of ["/work/nope/", "/nope/", "", "/work", "/"]) expect(printout(page), page).toBeNull();
  });

  it("links only what is there: a page the site builds, a file it serves, or a full address", () => {
    const pages = new Set(["/", "/work/", "/cv/", "/design-system/", "/word-ascii/", ...workList().map((w) => w.href)]);
    const served = (path: string) => existsSync(join(process.cwd(), "public", path.endsWith("/") ? `${path}index.html` : path));
    for (const page of PRINTED) {
      const p = printout(page)!;
      const shown = runs(p)
        .flat()
        .flatMap((b) => (typeof b === "object" && "show" in b ? [b.show] : []));
      for (const href of [p.page, ...links(p).map((l) => l.href), ...shown]) {
        if (/^https?:\/\//.test(href)) {
          expect(() => new URL(href), `${page}: ${href}`).not.toThrow();
          continue;
        }
        const path = href.split("#")[0];
        expect(path.startsWith("/"), `${page}: ${href}`).toBe(true);
        expect(pages.has(path) || served(path), `${page}: ${href}`).toBe(true);
      }
    }
  });

  it("says no email address or phone number, and links none", () => {
    for (const page of PRINTED) {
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
    // The style guide's and the skill's words live in content files their pages read too.
    expect(words(printout("/design-system/")!)).toContain(plain(designSystem.lead));
    expect(words(printout("/word-ascii/")!)).toContain(wordAscii.lead);
  });
});
