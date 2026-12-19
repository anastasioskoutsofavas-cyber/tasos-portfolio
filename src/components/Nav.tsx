import { site } from "@/content/site";
import { SectionLink } from "./SectionLink";
import { ThemeSwitch } from "./ThemeSwitch";
import s from "./Nav.module.css";

type Section = "home" | "work" | "cv" | "system";

/**
 * The fixed top bar: status dot, name, the three sections and the dark mode switch; a message goes through the
 * terminal, which asks for one when you type "message" (CommandLine). `current` marks where you are: the section's
 * own page ("page"), or, `inside` it, as a project is inside Work, the section it belongs to ("true"). The title is
 * the section's path, or `title`, the path of a page of its own that no section holds (the Word-ASCII skill's).
 */
export function Nav({ current, inside = false, title }: { current?: Section; inside?: boolean; title?: string }) {
  const here = (section: Section) => (current === section ? (inside ? "true" : "page") : undefined);
  const path = title ?? (current === "work" ? "~/work" : current === "cv" ? "~/cv" : current === "system" ? "~/system" : "~");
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
        <SectionLink href="/" className={`${s.link} ${s.home}`} aria-current={here("home")}>
          {site.shortName}:
        </SectionLink>
        <SectionLink href="/work/" className={s.link} aria-current={here("work")}>
          Work
        </SectionLink>
        <SectionLink href="/cv/" className={s.link} aria-current={here("cv")}>
          CV
        </SectionLink>
        <SectionLink href="/design-system/" className={s.link} aria-current={here("system")}>
          System
        </SectionLink>
      </nav>
      <ThemeSwitch />
    </header>
  );
}
