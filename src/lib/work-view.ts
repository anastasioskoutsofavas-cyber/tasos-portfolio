/**
 * The home page's work as a list or as cards: the visitor's own choice, the list until they pick the cards. The
 * choice is kept in localStorage under VIEW_KEY and shown as `data-work-view` on <html>, which the list's styles follow.
 */
export const VIEW_KEY = "work-view";

export type WorkView = "list" | "cards";

/**
 * Inlined in the root layout's head, as the theme's script is: it runs as the page is read, so a visitor who chose
 * the cards never sees the list first.
 */
export const VIEW_SCRIPT = `(function(){try{if(localStorage.getItem("${VIEW_KEY}")==="cards")document.documentElement.setAttribute("data-work-view","cards")}catch(e){}})()`;

export const workView = (): WorkView => (document.documentElement.dataset.workView === "cards" ? "cards" : "list");

/** Calls `change` whenever the work turns from list to cards or back; returns the unsubscribe. */
export function onWorkView(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-work-view"] });
  return () => mo.disconnect();
}

/** Shows the work as a list or as cards, and keeps the choice for later visits. */
export function setWorkView(view: WorkView) {
  document.documentElement.dataset.workView = view;
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}
