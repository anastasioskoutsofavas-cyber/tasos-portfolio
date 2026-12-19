"use client";

import { usePathname } from "next/navigation";
import { Nav } from "./Nav";

/**
 * The title bar, in the root layout: it marks the section of the page you are on, the work page as Work itself and a
 * project as inside Work, and names a page of its own by its path. The address is read with its closing slash,
 * however the router gives it.
 */
export function SiteNav() {
  const path = (usePathname() ?? "/").replace(/\/?$/, "/");
  const current =
    path === "/"
      ? "home"
      : path.startsWith("/work/")
        ? "work"
        : path.startsWith("/cv/")
          ? "cv"
          : path.startsWith("/design-system/")
            ? "system"
            : undefined;
  const title = path.startsWith("/word-ascii/") ? "~/word-ascii" : undefined;
  return <Nav current={current} inside={current === "work" && path !== "/work/"} title={title} />;
}
