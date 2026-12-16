import Link from "next/link";
import { site } from "@/content/site";
import { PillLink } from "./PillLink";
import s from "./Nav.module.css";

/** The fixed top bar: status dot, name, the three sections and a way to get in touch. */
export function Nav() {
  return (
    <header className={`${s.bar} gutter`}>
      <nav aria-label="Main" className={s.nav}>
        <span className={s.dot} aria-hidden="true" />
        <Link href="/" className={`${s.link} ${s.home}`}>
          {site.shortName}:
        </Link>
        <Link href="/#work" className={s.link}>
          Work
        </Link>
        <Link href="/cv/" className={s.link}>
          CV
        </Link>
        <Link href="/design-system/" className={s.link}>
          System
        </Link>
      </nav>
      <PillLink href={site.linkedin} external>
        Contact
      </PillLink>
    </header>
  );
}
