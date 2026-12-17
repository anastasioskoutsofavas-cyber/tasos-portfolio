import Link from "next/link";
import { site } from "@/content/site";
import { ContactFlow } from "./ContactFlow";
import s from "./Footer.module.css";

/**
 * The page's last lines, drawn as Claude Code's: between grey rules, where its input sits, the footer's questions
 * (the contact flow); then the command that clones this site's code, and the status line, which lists LinkedIn and
 * the free Word-ASCII skill as Claude Code's status line lists its items. It is set as the hero window is.
 */
export function Footer() {
  const repo = site.repoUrl;
  return (
    <footer className={`${s.footer} gutter on-dark`}>
      <ContactFlow />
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
        · <Link href="/word-ascii/">Word-ASCII skill</Link> (free)
      </p>
    </footer>
  );
}
