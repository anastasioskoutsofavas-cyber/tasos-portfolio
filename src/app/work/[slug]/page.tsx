import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies } from "@/content/case-studies";
import { projects } from "@/content/projects";
import { projectHref } from "@/content/site";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { AgentLoop, FigmaLoop, FixLoop } from "@/components/drawings/AgentLoop";
import { MoneyFlow } from "@/components/drawings/MoneyFlow";
import { PipelineStrip } from "@/components/drawings/PipelineStrip";
import { PluginPanel } from "@/components/drawings/PluginPanel";
import { SkillsTerminal } from "@/components/drawings/SkillsTerminal";
import { imageSize } from "@/lib/image-size";
import s from "./page.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies.find((c) => c.slug === slug);
  return study ? { title: `${study.title}, ${study.org}`, description: study.summary } : {};
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const index = caseStudies.findIndex((c) => c.slug === slug);
  if (index < 0) notFound();
  const study = caseStudies[index];
  const next = caseStudies[(index + 1) % caseStudies.length];
  const project = study.project ? projects.find((p) => p.slug === study.project) : undefined;
  const projectLink = project ? projectHref(project) : null;
  const links = [...study.links, ...(projectLink ? [{ label: `See the ${project!.name.replace(/^Design System for /, "")} design system`, href: projectLink }] : [])];

  return (
    <>
      <Nav current="work" />
      <main id="main" className={s.main}>
        <article className="gutter">
          <header className={s.header}>
            <p className={s.kind}>
              {study.kind} · {study.org}
            </p>
            <h1 className="display">{study.title}</h1>
            <p className={s.lead}>{study.summary}</p>
            <dl className={s.meta}>
              <div>
                <dt>Role</dt>
                <dd>{study.role}</dd>
              </div>
              <div>
                <dt>{study.cvRole === "samothraki" ? "Project" : "Company"}</dt>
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
            <Link href={`/work/${next.slug}/`} className="display">
              Next: {next.title}
            </Link>
          </nav>
        </article>
      </main>
      <Footer />
    </>
  );
}
