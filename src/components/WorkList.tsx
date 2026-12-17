import Link from "next/link";
import { workList } from "@/content/work-list";
import s from "./WorkList.module.css";

/**
 * All the work on the dark pane, case studies first, every item alike. A case study's name links to its page here;
 * a project's opens its site. No pictures: a project's images belong on its own page.
 */
export function WorkList() {
  return (
    <ul role="list" className={s.list}>
      {workList().map((w) => {
        const nameClass = s.name;
        return (
          <li key={w.key} className={s.item}>
            {w.caseStudy && w.href ? (
              <Link className={nameClass} href={w.href}>
                {w.name}
              </Link>
            ) : w.href ? (
              <a
                className={nameClass}
                href={w.href}
                target="_blank"
                rel="noopener noreferrer"
              >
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
          </li>
        );
      })}
    </ul>
  );
}
