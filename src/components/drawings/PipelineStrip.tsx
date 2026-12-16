import type { ReactNode } from "react";
import s from "./drawings.module.css";

/** A small line drawing for each step. Placeholder shapes only: no real screens. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 64 48" className={s.icon} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const steps: { name: string; detail: string; icon: ReactNode }[] = [
  {
    name: "Request",
    detail: "Designers and marketers ask in Slack; every hour it becomes a Linear ticket",
    icon: (
      <Icon>
        <path d="M7 4h30a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H19l-8 7v-7H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" className={s.line} />
        <path d="M10 12h22M10 18h14" className={s.line} />
        <rect x="36" y="24" width="25" height="19" rx="3" className={s.accent} />
        <path d="M41 30h15M41 36h9" className={s.tick} />
      </Icon>
    ),
  },
  {
    name: "Figma link",
    detail: "A skill runs with it, from the terminal",
    icon: (
      <Icon>
        <rect x="3" y="3" width="58" height="42" rx="4" className={s.line} />
        <path d="M3 12h58" className={s.line} />
        <circle cx="9" cy="7.5" r="1.5" className={s.solid} />
        <circle cx="14" cy="7.5" r="1.5" className={s.solid} />
        <rect x="10" y="18" width="10" height="10" rx="2" className={s.solid} />
        <rect x="24" y="18" width="10" height="10" rx="2" className={s.accent} />
        <rect x="38" y="18" width="10" height="10" rx="2" className={s.line} />
        <path d="M10 36h30" className={s.line} />
      </Icon>
    ),
  },
  {
    name: "Corrective brief",
    detail: "The design is checked and fixed before the build",
    icon: (
      <Icon>
        <rect x="14" y="3" width="36" height="42" rx="3" className={s.line} />
        <path d="M19 15l3 3 5-6M31 15h13M19 26l3 3 5-6M31 26h13M19 37l3 3 5-6M31 37h9" className={s.line} />
      </Icon>
    ),
  },
  {
    name: "Build",
    detail: "Webflow, React, Next.js or Astro, from tokens and atomic, slot-based components",
    icon: (
      <Icon>
        <circle cx="11" cy="24" r="6" className={s.solid} />
        <path d="M17 24C30 24 30 7 44 7M17 24C30 24 30 18.5 44 18.5M17 24C30 24 30 29.5 44 29.5M17 24C30 24 30 41 44 41" className={s.line} />
        <rect x="46" y="4" width="14" height="6" rx="2" className={s.solid} />
        <rect x="46" y="15.5" width="14" height="6" rx="2" className={s.solid} />
        <rect x="46" y="26.5" width="14" height="6" rx="2" className={s.solid} />
        <rect x="46" y="38" width="14" height="6" rx="2" className={s.solid} />
      </Icon>
    ),
  },
  {
    name: "Checks",
    detail: "Visual regression, pixel-diff and token checks, until 100%",
    icon: (
      <Icon>
        <rect x="4" y="6" width="30" height="24" rx="3" className={s.line} />
        <rect x="16" y="14" width="30" height="24" rx="3" className={`${s.line} ${s.dashed}`} />
        <circle cx="49" cy="35" r="10" className={s.accent} />
        <path d="M44.5 35l3 3 6-6.5" className={s.tick} />
      </Icon>
    ),
  },
  {
    name: "Release",
    detail: "Approved in Slack by the person who asked, then a library release with a how-to doc",
    icon: (
      <Icon>
        <path d="M8 17h48v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" className={s.line} />
        <path d="M5 10h54v7H5z" className={s.line} />
        <path d="M32 10v34" className={`${s.line} ${s.dashed}`} />
        <rect x="22" y="23" width="20" height="9" rx="2" className={s.accent} />
      </Icon>
    ),
  },
];

/**
 * From a Slack request to a library release, as one strip. `compact` is the home card's version:
 * names and drawings only, no heading, hidden from screen readers (the card's own text says it).
 */
export function PipelineStrip({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <figure className={s.compact} data-drawing="pipeline" aria-hidden="true">
        <ol className={s.compactSteps}>
          {steps.map((step) => (
            <li key={step.name} className={s.compactStep}>
              {step.icon}
              <span className={s.compactName}>{step.name}</span>
            </li>
          ))}
        </ol>
      </figure>
    );
  }
  return (
    <figure className={s.drawing} data-drawing="pipeline">
      <h3 className={s.title}>From a Slack request to a library release</h3>
      <ol className={s.pipeline}>
        {steps.map((step) => (
          <li key={step.name} className={s.step}>
            {step.icon}
            <strong className={s.name}>{step.name}</strong>
            <span className={s.detail}>{step.detail}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
