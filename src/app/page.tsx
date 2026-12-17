import Link from "next/link";
import { preload } from "react-dom";
import { caseStudies } from "@/content/case-studies";
import { site } from "@/content/site";
import { CaseCard } from "@/components/CaseCard";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { WorkList } from "@/components/WorkList";
import { AsciiPortrait } from "@/components/hero/AsciiPortrait";
import s from "./page.module.css";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: site.name,
    alternateName: "Tasos Koutsofavas",
    jobTitle: site.role,
    url: site.url,
    sameAs: [site.linkedin],
    address: { "@type": "PostalAddress", addressLocality: "London", addressCountry: "GB" },
    knowsAbout: ["Design systems", "Design engineering", "TypeScript", "React", "Next.js", "Astro", "Webflow", "Agentic workflows"],
  },
};

/** The hero's word-portrait draws in JetBrains Mono (see globals.css). Only the 700 is preloaded; the 400 and 800 load when the portrait asks for them. */
const PORTRAIT_FONT_PRELOAD = "/fonts/jetbrains-mono-latin-700.woff2";

export default function Home() {
  // crossOrigin is required: font fetches are CORS, and a preload without it is thrown away and fetched again.
  preload(PORTRAIT_FONT_PRELOAD, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <>
      <Nav current="home" />
      <main id="main" className={s.main}>
        <header className={`${s.hero} gutter`}>
          <h1 className={`${s.statement} display`}>
            Hello! I’m an <Link href="/cv/">AI-first Design Engineer</Link> and the founder of{" "}
            <a href={site.outboxed}>Outboxed</a>, in London. I bridge design and development with a systematic approach to
            Form &amp; Function.
          </h1>
          <AsciiPortrait />
        </header>

        <section aria-labelledby="selected-work" className={`${s.cases} gutter`}>
          <h2 id="selected-work" className={s.heading}>
            Selected work
          </h2>
          <ul role="list" className={s.grid}>
            {caseStudies.map((c, i) => (
              <li key={c.slug}>
                <CaseCard study={c} wide={i === 0} />
              </li>
            ))}
          </ul>
        </section>

        <section id="work" aria-labelledby="all-projects" className={`${s.panel} gutter`}>
          <h2 id="all-projects" className={s.panelHeading}>
            All projects
          </h2>
          <WorkList />
        </section>
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
