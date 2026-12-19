import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { RichText } from "@/components/RichText";
import { wordAscii as w, type Example } from "@/content/word-ascii";
import { pageMeta } from "@/lib/page-meta";
import s from "./page.module.css";

export const metadata: Metadata = pageMeta("/word-ascii/", {
  title: w.title,
  description: w.lead,
});

function Figure({ e, first }: { e: Example; first?: boolean }) {
  return (
    <figure className={s.figure}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized pictures */}
      <img
        src={e.src}
        width={e.width}
        height={e.height}
        alt={e.alt}
        loading={first ? "eager" : "lazy"}
        decoding="async"
      />
      <figcaption className={s.caption}>
        {e.caption}
        {e.full ? (
          <>
            {" · "}
            <a href={e.full}>{w.examples.fullLabel}</a>
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}

/**
 * The word-ASCII skill, free to download: the README's words, the zip, and pictures made with it. Its words live in
 * src/content/word-ascii.ts, which the terminal prints too.
 */
export default function WordAsciiPage() {
  return (
    <>
      <main id="main" className={`${s.main} gutter`}>
        <header className={s.header}>
          <h1>{w.title}</h1>
          <p className={s.lead}>{w.lead}</p>
          <p className={s.note}>
            <RichText text={w.note} />
          </p>
          <p>
            <a className={s.download} href={w.zip.href} download type="application/zip">
              <span className={s.label}>{w.zip.label}</span> <span className={s.size}>(ZIP, {w.zip.size})</span>
            </a>
          </p>
        </header>

        <section className={s.section} aria-labelledby="examples">
          <h2 id="examples">{w.examples.title}</h2>
          <ul role="list" className={s.avatars}>
            {w.examples.avatars.map((e, i) => (
              <li key={e.src}>
                <Figure e={e} first={i === 0} />
              </li>
            ))}
          </ul>
          <ul role="list" className={s.covers}>
            {w.examples.covers.map((e) => (
              <li key={e.src}>
                <Figure e={e} />
              </li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="make">
          <h2 id="make">{w.make.title}</h2>
          <ul role="list" className={s.list}>
            {w.make.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="install">
          <h2 id="install">{w.install.title}</h2>
          {w.install.paragraphs.map((p, i) => (
            <p key={i} className={s.measure}>
              <RichText text={p} />
            </p>
          ))}
        </section>

        <section className={s.section} aria-labelledby="use">
          <h2 id="use">{w.use.title}</h2>
          <p className={s.measure}>{w.use.intro}</p>
          <ul role="list" className={s.list}>
            {w.use.prompts.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className={s.measure}>
            <RichText text={w.use.words} />
          </p>
          <p className={s.measure}>
            <RichText text={w.use.style.intro} />
          </p>
          <ul role="list" className={s.list}>
            {w.use.style.items.map((t, i) => (
              <li key={i}>
                <RichText text={t} />
              </li>
            ))}
          </ul>
          <p className={s.measure}>
            <RichText text={w.use.profile} />
          </p>
        </section>

        <section className={s.section} aria-labelledby="fonts">
          <h2 id="fonts">{w.fonts.title}</h2>
          <p className={s.measure}>
            <RichText text={w.fonts.text} />
          </p>
          <ul role="list" className={s.list}>
            {w.fonts.items.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
