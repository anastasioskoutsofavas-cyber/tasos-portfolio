import cv from "@/content/cv.json";
import { caseStudies, type CaseStudy, type Img } from "@/content/case-studies";
import { roleTypes } from "@/content/cv-work";
import type { Project, ProjectType } from "@/content/projects";
import { projectLinks } from "@/content/site";
import { ownProject, projectDetails, studyDetails, studyLinks } from "@/content/work-pages";
import { workList } from "@/content/work-list";

/**
 * The terminal's printouts of the site's pages, the owner's "terminal view": a page's words as terminal text, in its
 * colours and with its links, read from the same content as the page itself, so the two can't disagree. Pictures and
 * drawings stay on the pages, which each printout links. Loaded only when a printout is asked for: the terminal is on
 * every page, and this carries the content of the work and the CV.
 */

/** A run of words in a printed line. */
export type Bit =
  | string
  /** A project type: its word, in its colour. */
  | { type: ProjectType }
  | { muted: string }
  | { strong: string }
  /** A link: to a page here, or (a full address) out, in a new tab. */
  | { link: string; href: string }
  /** A name in a list: picked, it prints its page here, as if typed. */
  | { show: string; label: string };

/** A link on a line of its own, after └. `newTab`: a page of its own, not one of the site's (a kept build). */
export type LinkLine = { label: string; href: string; newTab?: true };

/** `tight`: it follows the part before it with no space between, as a CV role's lines do. */
export type Block =
  | { h: string }
  | { p: Bit[]; tight?: true }
  /** A list; `kind`, the colour its bullets wear when not the printout's own (a CV role's). */
  | { ul: Bit[][]; kind?: ProjectType; tight?: true }
  | { ol: Bit[][] }
  | { dl: [string, string][] }
  | { links: LinkLine[] };

export type Printout = {
  /** Its page here, which its title links. */
  page: string;
  title: string;
  /** The colour it wears, its first type's, as its page does. */
  kind?: ProjectType;
  /** The line under its title. */
  sub: Bit[];
  body: Block[];
};

/** Its types, each word in its colour, a space between. */
const typed = (types: readonly ProjectType[]): Bit[] => types.flatMap((type, i) => (i ? [" ", { type }] : [{ type }]));

/** The link to a page here, saying what only the page has. */
function fullPage(page: string, images: Img[]): LinkLine {
  const n = images.length;
  return { label: n ? `The full page, with its ${n} picture${n > 1 ? "s" : ""}` : "The full page", href: page };
}

function work(): Printout {
  const items = workList();
  return {
    page: "/work/",
    title: "The work",
    sub: [`${items.length} projects, case studies first: pick a name, or type it, to read it here.`],
    body: [
      { ol: items.map((w): Bit[] => [{ show: w.href, label: w.name }, " ", ...typed(w.types), " ", { muted: w.tags.join(", ") }]) },
      { links: [{ label: "The work page", href: "/work/" }] },
    ],
  };
}

function study(c: CaseStudy): Printout {
  const page = `/work/${c.slug}/`;
  const types = workList().find((w) => w.key === c.slug)!.types;
  const body: Block[] = [
    { p: [c.summary] },
    { dl: studyDetails(c) },
    ...(c.note ? [{ p: [c.note] }] : []),
    { h: "The problem" },
    ...c.problem.map((t): Block => ({ p: [t] })),
    { h: "What I did" },
    { ul: c.did.map((d) => [d]) },
    ...(c.diagram
      ? [{ h: "How it works" }, { p: ["Drawn rather than written: see ", { link: "the drawings, on its page", href: `${page}#how` }, "."] }]
      : []),
    { h: "The proof" },
    { ul: c.proof.map((d) => [d]) },
    { h: "See it" },
    { links: [...studyLinks(c), fullPage(page, c.images)] },
  ];
  return { page, title: c.title, kind: types[0], sub: [...typed(types), " ", { muted: `· ${c.org}` }], body };
}

function project(p: Project): Printout {
  const page = `/work/${p.slug}/`;
  const details = projectDetails(p);
  const body: Block[] = [
    ...(p.summary ? [{ p: [p.summary] }] : []),
    ...(details.length ? [{ dl: details }] : []),
    { h: "What I did" },
    p.did ? { ul: p.did.map((d) => [d]) } : { p: [`${p.tags.join(", ")}.`] },
    ...(p.scores
      ? [{ h: "Results" }, ...(p.scoresNote ? [{ p: [p.scoresNote] }] : []), { dl: p.scores.map((x): [string, string] => [x.label, x.value]) }]
      : []),
    ...(p.build
      ? [{ h: "The build" }, { p: [p.build.about] }, { links: [{ label: "Open the build on its own", href: p.build.src, newTab: true as const }] }]
      : []),
    { h: "See it" },
    { links: [...projectLinks(p), fullPage(page, p.images)] },
  ];
  return { page, title: p.name, kind: p.types[0], sub: typed(p.types), body };
}

function curriculum(): Printout {
  const dates = (r: { start: string; end: string }) => `${r.start} – ${r.end}`;
  return {
    page: "/cv/",
    title: cv.name,
    sub: [cv.headline],
    body: [
      { p: [cv.summary] },
      { h: "Experience" },
      ...cv.experience.flatMap((r): Block[] => [
        { p: [{ strong: r.title }, { muted: ` · ${r.org}${r.location ? ` · ${r.location}` : ""} · ${dates(r)}` }] },
        { p: typed(roleTypes(r.id)), tight: true },
        { ul: r.bullets.map((b) => [b]), kind: roleTypes(r.id)[0], tight: true },
      ]),
      { h: "Earlier experience" },
      {
        ul: cv.earlierRoles.map((r): Bit[] => [
          { strong: r.title },
          `, ${r.org}${"location" in r && r.location ? `, ${r.location}` : ""}`,
          { muted: ` · ${dates(r)}` },
        ]),
      },
      { h: "Skills" },
      ...cv.skills.map((g): Block => ({ p: [{ strong: g.group }, `: ${g.items.join(", ")}`] })),
      { h: "Education" },
      { ul: cv.education.map((e): Bit[] => [{ strong: e.qualification }, `, ${e.institution}, ${e.year}`]) },
      { h: "Certifications" },
      { ul: cv.certifications.map((c): Bit[] => [{ strong: c.name }, `, ${c.issuer}, ${c.year}`]) },
      { h: "Contact" },
      { p: [cv.location] },
      { links: [...cv.links.map((l) => ({ label: l.label, href: l.url })), { label: "The CV page", href: "/cv/" }] },
    ],
  };
}

/** The printout of a page here, by its address ("/work/", "/work/voy/", "/cv/"); null for a page that doesn't print. */
export function printout(page: string): Printout | null {
  if (page === "/work/") return work();
  if (page === "/cv/") return curriculum();
  const slug = /^\/work\/([a-z0-9-]+)\/$/.exec(page)?.[1];
  if (!slug) return null;
  const c = caseStudies.find((x) => x.slug === slug);
  if (c) return study(c);
  const p = ownProject(slug);
  return p ? project(p) : null;
}
