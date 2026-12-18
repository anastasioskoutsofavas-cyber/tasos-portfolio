/**
 * Light or dark: the visitor's own choice, never the system's. The site is light until they switch dark mode on in
 * the title bar; the choice is kept in localStorage under THEME_KEY and shown as `data-theme` on <html>.
 */
export const THEME_KEY = "theme";

/**
 * Inlined at the top of the root layout's body: it runs as the page is read, before the first paint, so a visitor who chose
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
