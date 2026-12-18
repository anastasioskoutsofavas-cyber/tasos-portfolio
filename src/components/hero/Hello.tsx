"use client";

import { useSyncExternalStore } from "react";
import { GREETING_WORDS, greetingFor } from "@/lib/greeting";

const still = () => () => {};
const now = () => greetingFor(new Date().getHours());
const built = () => "Hello!";

/**
 * The greeting's first words, by the visitor's time of day (src/lib/greeting.ts). The page is built saying hello, and
 * a script just after the window puts the right words in before the first paint; the site's code keeps them as they
 * are while it takes over the page, and a greeting drawn afterwards (coming back to the home page) has them at once.
 */
export function Hello() {
  const words = useSyncExternalStore(still, now, built);
  return (
    <span {...{ [GREETING_WORDS]: "" }} suppressHydrationWarning>
      {words}
    </span>
  );
}
