/**
 * A link to a section of the page you're on, such as the nav's Work (/#work). Next.js ignores a link to the address
 * the page is already at, so once the address ended in #work, asking for the work again after scrolling away did
 * nothing (the owner clicked Work and stayed put). sectionHere names the section when a link is to that same
 * address, so the link can scroll there itself; every other link is left to Next.js, which handles it.
 */
export function sectionHere(href: string, here: { href: string }): string | null {
  const at = new URL(here.href);
  const to = new URL(href, at);
  if (!to.hash || to.href !== at.href) return null;
  return decodeURIComponent(to.hash.slice(1));
}

/** Brings the section into view when the page is already at the link's address; true when it did. */
export function toSectionHere(href: string): boolean {
  const id = sectionHere(href, window.location);
  const section = id ? document.getElementById(id) : null;
  if (!section) return false;
  section.scrollIntoView();
  return true;
}
