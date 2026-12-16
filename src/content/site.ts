import type { Project } from "./projects";

export const site = {
  name: "Anastasios (Tasos) Koutsofavas",
  shortName: "Tasos",
  role: "AI-first Design Engineer",
  url: "https://tasos.outboxed.net",
  location: "London, UK",
  linkedin: "https://www.linkedin.com/in/tasoskapa/",
  outboxed: "https://outboxed.net/",
  /** This site's public source code. Shown once the repository is public. */
  repoUrl: "https://github.com/anastasioskoutsofavas-cyber/tasos-portfolio" as string | null,
  /** Where the re-hosted copies of unpublished client sites live, once they are online. */
  archiveBase: "https://outboxed.net/work/" as string | null,
};

export type Site = typeof site;

/** Where a project links to: its live site, its re-hosted copy once online, or nowhere. */
export function projectHref(p: Project, s: Site = site): string | null {
  if (p.status === "live") return p.href ?? null;
  if (p.rehost && s.archiveBase) return `${s.archiveBase}${p.rehost}/`;
  return null;
}
