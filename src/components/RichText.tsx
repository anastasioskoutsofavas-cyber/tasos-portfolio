import { IntentLink } from "@/components/IntentLink";
import { Fragment } from "react";
import type { RichText as Words } from "@/content/rich";

/** Words from a content file, as a page shows them: strong runs, code and links to pages here marked. */
export function RichText({ text }: { text: Words }) {
  if (typeof text === "string") return text;
  return text.map((r, i) =>
    typeof r === "string" ? (
      <Fragment key={i}>{r}</Fragment>
    ) : "strong" in r ? (
      <strong key={i}>{r.strong}</strong>
    ) : "code" in r ? (
      <code key={i}>{r.code}</code>
    ) : (
      <IntentLink key={i} href={r.href}>
        {r.link}
      </IntentLink>
    ),
  );
}
