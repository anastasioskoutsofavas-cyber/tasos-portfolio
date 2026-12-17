import Link from "next/link";
import { site } from "@/content/site";
import { ColoursSwitch } from "./ColoursSwitch";
import { ThemeSwitch } from "./ThemeSwitch";
import s from "./Nav.module.css";

type Section = "home" | "work" | "cv" | "system";

/**
 * The fixed top bar: status dot, name, the three sections, a way to get in touch and the dark mode switch. `current` marks
 * where you are: the page itself ("page"), or, on a case study, the Work section it belongs to ("true").
 */
export function Nav({ current }: { current?: Section }) {
  const here = (section: Section, value: "page" | "true" = "page") => (current === section ? value : undefined);
  const path = current === "work" ? "~/work" : current === "cv" ? "~/cv" : current === "system" ? "~/system" : "~";
  return (
    <header className={s.bar} data-navbar="">
      <span className={s.lights} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className={s.title} aria-hidden="true">
        {path} — zsh
      </span>
      <nav aria-label="Main" className={s.nav}>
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
        <a href={site.linkedin} className={`${s.link} ${s.action}`} target="_blank" rel="noopener noreferrer">
          Contact
        </a>
      </nav>
      <ColoursSwitch className={s.colours} />
      <ThemeSwitch />
    </header>
  );
}
