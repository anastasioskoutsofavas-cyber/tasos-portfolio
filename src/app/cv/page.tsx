import type { Metadata } from "next";
import cv from "@/content/cv.json";
import { roleTypes } from "@/content/cv-work";
import { cvPdf } from "@/lib/cv-pdf";
import { pageMeta } from "@/lib/page-meta";
import { Footer } from "@/components/Footer";
import s from "./page.module.css";

export const metadata: Metadata = pageMeta("/cv/", { title: "CV", description: cv.summary });

const dates = (r: { start: string; end: string }) => `${r.start} – ${r.end}`;

export default function CvPage() {
  return (
    <>
      <main id="main" className={`${s.main} gutter`}>
        <header className={s.header}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
          <img
            className={s.avatar}
            src="/avatar-320.webp"
            srcSet="/avatar-320.webp 320w, /avatar-640.webp 640w"
            sizes="(min-width: 768px) 160px, 112px"
            width={320}
            height={320}
            alt="Anastasios (Tasos) Koutsofavas, drawn in the letters of his name and Outboxed"
          />
          <h1>{cv.name}</h1>
          <p className={s.headline}>{cv.headline}</p>
          <p className={s.summary}>{cv.summary}</p>
          {/* The CV as a PDF: this page printed (scripts/cv-pdf.mjs). data-pdf keeps it out of the words the PDF is
              made from, as its size changes with each PDF, and out of the PDF itself. */}
          <p className={s.pdf}>
            <a href={cvPdf.href} download data-pdf="">
              {cvPdf.label}
            </a>
          </p>
        </header>

        <div className={s.grid}>
          <aside className={s.side} aria-label="Skills and background">
            <section aria-labelledby="skills" className={s.card}>
              <h2 id="skills">Skills</h2>
              {cv.skills.map((g) => (
                <div key={g.group} className={s.group}>
                  <h3>{g.group}</h3>
                  <ul role="list" className={s.pills}>
                    {g.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
            <section aria-labelledby="education" className={s.card}>
              <h2 id="education">Education</h2>
              <ul role="list" className={s.plain}>
                {cv.education.map((e) => (
                  <li key={e.qualification}>
                    <strong>{e.qualification}</strong>, {e.institution}, {e.year}
                  </li>
                ))}
              </ul>
              <h2>Certifications</h2>
              <ul role="list" className={s.plain}>
                {cv.certifications.map((c) => (
                  <li key={c.name}>
                    <strong>{c.name}</strong>, {c.issuer}, {c.year}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="contact" className={s.card}>
              <h2 id="contact">Contact</h2>
              <p>{cv.location}</p>
              <ul role="list" className={s.plain}>
                {cv.links.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer">
                      {l.label}
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </aside>

          <div className={s.story}>
            <section aria-labelledby="experience">
              <h2 id="experience" className={s.sectionTitle}>
                Experience
              </h2>
              <ol role="list" className={s.roles}>
                {cv.experience.map((r) => (
                  <li key={r.id} className={s.role} data-kind={roleTypes(r.id)[0]}>
                    <h3>{r.title}</h3>
                    <p className={s.where}>
                      {r.org}
                      {r.location ? ` · ${r.location}` : ""} · {dates(r)}
                    </p>
                    <p className={s.types}>
                      {roleTypes(r.id).map((t) => (
                        <span key={t} data-type={t}>
                          {t}
                        </span>
                      ))}
                    </p>
                    <ul>
                      {r.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </section>
            <section aria-labelledby="earlier">
              <h2 id="earlier" className={s.sectionTitle}>
                Earlier experience
              </h2>
              <ol role="list" className={s.earlier}>
                {cv.earlierRoles.map((r) => (
                  <li key={r.org + r.start}>
                    <strong>{r.title}</strong>, {r.org}
                    {"location" in r && r.location ? `, ${r.location}` : ""} · {dates(r)}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
