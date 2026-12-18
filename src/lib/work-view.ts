/**
 * The work as cards or as a list, on the two pages that show it. The work page (/work/) opens on the cards from the
 * tablet breakpoint up and on the list on a phone, and follows the window across that width; the home page opens its
 * work on the list, on any screen (the owner's call: the cards on the work page, the list on the home page). Once a
 * visitor chooses on a page, that page keeps their choice on any screen for the rest of the visit, and the other page
 * opens as it always does. Every visit starts afresh: the choices are kept in sessionStorage (one tab's visit), not
 * for good. The view of the page you're on is shown as `data-work-view` on <html>, which the list's styles follow.
 */
export type WorkView = "list" | "cards";

/** The pages that show the work: the home page, under its hero, and the work page, all of it. */
export type WorkPage = "home" | "work";

/** The work page's address. */
export const WORK_PAGE = "/work/";

/** Where the visit keeps each page's choice: the home page's where the one choice was kept before the work page. */
export const VIEW_KEYS: Readonly<Record<WorkPage, string>> = { home: "work-view-choice", work: "work-view-choice:work" };

/** The narrowest window the work page's cards open on: the tablet breakpoint, one past the tokens' phone width (breakpoint.md). */
export const CARDS_FROM = 768;

/** The view a page opens on for a visitor who hasn't chosen there: the work page's cards on a wide window, else the list. */
export const startView = (page: WorkPage, wide: boolean): WorkView => (page === "work" && wide ? "cards" : "list");

/**
 * Inlined at the top of the root layout's body, as the theme's script is: it runs as the page is read, so the work is
 * laid out the right way from the first paint. It knows the page by its address, the page's own file (index.html) as
 * well as its folder, and reads the address again whenever the window crosses the breakpoint, as the visitor may have
 * moved to another page by then. A stored value other than a view, or storage the browser refuses, counts as no
 * choice; a browser without matchMedia gets the list. A page that comes in without a reload sets its own view
 * (showWorkView), as this would.
 */
export const VIEW_SCRIPT = `(function(){var d=document.documentElement,m;function work(){return location.pathname.replace(/index\\.html$/,"")==="${WORK_PAGE}"}function chosen(){try{var v=sessionStorage.getItem(work()?"${VIEW_KEYS.work}":"${VIEW_KEYS.home}");return v==="cards"||v==="list"?v:null}catch(e){return null}}function show(){d.setAttribute("data-work-view",chosen()||(work()&&m&&m.matches?"cards":"list"))}try{m=matchMedia("(min-width:${CARDS_FROM}px)");m.addEventListener("change",show)}catch(e){}show()})()`;

export const workView = (): WorkView => (document.documentElement.dataset.workView === "cards" ? "cards" : "list");

/** Calls `change` whenever the work turns from list to cards or back; returns the unsubscribe. */
export function onWorkView(change: () => void): () => void {
  const mo = new MutationObserver(change);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-work-view"] });
  return () => mo.disconnect();
}

/** The view the visitor chose on this page this visit, if they did and the browser lets it be read. */
function chosen(page: WorkPage): WorkView | null {
  try {
    const v = sessionStorage.getItem(VIEW_KEYS[page]);
    return v === "cards" || v === "list" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Lays the work out as this page's view says, for a page that comes in without a reload (the head script set the
 * first page's): run before the page is drawn, so it never shows the last page's view.
 */
export function showWorkView(page: WorkPage) {
  const wide = typeof matchMedia === "function" && matchMedia(`(min-width:${CARDS_FROM}px)`).matches;
  document.documentElement.dataset.workView = chosen(page) ?? startView(page, wide);
}

/** Shows the page's work as a list or as cards, and keeps the choice for the rest of the visit, for this page. */
export function setWorkView(page: WorkPage, view: WorkView) {
  document.documentElement.dataset.workView = view;
  try {
    sessionStorage.setItem(VIEW_KEYS[page], view);
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}
