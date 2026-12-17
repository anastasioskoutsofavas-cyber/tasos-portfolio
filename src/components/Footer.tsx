import Link from "next/link";
import { site } from "@/content/site";
import { ColoursSwitch } from "./ColoursSwitch";
import s from "./Footer.module.css";

/**
 * The page's last lines, drawn as Claude Code's input and status line: between grey rules, a prompt holding the
 * command that clones this site's code, then the status line, which also offers the free Word-ASCII skill as Claude
 * Code's status line lists its items. It is set as the hero window is. The footer's
 * questions (the contact flow) will take the prompt's place.
 */
export function Footer() {
  const repo = site.repoUrl;
  return (
    <footer className={`${s.footer} gutter on-dark`}>
      {repo && (
        <p className={s.prompt}>
          git clone{" "}
          <a href={repo} target="_blank" rel="noopener noreferrer">
            {repo.replace(/^https:\/\//, "")}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <span className={s.comment}> # this site’s code</span>
        </p>
      )}
      <p className={s.status}>
        © 2026 {site.name} · <Link href="/word-ascii/">Word-ASCII skill</Link> (free)
      </p>
      {/* A phone's title bar has no room for it. */}
      <ColoursSwitch className={s.colours} words />
    </footer>
  );
}
