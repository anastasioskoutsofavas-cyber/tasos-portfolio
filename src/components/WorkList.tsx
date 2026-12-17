import Link from "next/link";
import { workList } from "@/content/work-list";
import { WorkViewSwitch } from "./WorkViewSwitch";
import s from "./WorkList.module.css";

/**
 * All the work on the dark pane, case studies first, every item alike: its name opens its page here, where its
 * pictures and its links are. As a list, each item is a numbered line: its name, then its types (each in its colour
 * and written out) and what was done. The switch above lays the same items out as cards, a periodic table of
 * projects: each card its number, its two-letter symbol in its first type's colour, its name and its types.
 */
export function WorkList() {
  return (
    <>
      <WorkViewSwitch />
      <ul role="list" className={s.list}>
        {workList().map((w, i) => (
          <li key={w.key} className={s.item} data-kind={w.types[0]}>
            <span className={s.number} data-number="" aria-hidden="true">
              {i + 1}
            </span>
            <span className={s.symbol} data-symbol="" aria-hidden="true">
              {w.symbol}
            </span>
            <Link className={s.name} href={w.href}>
              {w.name}
            </Link>
            <p className={s.tags}>
              {w.types.map((t) => (
                <span key={t} className={s.type} data-type={t}>
                  {t}
                </span>
              ))}
              <span className={s.did}>{w.tags.join(", ")}</span>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
