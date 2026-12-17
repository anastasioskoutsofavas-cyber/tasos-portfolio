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

/** A way to see a project, said in words. */
export type ProjectLink = { label: string; href: string };

/** The words for a link to a project's own site: where it goes, or what it is when that says more. */
function visit(p: Project, href: string): string {
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, "");
  if (/(^|\.)youtu(\.be|be\.com)$/.test(host)) return "Watch it on YouTube";
  if (host === "linkedin.com") return `See ${p.name} on LinkedIn`;
  const path = url.pathname.replace(/\/+$/, "");
  return `Visit ${host}${path}`;
}

/**
 * Every way to see a project, each said in words: its own site or its re-hosted copy, then its page on outboxed.net,
 * then anything more. Only what is checked and allowed is in the data, so all of it can be linked.
 */
export function projectLinks(p: Project, s: Site = site): ProjectLink[] {
  const own = projectHref(p, s);
  const links: ProjectLink[] = [];
  if (own && own !== p.outboxed) {
    links.push(p.status === "live" ? { label: visit(p, own), href: own } : { label: "See the re-hosted copy", href: own });
  }
  if (p.outboxed) links.push({ label: "See it on outboxed.net", href: p.outboxed });
  return [...links, ...(p.links ?? [])];
}

/** Where a project links to: its live site, its re-hosted copy once online, or nowhere. */
export function projectHref(p: Project, s: Site = site): string | null {
  if (p.status === "live") return p.href ?? null;
  if (p.rehost && s.archiveBase) return `${s.archiveBase}${p.rehost}/`;
  return null;
}
