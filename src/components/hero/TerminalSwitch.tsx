"use client";

import { useSyncExternalStore } from "react";
import { matchesSite, onMatch, setMatch } from "@/lib/terminal-match";

/**
 * The terminal's circle, in its title bar's far corner on every screen (the nav keeps the moon): half filled while the
 * terminal is the site's opposite, filled whole while it agrees with the site. It turns the terminal alone; the moon
 * turns everything. Its look follows the page's `data-terminal` in CSS, so it is right from the first paint;
 * aria-checked follows once the page has run.
 */
export function TerminalSwitch({ className }: { className?: string }) {
  const matches = useSyncExternalStore(onMatch, matchesSite, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={matches}
      aria-label="Terminal matches the site"
      className={className}
      onClick={() => setMatch(!matches)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" />
      </svg>
    </button>
  );
}
