import { cvPdf } from "@/lib/cv-pdf";
import cv from "@/content/cv.json";
import { caseStudies, type CaseStudy } from "@/content/case-studies";
import { roleTypes } from "@/content/cv-work";
import { designSystem as ds, type TokenRow } from "@/content/design-system";
import type { Project, ProjectType } from "@/content/projects";
import { plain, runOf, type RichText } from "@/content/rich";
import { projectLinks } from "@/content/site";
import { wordAscii as wa } from "@/content/word-ascii";
import { ownProject, projectDetails, studyDetails, studyLinks } from "@/content/work-pages";
import { workList } from "@/content/work-list";
import { contrast, textPairs } from "@/tokens/contrast";
import { tokens } from "@/tokens/tokens";

/**
 * The terminal's printouts of the site's pages, the owner's "terminal view": a page's words as terminal text, in its
 * colours and with its links, read from the same content as the page itself, so the two can't disagree. Pictures and
 * drawings stay on the pages, which each printout links. Loaded only when a printout is asked for: the terminal is on
 * every page, and this carries the content of the work, the CV, the style guide and the Word-ASCII skill.
 */

export type Ansi = keyof typeof tokens.ansi;

/** A run of words in a printed line. */
export type Bit =
  | string
  /** A project type: its word, in its colour. */
  | { type: ProjectType }
  /** One of Claude Code's colours: its name, in the window's own shade of it. A value is never printed in its colour. */
  | { ansi: Ansi }
  | { muted: string }
  | { strong: string }
  | { code: string }
  /** One of Claude Code's glyphs: decoration, which screen readers skip, as on the style guide. */
  | { glyph: string }
  /** A link: to a page here, a file here, or (a full address) out, in a new tab. */
  | { link: string; href: string }
  /** A name in a list: picked, it prints its page here, as if typed. */
  | { show: string; label: string };

/**
 * A link on a line of its own, after └. `newTab`: a page of its own, not one of the site's (a kept build).
 * `download`: a file to save, as the page's own download link is.
 */
export type LinkLine = { label: string; href: string; newTab?: true; download?: true };

/** `tight`: it follows the part before it with no space between, as a CV role's lines do. */
export type Block =
  | { h: string }
  /** A heading within a heading's part, as a page's h3 is. */
  | { h3: string }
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

/** The link to a page here, saying what only the page has: its pictures, by count. */
function fullPage(page: string, n: number): LinkLine {
  return { label: n ? `The full page, with its ${n} picture${n > 1 ? "s" : ""}` : "The full page", href: page };
}

/** Words from a content file, as a printed line. */
const line = (text: RichText): Bit[] => [...runOf(text)];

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
    { links: [...studyLinks(c), fullPage(page, c.images.length)] },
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
    { links: [...projectLinks(p), fullPage(page, p.images.length)] },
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
      // The owner: "CV printout < no do it and user can download it". A file, so a plain link that downloads.
      { links: [{ label: cvPdf.label, href: cvPdf.href, download: true }] },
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

