import { caseStudies } from "./case-studies";
import { projects, type ProjectType } from "./projects";

export type { ProjectType };

const KIND_TYPES = { "AI pipeline": "ai-pipeline", Product: "product", "Design system": "design-system" } as const;

export type WorkItem = {
  key: string;
  name: string;
  tags: string[];
  /** Its page here: the case study, or the project's own page. */
  href: string;
  caseStudy: boolean;
  /** One or more types, each in its colour and always written out. */
  types: ProjectType[];
};

/**
 * One list of all the work on the home page, every item linking to its own page here. The case studies come first,
 * in their order, each one like any other project; then Voy Webflow, the rest of the original site's projects in its
 * order, and outboxed.net's projects that it left out.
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
      types: [KIND_TYPES[c.kind]],
    };
  });
  const rest = projects
    .filter((p) => !listed.has(p.slug))
    .map((p): WorkItem => ({ key: p.slug, name: p.name, tags: p.tags, href: `/work/${p.slug}/`, caseStudy: false, types: p.types }));
  return [...studies, ...rest];
}
