import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies, type CaseStudy } from "@/content/case-studies";
import { projects } from "@/content/projects";
import { projectHref } from "@/content/site";
import { workList } from "@/content/work-list";
import { Footer } from "@/components/Footer";
import { AgentLoop, FigmaLoop, FixLoop } from "@/components/drawings/AgentLoop";
import { MoneyFlow } from "@/components/drawings/MoneyFlow";
import { PipelineStrip } from "@/components/drawings/PipelineStrip";
import { PluginPanel } from "@/components/drawings/PluginPanel";
import { SkillsTerminal } from "@/components/drawings/SkillsTerminal";
import { imageSize } from "@/lib/image-size";
import { ProjectPage } from "./ProjectPage";
import s from "./page.module.css";

export const dynamicParams = false;

/** Every item in the home page's list has a page here: each case study, and each project a study doesn't tell. */
export function generateStaticParams() {
  return workList().map((w) => ({ slug: w.key }));
}

/** The project whose own page this is, if it has one: in the list, and not told by a case study. */
function ownProject(slug: string) {
  return workList().some((w) => w.key === slug && !w.caseStudy) ? projects.find((p) => p.slug === slug) : undefined;
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies.find((c) => c.slug === slug);
  // Whose work it is, after its title, only when that says something more: never "samothraki.com, samothraki.com".
  if (study) return { title: study.org === study.title ? study.title : `${study.title}, ${study.org}`, description: study.summary };
  const project = ownProject(slug);
  return project ? { title: project.name, description: project.summary ?? project.tags.join(", ") } : {};
}

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const index = caseStudies.findIndex((c) => c.slug === slug);
  if (index >= 0) return <CaseStudyPage study={caseStudies[index]} next={caseStudies[(index + 1) % caseStudies.length]} />;
  const project = ownProject(slug);
  if (!project) notFound();
  return <ProjectPage project={project} />;
}

/** A case study: it opens on its band, as a project's page does, then tells the problem, the work and the proof. */
function CaseStudyPage({ study, next }: { study: CaseStudy; next: CaseStudy }) {
  // Its types, as the home page's list gives them: the first is the page's colour.
  const types = workList().find((w) => w.key === study.slug)!.types;
  const project = study.project ? projects.find((p) => p.slug === study.project) : undefined;
  const projectLink = project ? projectHref(project) : null;
  const links = [...study.links, ...(projectLink ? [{ label: `See the ${project!.name.replace(/^Design System for /, "")} design system`, href: projectLink }] : [])];

  return (
    <>
      <main id="main" className={s.main}>
        <article data-kind={types[0]}>
          <div className={`${s.band} gutter`} data-band="">
            <header className={s.header}>
              <p className={s.types}>
                {types.map((t) => (
                  <span key={t} data-type={t}>
                    {t}
                  </span>
                ))}
                <span className={s.org}>· {study.org}</span>
              </p>
              <h1 className="display">{study.title}</h1>
              <p className={s.lead}>{study.summary}</p>
              <dl className={s.meta}>
                <div>
                  <dt>Role</dt>
                  <dd>{study.role}</dd>
                </div>
                <div>
                  <dt>{study.cvRole && study.cvRole !== "samothraki" ? "Company" : "Project"}</dt>
                  <dd>{study.org}</dd>
                </div>
                <div>
                  <dt>Dates</dt>
                  <dd>{study.dates}</dd>
                </div>
              </dl>
              {study.note && <p className={s.note}>{study.note}</p>}
            </header>

            {study.images[0] && (
              <figure className={s.hero}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
                <img src={study.images[0].src} alt={study.images[0].alt} {...imageSize(study.images[0].src)} />
                {study.images[0].caption && <figcaption>{study.images[0].caption}</figcaption>}
              </figure>
            )}
          </div>

          <div className="gutter">
            <div className={s.body}>
              <section aria-labelledby="problem" className={s.section}>
                <h2 id="problem">The problem</h2>
                {study.problem.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>

              <section aria-labelledby="did" className={s.section}>
                <h2 id="did">What I did</h2>
                <ul>
                  {study.did.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </section>

              {study.diagram && (
                <section aria-labelledby="how" className={s.section}>
                  <h2 id="how">How it works</h2>
                  {study.diagram === "voy" ? (
                    <>
                      <PipelineStrip />
                      <SkillsTerminal />
                      <FigmaLoop />
                      <FixLoop />
                      <PluginPanel />
                      <AgentLoop />
                    </>
                  ) : (
                    <MoneyFlow />
                  )}
                </section>
              )}

              <section aria-labelledby="proof" className={s.section}>
                <h2 id="proof">The proof</h2>
                <ul className={s.proof}>
                  {study.proof.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>

              {study.images.slice(1).map((img) => (
                <figure key={img.src} className={s.figure}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
                  <img src={img.src} alt={img.alt} {...imageSize(img.src)} loading="lazy" decoding="async" />
                  {img.caption && <figcaption>{img.caption}</figcaption>}
                </figure>
              ))}

              {links.length > 0 && (
                <section aria-labelledby="see" className={s.section}>
                  <h2 id="see">See it</h2>
                  <ul className={s.links}>
                    {links.map((l) => (
                      <li key={l.href}>
                        {l.href.startsWith("/") ? (
                          <Link href={l.href}>{l.label}</Link>
                        ) : (
                          <a href={l.href} target="_blank" rel="noopener noreferrer">
                            {l.label}
                            <span className="visually-hidden"> (opens in a new tab)</span>
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <nav aria-label="Case studies" className={s.next}>
              <Link href={`/work/${next.slug}/`}>
                Next: {next.title}
              </Link>
            </nav>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
