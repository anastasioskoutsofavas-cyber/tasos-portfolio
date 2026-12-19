import type { MetadataRoute } from "next";
import { site } from "@/content/site";

// Written once, at build time: the site is a static export.
export const dynamic = "force-static";

/** Every search engine is welcome everywhere. A page that shouldn't be listed says so itself (noindex). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` };
}
