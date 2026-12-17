"use client";

import { useSyncExternalStore } from "react";
import { isOneColour, onColours, setOneColour } from "@/lib/colours";

/**
 * The one-colour switch: a circle half filled while the site is two-toned, filled whole once it is one colour. It sits
 * in the terminal window's title bar, in its far corner, on every screen (the owner's call: the nav keeps the moon).
 * Its look follows the page's `data-colours` in CSS, so it is right from the first paint; aria-checked follows once
 * the page has run.
 */
export function ColoursSwitch({ className }: { className?: string }) {
  const one = useSyncExternalStore(onColours, isOneColour, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={one}
      aria-label="One colour"
      className={className}
      onClick={() => setOneColour(!one)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" />
      </svg>
    </button>
  );
}
