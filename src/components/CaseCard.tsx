import Link from "next/link";
import type { CaseStudy } from "@/content/case-studies";
import s from "./CaseCard.module.css";

/** A case study on the home page: the whole card is one link. `wide` is the card that spans the row. */
export function CaseCard({ study, wide = false }: { study: CaseStudy; wide?: boolean }) {
  return (
    <Link href={`/work/${study.slug}/`} className={wide ? `${s.card} ${s.wide}` : s.card}>
      <div className={s.media}>
        {study.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp
          <img src={study.cover.src} alt="" loading="lazy" decoding="async" />
        ) : (
          <div className={s.flow} aria-hidden="true">
            <span>Figma link</span>
            <span>Checks</span>
            <span>Webflow · React · Next.js · Astro</span>
          </div>
        )}
      </div>
      <p className={s.kind}>
        {study.kind} · {study.org}
      </p>
      <h3 className={s.title}>{study.title}</h3>
      <p className={s.summary}>{study.summary}</p>
    </Link>
  );
}
