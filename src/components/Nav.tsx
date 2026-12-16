import Link from "next/link";
import { site } from "@/content/site";
import { PillLink } from "./PillLink";
import s from "./Nav.module.css";

type Section = "home" | "work" | "cv" | "system";

/**
 * The fixed top bar: status dot, name, the three sections and a way to get in touch. `current` marks
 * where you are: the page itself ("page"), or, on a case study, the Work section it belongs to ("true").
 */
export function Nav({ current }: { current?: Section }) {
  const here = (section: Section, value: "page" | "true" = "page") => (current === section ? value : undefined);
  return (
    <header className={`${s.bar} gutter`}>
      <nav aria-label="Main" className={s.nav}>
        <span className={s.dot} aria-hidden="true" />
        <Link href="/" className={`${s.link} ${s.home}`} aria-current={here("home")}>
          {site.shortName}:
        </Link>
        <Link href="/#work" className={s.link} aria-current={here("work", "true")}>
          Work
        </Link>
        <Link href="/cv/" className={s.link} aria-current={here("cv")}>
          CV
        </Link>
        <Link href="/design-system/" className={s.link} aria-current={here("system")}>
          System
        </Link>
      </nav>
      <PillLink href={site.linkedin} external>
        Contact
      </PillLink>
    </header>
  );
}
