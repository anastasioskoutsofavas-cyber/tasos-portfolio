import Link from "next/link";
import { site } from "@/content/site";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { WorkList } from "@/components/WorkList";
import { AsciiPortrait } from "@/components/hero/AsciiPortrait";
import { CommandLine } from "@/components/hero/CommandLine";
import { HeroWindow } from "@/components/hero/HeroWindow";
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

export default function Home() {
  return (
    <>
      <Nav current="home" />
      <main id="main" className={s.main}>
        <header className={`${s.hero} gutter`}>
          <AsciiPortrait />
          <HeroWindow>
            <h1>
              Hello! I’m an <Link href="/cv/">AI-first Design Engineer</Link> and the founder of{" "}
              <a href={site.outboxed}>Outboxed</a>. I bridge design and development with a systematic approach to
              Form &amp; Function.
            </h1>
            <CommandLine />
          </HeroWindow>
        </header>

        <section id="work" aria-labelledby="all-projects" className={`${s.panel} gutter on-dark`}>
          {/* No visible title: the panel goes straight to the list. Screen readers still hear the section's name. */}
          <h2 id="all-projects" className="visually-hidden">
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
