import { site } from "@/content/site";
import { PillLink } from "./PillLink";
import s from "./Footer.module.css";

/** Closing call to action, in the original site's footer style. */
export function Footer() {
  return (
    <footer className={`${s.footer} gutter`}>
      <p className={`${s.lead} display`}>Hiring a Design Engineer? Let’s talk.</p>
      <ul role="list" className={s.pills}>
        <li>
          <PillLink href={site.linkedin} variant="outline" external>
            LinkedIn
          </PillLink>
        </li>
        <li>
          <PillLink href="/cv/" variant="outline">
            CV
          </PillLink>
        </li>
        <li>
          <PillLink href="/design-system/" variant="outline">
            Design system
          </PillLink>
        </li>
        {site.repoUrl && (
          <li>
            <PillLink href={site.repoUrl} variant="outline" external>
              This site’s code
            </PillLink>
          </li>
        )}
      </ul>
      <p className={s.small}>
        © 2026 {site.name} · {site.location}
      </p>
    </footer>
  );
}
