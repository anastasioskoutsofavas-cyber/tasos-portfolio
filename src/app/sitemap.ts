import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { workList } from "@/content/work-list";

// Written once, at build time: the site is a static export.
export const dynamic = "force-static";

/**
 * Every page there is to find, each at the address it names as its own (src/lib/page-meta.ts): the site's pages, then
 * every project's. The pages that ask not to be listed (the contact page's answers, the not-found page, a project's
 * kept build) are left out.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/work/", "/cv/", "/design-system/", "/word-ascii/", ...workList().map((w) => `/work/${w.key}/`)];
  return pages.map((path) => ({ url: `${site.url}${path}` }));
}