/** The style guide: its words, and its tables' values from the tokens; the swatches, live parts and drawing stay on it. */
function styleGuide(): Printout {
  const page = "/design-system/";
  const ratio = (fg: string, bg: string) => `${contrast(fg, bg).toFixed(2)}:1`;
  const row = (r: TokenRow): [string, string] => [
    r.token,
    "both" in r ? plain(r.both) : `${r.phone} on phones, ${r.wide} from ${tokens.terminal.wideFrom}px`,
  ];
  const body: Block[] = [
    { p: line(ds.lead) },
    { p: [ds.note] },
    { h: ds.window.title },
    { p: line(ds.window.text) },
    { dl: ds.window.tokens.map(row) },
    { h: ds.colour.title },
    { p: line(ds.colour.text) },
    { h3: ds.colour.roles.title },
    { dl: ds.colour.roles.rows.map(([name, use, light, dark]): [string, string] => [`--color-${name}`, `${use}: ${light} light, ${dark} dark`]) },
    { h3: ds.colour.contrast.title },
    { ul: textPairs.map((x): Bit[] => [`${x.name}, ${x.mode}: ${ratio(x.fg, x.bg)}`]) },
    { h3: ds.colour.ansi.title },
    { p: line(ds.colour.ansi.text) },
    {
      ul: (Object.keys(tokens.ansi) as Ansi[]).map((name): Bit[] => {
        const v = tokens.ansi[name];
        return [
          { ansi: name },
          `: ${v.light} on white, ${ratio(v.light, tokens.color.paper)}; ${v.dark} on the dark page, ${ratio(v.dark, tokens.dark.paper)}, and on a drawn terminal, ${ratio(v.dark, tokens.dark.editor)}`,
        ];
      }),
    },
    { h3: ds.colour.types.title },
    { p: line(ds.colour.types.text) },
    { ul: (Object.keys(tokens.kind) as ProjectType[]).map((type): Bit[] => [{ type }, " ", { muted: tokens.kind[type] }]) },
    { h: ds.type.title },
    { p: line(ds.type.text) },
    { dl: tokens.type.hero.map((h): [string, string] => [h.minWidth === 0 ? "Any width" : `From ${h.minWidth}px`, `${h.size} / ${h.line}px`]) },
    { h3: ds.type.weightsTitle },
    { ul: ds.type.weights.map(([name, use]): Bit[] => [`${name} ${tokens.weight[name]}: ${use}`]) },
    { h: ds.space.title },
    { dl: Object.entries(tokens.space).map(([name, v]): [string, string] => [`--space-${name}`, v]) },
    { p: [ds.space.gutters] },
    { p: [ds.space.cards] },
    { h: ds.focus.title },
    { p: line(ds.focus.text) },
    { h: ds.parts.title },
    { p: line(ds.parts.text) },
    { ul: ds.parts.glyphs.map(([k, means]): Bit[] => [{ glyph: tokens.claude.glyph[k] }, " ", { code: `--glyph-${k}` }, `: ${means}`]) },
    { p: ["This window is drawn with them; each is on its own, live, on ", { link: "its page", href: `${page}#parts` }, "."] },
    { h: ds.diagrams.title },
    { p: line(ds.diagrams.text) },
    { h3: ds.diagrams.rulesTitle },
    { ol: ds.diagrams.rules.map(([lead, rest]): Bit[] => [{ strong: lead }, rest]) },
    { p: ["A drawing in this language is on ", { link: "its page", href: `${page}#diagrams` }, ", drawn with the real component."] },
    { h3: ds.diagrams.valuesTitle },
    { dl: ds.diagrams.values.map(([name, value, use]): [string, string] => [name, `${value}: ${use}`]) },
    { h: ds.motion.title },
    { p: line(ds.motion.text) },
    { h: ds.bonus.title },
    { p: line(ds.bonus.text) },
    { links: [{ label: ds.bonus.link, href: "/word-ascii/" }] },
    { h: "See it" },
    { links: [{ label: "The full page, with its swatches, the parts live and a drawing", href: page }] },
  ];
  return { page, title: ds.title, sub: [ds.description], body };
}

/** The Word-ASCII skill: how to get it, install it and use it; its pictures stay on its page. */
function skill(): Printout {
  const page = "/word-ascii/";
  const pictures = [...wa.examples.avatars, ...wa.examples.covers];
  const body: Block[] = [
    { p: [wa.lead] },
    { links: [{ label: `${wa.zip.label} (ZIP, ${wa.zip.size})`, href: wa.zip.href, download: true }] },
    { h: wa.examples.title },
    { ul: pictures.map((e): Bit[] => (e.full ? [e.caption, " · ", { link: wa.examples.fullLabel, href: e.full }] : [e.caption])) },
    { p: ["The pictures themselves are on ", { link: "its page", href: `${page}#examples` }, "."] },
    { h: wa.make.title },
    { ul: wa.make.items.map((t): Bit[] => [t]) },
    { h: wa.install.title },
    ...wa.install.paragraphs.map((t): Block => ({ p: line(t) })),
    { h: wa.use.title },
    { p: [wa.use.intro] },
    { ul: wa.use.prompts.map((t): Bit[] => [t]) },
    { p: line(wa.use.words) },
    { p: line(wa.use.style.intro) },
    { ul: wa.use.style.items.map(line) },
    { p: line(wa.use.profile) },
    { h: wa.fonts.title },
    { p: line(wa.fonts.text) },
    { ul: wa.fonts.items.map((t): Bit[] => [t]) },
    { h: "See it" },
    { links: [fullPage(page, pictures.length)] },
  ];
  return { page, title: wa.title, sub: line(wa.note), body };
}

/**
 * The printout of a page here, by its address ("/work/", "/work/voy/", "/cv/", "/design-system/", "/word-ascii/");
 * null for a page that doesn't print.
 */
export function printout(page: string): Printout | null {
  if (page === "/work/") return work();
  if (page === "/cv/") return curriculum();
  if (page === "/design-system/") return styleGuide();
  if (page === "/word-ascii/") return skill();
  const slug = /^\/work\/([a-z0-9-]+)\/$/.exec(page)?.[1];
  if (!slug) return null;
  const c = caseStudies.find((x) => x.slug === slug);
  if (c) return study(c);
  const p = ownProject(slug);
  return p ? project(p) : null;
}
