"use client";

import { useId, useRef, type KeyboardEvent } from "react";
import { letter, optionForKey } from "./tone";
import s from "./term.module.css";

export type ChoiceOption = { value: string; label: string };

/**
 * A question as Claude Code asks one: the question, then options A, B, C, with ❯ at the one in hand. The options
 * are real radio buttons, so arrows move between them, a form sends the answer, and it all works without
 * JavaScript; a letter or a number picks an option too. `other` adds a last option that takes the visitor's
 * own words.
 */
export function Choice({
  name,
  question,
  options,
  other,
  defaultValue,
  onChange,
  hint = "Pick with ↑ ↓ or a letter, then Enter.",
}: {
  name: string;
  question: string;
  options: ChoiceOption[];
  other?: { label: string; name: string };
  defaultValue?: string;
  onChange?: (value: string) => void;
  hint?: string;
}) {
  const id = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const all = other ? [...options, { value: "other", label: other.label }] : options;

  const pick = (e: KeyboardEvent<HTMLFieldSetElement>) => {
    if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type === "text") return;
    const i = optionForKey(e.key, all.length);
    if (i < 0) return;
    const radio = root.current?.querySelectorAll<HTMLInputElement>(`input[type=radio]`)[i];
    if (!radio) return;
    e.preventDefault();
    radio.checked = true;
    radio.focus();
    onChange?.(radio.value);
  };

  return (
    <fieldset className={s.choice} ref={root} onKeyDown={pick} aria-describedby={`${id}-hint`}>
      <legend className={s.question}>{question}</legend>
      <ul className={s.options}>
        {all.map((o, i) => (
          <li key={o.value}>
            <label className={s.option}>
              <input
                type="radio"
                name={name}
                value={o.value}
                defaultChecked={defaultValue === o.value}
                onChange={(e) => e.target.checked && onChange?.(o.value)}
              />
              <span className={s.key} aria-hidden="true">
                {letter(i)}.
              </span>
              <span>{o.label}</span>
              {other && o.value === "other" ? (
                <input
                  className={s.other}
                  type="text"
                  name={other.name}
                  aria-label={other.label}
                  maxLength={120}
                  onInput={(e) => {
                    const radio = (e.target as HTMLElement).closest("label")!.querySelector<HTMLInputElement>("input[type=radio]")!;
                    radio.checked = true;
                    onChange?.("other");
                  }}
                />
              ) : null}
            </label>
          </li>
        ))}
      </ul>
      <p className={s.hint} id={`${id}-hint`}>
        {hint}
      </p>
    </fieldset>
  );
}
