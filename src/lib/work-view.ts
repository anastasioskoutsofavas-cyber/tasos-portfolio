/**
 * The home page's work as cards or as a list. A visitor who never chose sees the cards from the tablet breakpoint up and
 * the list on a phone, and the view follows the window across that width; once they choose, their choice holds on any
 * screen for the rest of the visit. Every visit starts afresh, on the cards on a computer, as the owner asked: the
 * choice is kept in sessionStorage under VIEW_KEY (one tab's visit), not for good. The view is shown as
 * `data-work-view` on <html>, which the list's styles follow.
 */
export const VIEW_KEY = "work-view-choice";

export type WorkView = "list" | "cards";

/** The narrowest window the cards open on: the tablet breakpoint, one past the tokens' phone width (breakpoint.md). */
export const CARDS_FROM = 768;

/**
 * Inlined at the top of the root layout's body, as the theme's script is: it runs as the page is read, so the work is laid out
 * the right way from the first paint. A stored value other than a view, or storage the browser refuses, counts as no
 * choice; a browser without matchMedia gets the list.
 */
export const VIEW_SCRIPT = `(function(){var d=document.documentElement,m;function chosen(){try{var v=sessionStorage.getItem("${VIEW_KEY}");return v==="cards"||v==="list"?v:null}catch(e){return null}}function show(){d.setAttribute("data-work-view",chosen()||(m&&m.matches?"cards":"list"))}try{m=matchMedia("(min-width:${CARDS_FROM}px)");m.addEventListener("change",show)}catch(e){}show()})()`;

export const workView = (): WorkView => (document.documentElement.dataset.workView === "cards" ? "cards" : "list");

/** Calls `change` whenever the work turns from list to cards or back; returns the unsubscribe. */
export function onWorkView(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-work-view"] });
  return () => mo.disconnect();
}

/** Shows the work as a list or as cards, and keeps the choice for the rest of the visit. */
export function setWorkView(view: WorkView) {
  document.documentElement.dataset.workView = view;
  try {
    sessionStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}
