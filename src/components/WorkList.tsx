import Link from "next/link";
import { workList } from "@/content/work-list";
import s from "./WorkList.module.css";

/**
 * All the work on the dark pane, case studies first, every item alike: its name opens its page here, where its
 * pictures and its links are. Under the name, its types, each in its colour and written out, then what was done.
 */
export function WorkList() {
  return (
    <ul role="list" className={s.list}>
      {workList().map((w) => (
        <li key={w.key} className={s.item}>
          <Link className={s.name} href={w.href}>
            {w.name}
          </Link>
          <p className={s.tags}>
            {w.types.map((t) => (
              <span key={t} className={s.type} data-type={t}>
                {t}
              </span>
            ))}
            {w.tags.join(", ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
