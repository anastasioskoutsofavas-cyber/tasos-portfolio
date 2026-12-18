import { site } from "@/content/site";
import { WEATHER_CREDIT } from "@/lib/weather";
import { SectionLink } from "./SectionLink";
import s from "./Footer.module.css";

/**
 * The page's last lines, drawn as Claude Code's: the command that clones this site's code, and the status line, which
 * lists LinkedIn and the free Word-ASCII skill as Claude Code's status line lists its items. It is set as the hero
 * window is. A message goes through the terminal, which asks for one when you type "message" (CommandLine).
 */
export function Footer() {
  const repo = site.repoUrl;
  return (
    <footer className={`${s.footer} gutter`}>
      {repo && (
        <p className={s.code}>
          git clone{" "}
          <a href={repo} target="_blank" rel="noopener noreferrer">
            {repo.replace(/^https:\/\//, "")}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <span className={s.comment}> # this site’s code</span>
        </p>
      )}
      <p className={s.status}>
        © 2026 {site.name} ·{" "}
        <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
        </a>{" "}
        · <SectionLink href="/word-ascii/">Word-ASCII skill</SectionLink> (free) · Weather by{" "}
        {/* The readings are CC BY 4.0: the window's title shows them on every page, so every page credits them. */}
        <a href={WEATHER_CREDIT.href} target="_blank" rel="noopener noreferrer">
          Open-Meteo<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </p>
    </footer>
  );
}
