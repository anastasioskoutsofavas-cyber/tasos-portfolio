import Link from "next/link";
import type { ReactNode } from "react";
import s from "./PillLink.module.css";

type Props = { href: string; children: ReactNode; variant?: "solid" | "outline"; external?: boolean };

/** The rounded call-to-action link. Solid in the nav, outline in the footer. */
export function PillLink({ href, children, variant = "solid", external = false }: Props) {
  const className = `${s.pill} ${variant === "outline" ? s.outline : s.solid}`;
  if (external) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
