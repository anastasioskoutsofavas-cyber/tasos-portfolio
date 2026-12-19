import type { Metadata } from "next";
import { site } from "@/content/site";
import { Footer } from "@/components/Footer";
import { WorkList } from "@/components/WorkList";
import { AsciiPortrait } from "@/components/hero/AsciiPortrait";
import { pageMeta } from "@/lib/page-meta";
import s from "./page.module.css";

export const metadata: Metadata = pageMeta("/");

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

export default function Home() {
  return (
    <>
      <main id="main" className={s.main}>
        {/* The hero is the word-portrait; the site's Terminal window (in the layout) sits over it, holding the h1. */}
        <header className={`${s.hero} gutter`}>
          <AsciiPortrait />
        </header>

        <section id="work" aria-labelledby="all-projects" className={`${s.panel} gutter`}>
          {/* No visible title: the panel goes straight to the list. Screen readers still hear the section's name. */}
          <h2 id="all-projects" className="visually-hidden">
            All projects
          </h2>
          <WorkList page="home" />
        </section>
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
