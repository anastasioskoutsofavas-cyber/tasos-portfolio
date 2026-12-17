import type { ReactNode } from "react";
import { Choice } from "@/components/term/Choice";
import { LIMITS, TOPICS } from "@/lib/contact";
import s from "./plain-contact.module.css";

const OWN = TOPICS.find((t) => t.own)!;
const OPTIONS = TOPICS.filter((t) => !t.own).map((t) => ({ value: t.key, label: t.label }));

/**
 * Without JavaScript the terminal can't ask its questions one at a time, so it shows them as one plain form, posting
 * to the same handler (public/api/contact.php), which answers with a page: sent, or didn't go through. CommandLine
 * puts it in a <noscript> in the prompt's place, so a browser running the page's script never shows it.
 */
export function PlainContact() {
  return (
    <section id="contact" className={s.contact} aria-label="Send me a message">
      <p className={s.lead}>Without JavaScript I can’t answer here, but you can still send me a message.</p>
      <form className={s.form} method="post" action="/api/contact.php">
        <Choice
          name="topic"
          question="What’s it about?"
          options={OPTIONS}
          other={{ label: OWN.label, name: "other", field: "In your words" }}
          otherInput={{ maxLength: LIMITS.other }}
          required
          hint={null}
        />
        <Field label="Your message" many>
          <textarea name="message" required rows={4} maxLength={LIMITS.message} />
        </Field>
        <Field label="Your name">
          <input name="name" required maxLength={LIMITS.name} autoComplete="name" />
        </Field>
        <Field label="Your email">
          <input type="email" name="email" required maxLength={LIMITS.email} autoComplete="email" spellCheck={false} />
        </Field>
        {/* A trap for spam: people never see it or reach it; a bot that fills it in is thanked and ignored. */}
        <div className={s.trap} aria-hidden="true">
          <label>
            Leave this empty
            <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        <p className={s.moves}>
          <button type="submit" className={s.send}>
            Send
          </button>
        </p>
        <p className={s.privacy}>Your details are used only to reply.</p>
      </form>
    </section>
  );
}

/** A question answered in words: the question, then ❯ and the field on an underlined line. */
function Field({ label, many, children }: { label: string; many?: boolean; children: ReactNode }) {
  return (
    <label className={s.field}>
      <span>{label}</span>
      <span className={s.line}>
        <span className={many ? `${s.place} ${s.many}` : s.place}>{children}</span>
      </span>
    </label>
  );
}
