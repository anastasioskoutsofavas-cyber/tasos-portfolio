/**
 * Light or dark: the visitor's own choice, never the system's. The site is light until they switch dark mode on in
 * the title bar; the choice is kept in localStorage under THEME_KEY and shown as `data-theme` on <html>.
 */
export const THEME_KEY = "theme";

/**
 * Inlined in the root layout's head: it runs as the page is read, before the first paint, so a visitor who chose
 * dark never sees the light page flash first (Next's "Preventing Flash" guide).
 */
export const THEME_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;

export const isDark = () => document.documentElement.dataset.theme === "dark";

/** Calls `change` whenever the page turns light or dark; returns the unsubscribe. */
export function onTheme(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

/** Turns dark mode on or off, and keeps the choice for later visits. */
export function setDark(dark: boolean) {
  const theme = dark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}

/**
 * The terminal window's own moon. The window is the page's opposite in two tones and the page's own in one colour
 * (tokens.ts, windowIsDark); its moon turns it the other way, relative to that, so the site's moon still turns it
 * too. The turn is kept in localStorage under TERMINAL_KEY and shown as `data-terminal="turned"` on <html>.
 */
export const TERMINAL_KEY = "terminal";

/** Inlined in the root layout's head, so the window wears the right face from the first paint. */
export const TERMINAL_SCRIPT = `(function(){try{if(localStorage.getItem("${TERMINAL_KEY}")==="turned")document.documentElement.setAttribute("data-terminal","turned")}catch(e){}})()`;

export const isTurned = () => document.documentElement.dataset.terminal === "turned";

/** Turns the window from its usual face to the other, or back, and keeps the turn for later visits. */
export function setTurned(turned: boolean) {
  if (turned) document.documentElement.dataset.terminal = "turned";
  else delete document.documentElement.dataset.terminal;
  try {
    localStorage.setItem(TERMINAL_KEY, turned ? "turned" : "usual");
  } catch {
    // Storage blocked: the turn holds for this page only.
  }
}

/** Calls `change` whenever the page's light or dark, its tones or the window's turn change; returns the unsubscribe. */
export function onLook(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-colours", "data-terminal"] });
  return () => mo.disconnect();
}
