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
  /** Two letters from its name, as the periodic table gives each element: its card's symbol. */
  symbol: string;
};

/**
 * Each item's symbol, never the same twice: the brand's first two letters (past "Design System for", "The" and a web
 * address's ending); if an item before it has them, its first letter and a later word's initial; else its first
 * letter and the next of its letters that is still free.
 */
function symbols(names: string[]): string[] {
  const taken = new Set<string>();
  return names.map((name) => {
    const brand = name
      .replace(/^(design system for|the) /i, "")
      .replace(/ design system$/i, "")
      .replace(/\.(com|io|fm|ai)$/i, "");
    const words = brand
      .split(/[\s-]+/)
      .map((w) => w.replace(/[^a-z]/gi, ""))
      .filter(Boolean);
    const first = words[0][0].toUpperCase();
    const seconds = [...words[0].slice(1, 2), ...words.slice(1).map((w) => w[0]), ...words.join("").slice(1)];
    const symbol = seconds.map((c) => first + c.toLowerCase()).find((c) => !taken.has(c));
    if (!symbol) throw new Error(`no free symbol for ${name}`);
    taken.add(symbol);
    return symbol;
  });
}

/**
 * One list of all the work on the home page, every item linking to its own page here. The case studies come first,
 * in their order, each one like any other project; then Voy Webflow, the rest of the original site's projects in its
 * order, and outboxed.net's projects that it left out.
 */
export function workList(): WorkItem[] {
  const listed = new Set(caseStudies.flatMap((c) => (c.listedAs ? [c.listedAs] : [])));
  const studies = caseStudies.map((c): Omit<WorkItem, "symbol"> => {
    const p = c.listedAs ? projects.find((q) => q.slug === c.listedAs) : undefined;
    if (c.listedAs && !p) throw new Error(`case study ${c.slug} is listed as missing project ${c.listedAs}`);
    if (!p && !c.tags) throw new Error(`case study ${c.slug} needs tags for the work list`);
    return {
      key: c.slug,
      name: p?.name ?? c.title,
      tags: p?.tags ?? c.tags!,
      href: `/work/${c.slug}/`,
      caseStudy: true,
      types: [KIND_TYPES[c.kind], ...(c.also ?? [])],
    };
  });
  const rest = projects
    .filter((p) => !listed.has(p.slug))
    .map((p): Omit<WorkItem, "symbol"> => ({ key: p.slug, name: p.name, tags: p.tags, href: `/work/${p.slug}/`, caseStudy: false, types: p.types }));
  const items = [...studies, ...rest];
  const marks = symbols(items.map((w) => w.name));
  return items.map((w, i) => ({ ...w, symbol: marks[i] }));
}
