"use client";

import { useSyncExternalStore } from "react";
import { isOneColour, onColours, setOneColour } from "@/lib/colours";

/**
 * The one-colour switch: a circle half filled while the site is two-toned, filled whole once it is one colour. Its
 * look follows the page's `data-colours` in CSS, so it is right from the first paint; aria-checked follows once the
 * page has run. It sits beside the moon in the title bar from the tablet up; a phone's bar has no room, so there it
 * waits in the footer, with its name written out (`words`).
 */
export function ColoursSwitch({ className, words = false }: { className?: string; words?: boolean }) {
  const one = useSyncExternalStore(onColours, isOneColour, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={one}
      aria-label={words ? undefined : "One colour"}
      className={className}
      onClick={() => setOneColour(!one)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" />
      </svg>
      {words && "One colour"}
    </button>
  );
}
