"use client";

import { usePathname } from "next/navigation";
import { Nav } from "./Nav";

/** The title bar, in the root layout: it marks the section of the page you are on. */
export function SiteNav() {
  const path = usePathname() ?? "/";
  const current =
    path === "/" || path === ""
      ? "home"
      : path.startsWith("/work/")
        ? "work"
        : path.startsWith("/cv")
          ? "cv"
          : path.startsWith("/design-system")
            ? "system"
            : undefined;
  return <Nav current={current} />;
}
