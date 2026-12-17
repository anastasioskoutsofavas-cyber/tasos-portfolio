"use client";

import { useSyncExternalStore } from "react";
import { isDark, onTheme, setDark } from "@/lib/theme";
import { MoonIcon } from "./MoonIcon";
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
      <MoonIcon />
    </button>
  );
}
