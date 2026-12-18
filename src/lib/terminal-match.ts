/**
 * Whether the terminal agrees with the site: the circle in its title bar. Half filled (the default), the terminal is
 * the site's opposite, dark on the light site and white on the dark; filled whole, it agrees, light with light and
 * dark with dark. The circle turns the terminal alone: the nav's moon turns the whole site and the terminal with it,
 * so a terminal that agrees goes on agreeing. The choice is kept in localStorage under MATCH_KEY and shown as
 * `data-terminal="matches"` on <html>.
 */
export const MATCH_KEY = "terminal";

/** Inlined in the root layout, as the theme's script is, so the terminal wears its face from the first paint. */
export const MATCH_SCRIPT = `(function(){try{if(localStorage.getItem("${MATCH_KEY}")==="matches")document.documentElement.setAttribute("data-terminal","matches")}catch(e){}})()`;

export const matchesSite = () => document.documentElement.dataset.terminal === "matches";

/** Calls `change` whenever the terminal comes to agree with the site or stops; returns the unsubscribe. */
export function onMatch(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-terminal"] });
  return () => mo.disconnect();
}

/** Lets the terminal agree with the site, or be its opposite, and keeps the choice for later visits. */
export function setMatch(matches: boolean) {
  if (matches) document.documentElement.dataset.terminal = "matches";
  else delete document.documentElement.dataset.terminal;
  try {
    localStorage.setItem(MATCH_KEY, matches ? "matches" : "opposite");
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}
