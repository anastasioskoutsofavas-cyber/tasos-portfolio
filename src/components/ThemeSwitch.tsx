"use client";

import { useSyncExternalStore } from "react";
import { isDark, onTheme, setDark } from "@/lib/theme";
import s from "./Nav.module.css";

/**
 * The title bar's dark mode switch: a moon, drawn as an outline while the site is light and filled while it is
 * dark. Its look follows the page's `data-theme` in CSS, so it is right from the first paint; its state for
 * assistive tech (aria-checked) follows once the page has run.
 */
export function ThemeSwitch() {
  const dark = useSyncExternalStore(onTheme, isDark, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className={s.theme}
      onClick={() => setDark(!dark)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.5 14.1A8.5 8.5 0 1 1 9.9 3.5a6.6 6.6 0 0 0 10.6 10.6Z" />
      </svg>
    </button>
  );
}
