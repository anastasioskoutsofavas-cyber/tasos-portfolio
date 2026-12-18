import Link from "next/link";
import type { Project } from "@/content/projects";
import { projectLinks } from "@/content/site";
import { workList } from "@/content/work-list";
import { Footer } from "@/components/Footer";
import { imageSize } from "@/lib/image-size";
import s from "./page.module.css";

/** The next project with a page of its own, in the list's order; the last leads back to the first. */
function nextProject(slug: string) {
  const own = workList().filter((w) => !w.caseStudy);
  return own[(own.findIndex((w) => w.key === slug) + 1) % own.length];
}

/**
 * A project's own page, in the page's own light or dark throughout. It opens on its band: the project's types, its
 * name, what it is, its details and its first picture. Then what was done, any measured results, the rest of its
 * pictures and every way to see it. It wears its colours as its card does: its first type's on the article
 * (data-kind), each type's on its word.
 */
export function ProjectPage({ project: p }: { project: Project }) {
  const [cover, ...pictures] = p.images;
  const links = projectLinks(p);
  const next = nextProject(p.slug);
  const details: [string, string][] = [];
  if (p.kind) details.push(["Type", p.kind]);
  if (p.role) details.push(["Role", p.role]);
  if (p.dates) details.push(["Dates", p.dates]);
  if (p.commissionedBy) details.push(["Commissioned by", p.commissionedBy]);
  if (p.awards?.length) details.push(["Awards", p.awards.join(", ")]);

  return (
    <>
      <main id="main" className={s.main}>
        <article data-kind={p.types[0]}>
          <div className={`${s.band} gutter`} data-band="">
            <header className={s.header}>
              <p className={s.types}>
                {p.types.map((t) => (
                  <span key={t} data-type={t}>
                    {t}
                  </span>
                ))}
              </p>
              <h1 className="display">{p.name}</h1>
              {p.summary && <p className={s.lead}>{p.summary}</p>}
              {details.length > 0 && (
                <dl className={s.meta}>
                  {details.map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </header>
            {cover && (
              <figure className={s.hero}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
                <img src={cover.src} alt={cover.alt} {...imageSize(cover.src)} />
              </figure>
            )}
          </div>

          <div className="gutter">
            <div className={s.body}>
              <section aria-labelledby="did" className={s.section}>
                <h2 id="did">What I did</h2>
                {p.did ? (
                  <ul>
                    {p.did.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{p.tags.join(", ")}.</p>
                )}
              </section>

              {p.scores && (
                <section aria-labelledby="results" className={s.section}>
                  <h2 id="results">Results</h2>
                  {p.scoresNote && <p>{p.scoresNote}</p>}
                  <dl className={s.scores}>
                    {p.scores.map((x) => (
                      <div key={x.label}>
                        <dt>{x.label}</dt>
                        <dd>{x.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {p.build && (
                <section aria-labelledby="build" className={s.section}>
                  <h2 id="build">The build</h2>
                  <p>{p.build.about}</p>
                  <div className={s.build}>
                    <iframe src={p.build.src} title={p.build.title} loading="lazy" />
                  </div>
                  <p>
                    {/* A page of its own, not one of the site's: a plain link, so Next.js doesn't look for it. */}
                    <a href={p.build.src} target="_blank" rel="noopener">
                      Open the build on its own
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </p>
                </section>
              )}

              {pictures.map((img) => (
                <figure key={img.src} className={s.figure}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
                  <img src={img.src} alt={img.alt} {...imageSize(img.src)} loading="lazy" decoding="async" />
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

            <nav aria-label="Projects" className={s.next}>
              <Link href={next.href}>
                Next: {next.name}
              </Link>
            </nav>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
