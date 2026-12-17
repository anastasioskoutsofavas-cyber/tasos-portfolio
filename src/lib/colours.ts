/**
 * Two tones or one colour: the visitor's own choice. By default the site is two-toned (the dark pane under the hero,
 * the dark band on a project's page, the dark footer); in one colour every surface takes the page's own colours,
 * light or dark. The choice is kept in localStorage under COLOURS_KEY and shown as `data-colours="one"` on <html>.
 */
export const COLOURS_KEY = "colours";

/** Inlined in the root layout's head, as the theme's script is, so one colour is right from the first paint. */
export const COLOURS_SCRIPT = `(function(){try{if(localStorage.getItem("${COLOURS_KEY}")==="one")document.documentElement.setAttribute("data-colours","one")}catch(e){}})()`;

export const isOneColour = () => document.documentElement.dataset.colours === "one";

/** Calls `change` whenever the site turns to one colour or back; returns the unsubscribe. */
export function onColours(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-colours"] });
  return () => mo.disconnect();
}

/** Turns one colour on or off, and keeps the choice for later visits. */
export function setOneColour(one: boolean) {
  if (one) document.documentElement.dataset.colours = "one";
  else delete document.documentElement.dataset.colours;
  try {
    localStorage.setItem(COLOURS_KEY, one ? "one" : "two");
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}
