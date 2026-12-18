import type { ReactNode } from "react";
import type { SkyIcon } from "@/lib/weather";

/** A cloud's outline, high or low in the square: on its own, or over rain, snow or a bolt. */
const CLOUD = "M7 19h10a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.1 11.1 4 4 0 0 0 7 19z";
const HIGH_CLOUD = "M7 15h10a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 6.6 8.1 3.5 3.5 0 0 0 7 15z";

const DRAWN: Record<SkyIcon, ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  "part-cloud": (
    <>
      <path d="M8 2.5V4M2.5 8H4M4.1 4.1l1 1M11.9 4.1l-1 1M5.3 10.6a3 3 0 1 1 5.2-3" />
      <path d="M10 20h8a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 9.2 14.1 3 3 0 0 0 10 20z" />
    </>
  ),
  cloud: <path d={CLOUD} />,
  fog: <path d="M4 9h16M3 13h18M5 17h14" />,
  rain: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" />
    </>
  ),
  snow: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M8 19.5h.01M12 21h.01M16 19.5h.01" strokeWidth="3" />
    </>
  ),
  storm: (
    <>
      <path d={HIGH_CLOUD} />
      <path d="M13 15l-3 4h4l-3 4" />
    </>
  ),
};

/** London's sky in the window's title, after the time: lines in the title's own colour, as tall as its letters. */
export function Sky({ icon }: { icon: SkyIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icon={icon}
    >
      {DRAWN[icon]}
    </svg>
  );
}
