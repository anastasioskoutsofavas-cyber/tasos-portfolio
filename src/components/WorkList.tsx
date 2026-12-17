import Link from "next/link";
import { workList } from "@/content/work-list";
import { imageSize } from "@/lib/image-size";
import { PipelineStrip } from "./drawings/PipelineStrip";
import s from "./WorkList.module.css";

/**
 * All the work on the blue panel, case studies first, every item alike. A case study's name links to its page
 * here; a project's opens its site. On wide screens an item's screenshot appears while its name is hovered or
 * focused: plain CSS, no script, no animation. A study with no screens shows its drawing instead.
 */
export function WorkList() {
  return (
    <ul role="list" className={s.list}>
      {workList().map((w) => {
        const nameClass = `${s.name} display`;
        return (
          <li key={w.key} className={s.item}>
            {w.caseStudy && w.href ? (
              <Link className={nameClass} href={w.href}>
                {w.name}
              </Link>
            ) : w.href ? (
              <a className={nameClass} href={w.href} target="_blank" rel="noopener noreferrer">
                {w.name}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : (
              <p className={nameClass}>
                {w.name} <span className={s.offline}>Offline</span>
              </p>
            )}
            <p className={s.tags}>
              <span className={s.type} data-type={w.type}>
                {w.type}
              </span>
              {w.tags.join(", ")}
            </p>
            <figure className={s.preview} aria-hidden="true">
              {w.preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp
                <img src={w.preview} alt="" {...imageSize(w.preview)} loading="lazy" decoding="async" />
              ) : (
                <PipelineStrip compact />
              )}
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
