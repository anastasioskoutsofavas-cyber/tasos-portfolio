import type { CSSProperties, ReactNode } from "react";
import { toneColor, type Tone } from "./tone";
import s from "./term.module.css";

const toned = (tone?: Tone): CSSProperties | undefined => (tone ? ({ "--tone": toneColor(tone) } as CSSProperties) : undefined);

/** ● A message, as Claude Code prints its answers: the dot in `tone` (the text's own by default), the words after it. */
export function Message({ tone, children, as: Tag = "div" }: { tone?: Tone; children: ReactNode; as?: "div" | "li" }) {
  return (
    <Tag className={s.message} style={toned(tone)} data-part="message">
      {children}
    </Tag>
  );
}

/** ⎿ A result under a message, in the grey. */
export function Result({ children }: { children: ReactNode }) {
  return <p className={s.result}>{children}</p>;
}

/** ✶ A status word in `tone` (the action colour by default), and a note after it in the grey. */
export function Status({ word, note, tone }: { word: string; note?: string; tone?: Tone }) {
  return (
    <p>
      <span className={s.status} style={toned(tone)}>
        {word}
      </span>
      {note ? <span className={s.note}> ({note})</span> : null}
    </p>
  );
}

/** The input: a grey rule above and below, and ❯ at the start of the line. */
export function InputBox({ children }: { children: ReactNode }) {
  return (
    <div className={s.input}>
      <div className={s.inputBody}>{children}</div>
    </div>
  );
}

export type StatusItem = { text: string; tone?: Tone; href?: string; external?: boolean };

/** The status line under the input: items in their colours, apart by a grey dot. */
export function StatusLine({ items, label }: { items: StatusItem[]; label: string }) {
  return (
    <ul className={s.statusLine} aria-label={label}>
      {items.map((it) => (
        <li key={it.text}>
          {it.href ? (
            <a href={it.href} style={toned(it.tone)} {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {it.text}
            </a>
          ) : (
            <span style={toned(it.tone)}>{it.text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
