import { caseStudies } from "./case-studies";
import { projects } from "./projects";
import { projectHref } from "./site";

/** What kind of work an item is: its colour and label in the list, from Cursor's syntax palette. */
export type ProjectType = "ai-pipeline" | "product" | "design-system" | "website";

const KIND_TYPES = { "AI pipeline": "ai-pipeline", Product: "product", "Design system": "design-system" } as const;

/** A project without a case study is a design system when its name or tags say so; otherwise a website. */
function projectType(name: string, tags: string[]): ProjectType {
  return /design system/i.test([name, ...tags].join(" ")) ? "design-system" : "website";
}

export type WorkItem = {
  key: string;
  name: string;
  tags: string[];
  /** Where the name links: a case study on this site, a live or re-hosted site, or nowhere when offline. */
  href: string | null;
  caseStudy: boolean;
  /** The picture shown behind the list on hover; null for a study with no screens, which shows its drawing. */
  preview: string | null;
  type: ProjectType;
};

/**
 * One list of all the work on the home page. The case studies come first, in their order, each one like any other
 * project but linking to its page here; then the rest of the original site's projects, in its order.
 */
export function workList(): WorkItem[] {
  const listed = new Set(caseStudies.flatMap((c) => (c.listedAs ? [c.listedAs] : [])));
  const studies = caseStudies.map((c): WorkItem => {
    const p = c.listedAs ? projects.find((q) => q.slug === c.listedAs) : undefined;
    if (c.listedAs && !p) throw new Error(`case study ${c.slug} is listed as missing project ${c.listedAs}`);
    if (!p && !c.tags) throw new Error(`case study ${c.slug} needs tags for the work list`);
    return {
      key: c.slug,
      name: p?.name ?? c.title,
      tags: p?.tags ?? c.tags!,
      href: `/work/${c.slug}/`,
      caseStudy: true,
      preview: p ? `/previews/${p.slug}.webp` : (c.cover?.src ?? null),
      type: KIND_TYPES[c.kind],
    };
  });
  const rest = projects
    .filter((p) => !listed.has(p.slug))
    .map((p): WorkItem => ({ key: p.slug, name: p.name, tags: p.tags, href: projectHref(p), caseStudy: false, preview: `/previews/${p.slug}.webp`, type: projectType(p.name, p.tags) }));
  return [...studies, ...rest];
}
