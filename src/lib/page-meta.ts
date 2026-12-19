/**
 * Each page's own address, for search engines and for a shared link. A page names the one URL it should be listed
 * under (its canonical) and the one its shared card links to (og:url), both on the site's address (metadataBase,
 * app/layout.tsx). The layout can't name them: a canonical set there would point every page at the home page.
 */
import type { Metadata } from "next";
import { site } from "@/content/site";

/** The card a shared link shows on every page: the site's name, its language and its picture. */
export const CARD = {
  type: "website",
  siteName: site.name,
  locale: "en_GB",
  images: ["/og.png"],
} satisfies Metadata["openGraph"];

/**
 * A page's metadata with its address: `path` as the site's pages end, with a slash ("/cv/"). The page's own sharing
 * tags replace the layout's whole, so the card comes with them; its title and description fill the card's.
 */
export function pageMeta(path: string, meta: Metadata = {}): Metadata {
  return { ...meta, alternates: { canonical: path }, openGraph: { ...CARD, url: path } };
}
