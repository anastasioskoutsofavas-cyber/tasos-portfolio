/**
 * A link to the page you're on, or to a section of it, such as Work on the work page. Next.js ignores a link to the
 * address the page is already at: when the nav's Work went to the home page's #work, asking for the work again after
 * scrolling away did nothing (the owner clicked Work and stayed put), and home page typed on the home page did nothing
 * either.
 * sectionHere names where such a link goes, its section, or "" for the page's top (as # is in HTML), so the link can
 * go there itself; every other link is left to Next.js, which handles it.
 */
export function sectionHere(href: string, here: { href: string }): string | null {
  const at = new URL(here.href);
  const to = new URL(href, at);
  if (to.href !== at.href) return null;
  return decodeURIComponent(to.hash.slice(1));
}

/** Goes where a link goes when the page is already at its address: its section, or the page's top; true when it did. */
export function toSectionHere(href: string): boolean {
  const id = sectionHere(href, window.location);
  if (id === null) return false;
  if (id === "") {
    window.scrollTo(0, 0);
    return true;
  }
  const section = document.getElementById(id);
  if (!section) return false;
  section.scrollIntoView();
  return true;
}
