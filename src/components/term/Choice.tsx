"use client";

import { useId, useRef, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { letter, optionForKey } from "./tone";
import s from "./term.module.css";

export type ChoiceOption = { value: string; label: string };

/**
 * A question as Claude Code asks one: the question, then options A, B, C, with ❯ at the one in hand. The options
 * are real radio buttons, so arrows move between them, a form sends the answer, and it all works without
 * JavaScript; a letter or a number picks an option too. `other` adds a last option that takes the visitor's
 * own words: choosing it, or going into its field, is the same thing.
 *
 * On its own it keeps its answer (the style guide's sample). The footer's questions hold the answer themselves
 * (`value`) and go on: `onPick` hears an option chosen outright, by its letter or number or a click, and `onEnter`
 * hears Enter.
 */
export function Choice({
  name,
  question,
  options,
  other,
  otherInput,
  defaultValue,
  value,
  onChange,
  onPick,
  onEnter,
  required,
  describedBy,
  hint = "Pick with ↑ ↓ or a letter, then Enter.",
}: {
  name: string;
  question: ReactNode;
  options: ChoiceOption[];
  /** The last option, for the visitor's own words: `field` names their field (`label` by default). */
  other?: { label: string; name: string; field?: string };
  /** More for the own-words field: its value and onChange when the page holds it, its error. */
  otherInput?: InputHTMLAttributes<HTMLInputElement>;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  onPick?: (value: string) => void;
  onEnter?: () => void;
  required?: boolean;
  /** The id of anything else that describes the question, such as its error. */
  describedBy?: string;
  /** null: no hint, as in a form without JavaScript, where letters pick nothing. */
  hint?: string | null;
}) {
  const id = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const all = other ? [...options, { value: "other", label: other.label }] : options;
  const radios = () => [...(root.current?.querySelectorAll<HTMLInputElement>("input[type=radio]") ?? [])];
  const ownField = () => root.current?.querySelector<HTMLInputElement>("input[type=text]") ?? null;
  const isOwnField = (t: EventTarget) => t instanceof HTMLInputElement && t.type === "text";

  /** Other is chosen, where the focus is: typing in its field, or going into it. */
  const chooseOther = () => {
    const radio = radios().at(-1);
    if (!radio || radio.checked) return;
    radio.checked = true;
    onChange?.("other");
  };

  const keys = (e: KeyboardEvent<HTMLFieldSetElement>) => {
    if (e.key === "Enter" && onEnter) {
      if (e.nativeEvent.isComposing) return;
      e.preventDefault();
      onEnter();
      return;
    }
    // In the own words, a letter is a letter; with a modifier, it is the browser's or the system's shortcut.
    if (isOwnField(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const i = optionForKey(e.key, all.length);
    if (i < 0) return;
    const radio = radios()[i];
    if (!radio) return;
    e.preventDefault();
    radio.checked = true;
    const picked = all[i].value;
    onChange?.(picked);
    // Other's words come next: its field takes the focus.
    (other && picked === "other" ? (ownField() ?? radio) : radio).focus();
    onPick?.(picked);
  };

  // A click picks outright. It is heard once the browser has done with the click (a label hands it on to its radio,
  // and the focus with it), so whatever the pick moves the focus to keeps it. Arrows and the space bar also click a
  // radio, with no count of clicks (detail 0): those only choose, and Enter goes on.
  const click = (picked: string) => (e: MouseEvent<HTMLLabelElement>) => {
    if (!onPick || e.detail === 0 || isOwnField(e.target)) return;
    setTimeout(() => onPick(picked), 0);
  };

  const hintId = hint ? `${id}-hint` : "";
  const described = [hintId, describedBy].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset className={s.choice} ref={root} onKeyDown={keys} aria-describedby={described}>
      <legend className={s.question}>{question}</legend>
      <ul className={s.options}>
        {all.map((o, i) => (
          <li key={o.value}>
            <label className={s.option} onClick={click(o.value)}>
              <input
                type="radio"
                name={name}
                value={o.value}
                required={required}
                {...(value === undefined ? { defaultChecked: defaultValue === o.value } : { checked: value === o.value })}
                onChange={(e) => e.target.checked && onChange?.(o.value)}
              />
              <span className={s.key} aria-hidden="true">
                {letter(i)}.
              </span>
              <span>{o.label}</span>
              {other && o.value === "other" ? (
                <span className={s.otherPlace}>
                  <input
                    className={s.other}
                    type="text"
                    name={other.name}
                    aria-label={other.field ?? other.label}
                    maxLength={120}
                    autoComplete="off"
                    {...otherInput}
                    onInput={(e) => {
                      chooseOther();
                      otherInput?.onInput?.(e);
                    }}
                    onFocus={(e) => {
                      chooseOther();
                      otherInput?.onFocus?.(e);
                    }}
                  />
                </span>
              ) : null}
            </label>
          </li>
        ))}
      </ul>
      {hint ? (
        <p className={s.hint} id={hintId}>
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}
