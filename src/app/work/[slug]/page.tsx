import type { Metadata } from "next";
import { IntentLink } from "@/components/IntentLink";
import { notFound } from "next/navigation";
import { caseStudies, type CaseStudy } from "@/content/case-studies";
import { ownProject, studyDetails, studyLinks } from "@/content/work-pages";
import { workList } from "@/content/work-list";
import { Footer } from "@/components/Footer";
import { AgentLoop, FigmaLoop, FixLoop } from "@/components/drawings/AgentLoop";
import { MoneyFlow } from "@/components/drawings/MoneyFlow";
import { PipelineStrip } from "@/components/drawings/PipelineStrip";
import { PluginPanel } from "@/components/drawings/PluginPanel";
import { SkillsTerminal } from "@/components/drawings/SkillsTerminal";
import { imageSize } from "@/lib/image-size";
import { pageMeta } from "@/lib/page-meta";
import { ProjectPage } from "./ProjectPage";
import s from "./page.module.css";

export const dynamicParams = false;

/** Every item in the home page's list has a page here: each case study, and each project a study doesn't tell. */
export function generateStaticParams() {
  return workList().map((w) => ({ slug: w.key }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies.find((c) => c.slug === slug);
  const path = `/work/${slug}/`;
  // Whose work it is, after its title, only when that says something more: never "samothraki.com, samothraki.com".
  if (study)
    return pageMeta(path, { title: study.org === study.title ? study.title : `${study.title}, ${study.org}`, description: study.summary });
  const project = ownProject(slug);
  return project ? pageMeta(path, { title: project.name, description: project.summary ?? project.tags.join(", ") }) : {};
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
  const links = studyLinks(study);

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
                {studyDetails(study).map(([term, value]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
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
                          <IntentLink href={l.href}>{l.label}</IntentLink>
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
              <IntentLink href={`/work/${next.slug}/`}>
                Next: {next.title}
              </IntentLink>
            </nav>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
