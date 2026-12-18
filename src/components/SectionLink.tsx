"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { toSectionHere } from "@/lib/section";

/**
 * Next.js's Link, for a link that can be to the page you're on, or to a section of it (src/lib/section.ts): when the
 * page is already at the link's address, it goes there itself, the section or the page's top, which Next.js would
 * not. A click with a modifier key (a new tab or window) is left to the browser.
 */
export function SectionLink({ href, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (toSectionHere(href)) e.preventDefault();
  };
  return <Link href={href} onClick={click} {...rest} />;
}
