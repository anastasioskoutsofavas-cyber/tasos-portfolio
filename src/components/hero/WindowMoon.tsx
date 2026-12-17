"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon } from "@/components/MoonIcon";
import { isOneColour } from "@/lib/colours";
import { isDark, isTurned, onLook, setTurned } from "@/lib/theme";
import { windowIsDark } from "@/tokens/tokens";
import s from "./hero-window.module.css";

const windowDark = () => windowIsDark({ dark: isDark(), one: isOneColour(), turned: isTurned() });

/**
 * The terminal window's own dark mode switch, in its title bar's far corner: the site's moon, for the window alone.
 * It turns the window from its usual face to the other; the site's moon and one colour still turn it as well. Its
 * fill follows the window's face in CSS (--flip-moon), so it is right from the first paint; aria-checked (the window
 * is dark) follows once the page has run, from the server's guess of the usual light page.
 */
export function WindowMoon() {
  const dark = useSyncExternalStore(onLook, windowDark, () => true);
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Terminal dark mode" className={s.moon} onClick={() => setTurned(!isTurned())}>
      <MoonIcon />
    </button>
  );
}
