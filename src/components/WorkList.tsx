import { projects } from "@/content/projects";
import { projectHref } from "@/content/site";
import { imageSize } from "@/lib/image-size";
import s from "./WorkList.module.css";

/**
 * All projects on the blue panel. On wide screens a project's screenshot appears
 * while its name is hovered or focused: plain CSS, no script, no animation.
 */
export function WorkList() {
  return (
    <ul role="list" className={s.list}>
      {projects.map((p) => {
        const href = projectHref(p);
        const nameClass = `${s.name} display ${p.font === "trebuchet" ? s.trebuchet : ""}`;
        return (
          <li key={p.slug} className={s.item}>
            {href ? (
              <a className={nameClass} href={href} target="_blank" rel="noopener noreferrer">
                {p.name}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : (
              <p className={nameClass}>
                {p.name} <span className={s.offline}>Offline</span>
              </p>
            )}
            <p className={s.tags}>{p.tags.join(", ")}</p>
            <figure className={s.preview} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp */}
              <img src={`/previews/${p.slug}.webp`} alt="" {...imageSize(`/previews/${p.slug}.webp`)} loading="lazy" decoding="async" />
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
