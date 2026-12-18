import type { CaseStudy } from "./case-studies";
import { projects, type Project } from "./projects";
import { projectHref, type ProjectLink } from "./site";
import { workList } from "./work-list";

/**
 * What a work page says beyond its content's own words: its details and its links, worked out once for the page
 * (src/app/work/[slug]) and for the terminal's printout of it (src/lib/printouts.ts), so the two can't disagree.
 */

/** The project whose own page this is, if it has one: in the list, and not told by a case study. */
export function ownProject(slug: string): Project | undefined {
  return workList().some((w) => w.key === slug && !w.caseStudy) ? projects.find((p) => p.slug === slug) : undefined;
}

/** A case study's details: its role, whose it is (a company, or a project of the owner's own), and its dates. */
export function studyDetails(study: CaseStudy): [string, string][] {
  return [
    ["Role", study.role],
    [study.cvRole && study.cvRole !== "samothraki" ? "Company" : "Project", study.org],
    ["Dates", study.dates],
  ];
}

/** A case study's links: its own, then the design system it links to, if it has one. */
export function studyLinks(study: CaseStudy): ProjectLink[] {
  const project = study.project ? projects.find((p) => p.slug === study.project) : undefined;
  const href = project ? projectHref(project) : null;
  return [...study.links, ...(href ? [{ label: `See the ${project!.name.replace(/^Design System for /, "")} design system`, href }] : [])];
}

/** A project's details, those it has: what kind of work, the role, the dates, who commissioned it and its awards. */
export function projectDetails(p: Project): [string, string][] {
  const details: [string, string][] = [];
  if (p.kind) details.push(["Type", p.kind]);
  if (p.role) details.push(["Role", p.role]);
  if (p.dates) details.push(["Dates", p.dates]);
  if (p.commissionedBy) details.push(["Commissioned by", p.commissionedBy]);
  if (p.awards?.length) details.push(["Awards", p.awards.join(", ")]);
  return details;
}
