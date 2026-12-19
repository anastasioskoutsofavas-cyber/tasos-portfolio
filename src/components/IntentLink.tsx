"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Next.js's Link, loading its page only once a visitor shows they may open it: a pointer over it, the keyboard on it,
 * a finger on it. Next.js would load the page behind every link that comes into view, and with it whatever that page
 * preloads, such as an image this page doesn't draw. Once shown, Next.js's own loading takes over (prefetch null), so
 * the visit opens at once. The pattern is the one in Next.js's prefetching guide, with focus and touch added.
 */
export function IntentLink({ onMouseEnter, onFocus, onTouchStart, ...rest }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [shown, setShown] = useState(false);
  return (
    <Link
      {...rest}
      prefetch={shown ? null : false}
      onMouseEnter={(e) => {
        setShown(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setShown(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setShown(true);
        onTouchStart?.(e);
      }}
    />
  );
}
