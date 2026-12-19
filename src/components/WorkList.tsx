import { IntentLink } from "@/components/IntentLink";
import { Fragment } from "react";
import { workList } from "@/content/work-list";
import type { WorkPage } from "@/lib/work-view";
import { WorkViewSwitch } from "./WorkViewSwitch";
import s from "./WorkList.module.css";

/** A web address may break before its ending (alexandroupolis / .com) on a narrow card, never inside its word. */
function Name({ name }: { name: string }) {
  const address = name.match(/^(.+)(\.[a-z]{2,4})$/);
  return address ? (
    <>
      {address[1]}
      <wbr />
      {address[2]}
    </>
  ) : (
    <>{name}</>
  );
}

/**
 * All the work, case studies first, every item alike: its name opens its page here, where its
 * pictures and its links are. As a list, each item is a numbered line: its name, then its types (each in its colour
 * and written out) and what was done. The switch above lays the same items out as cards, a periodic table of
 * projects: each card its number, its two-letter symbol in its first type's colour, its name and its types. The
 * page it is on says which it opens as (src/lib/work-view.ts): the work page the cards, the home page the list.
 */
export function WorkList({ page }: { page: WorkPage }) {
  return (
    <>
      <WorkViewSwitch page={page} />
      <ul role="list" className={s.list}>
        {workList().map((w, i) => (
          <li key={w.key} className={s.item} data-kind={w.types[0]}>
            <span className={s.number} data-number="" aria-hidden="true">
              {i + 1}
            </span>
            <span className={s.symbol} data-symbol="" aria-hidden="true">
              {w.symbol}
            </span>
            <IntentLink className={s.name} href={w.href}>
              <Name name={w.name} />
            </IntentLink>
            <p className={s.tags}>
              {/* A real space after each type, so a phone's line can break between them. */}
              {w.types.map((t) => (
                <Fragment key={t}>
                  <span className={s.type} data-type={t}>
                    {t}
                  </span>{" "}
                </Fragment>
              ))}
              <span className={s.did}>{w.tags.join(", ")}</span>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
