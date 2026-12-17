"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { tokens } from "@/tokens/tokens";
import s from "./command-line.module.css";

/** What the prompt types by itself, in turn, while nobody is typing. */
const SUGGESTIONS = ["view the work", "open the cv", "send me a request", "ask a question"];

type Command = { name: string; href: string; external?: boolean; words: RegExp };

/** Each command, the link it runs, and the plain words that mean it. "ask" opens the contact form once it exists. */
const COMMANDS: Command[] = [
  { name: "work", href: "/#work", words: /\b(work|projects?|ls|portfolio)\b/ },
  { name: "cv", href: "/cv/", words: /\b(cv|resume|résumé|experience)\b/ },
  { name: "contact", href: site.linkedin, external: true, words: /\b(contact|request|hire|message|email|talk)\b/ },
  { name: "ask", href: site.linkedin, external: true, words: /\b(ask|question)\b/ },
];

/** The command a line of words asks for, or null when none fits. */
export function commandFor(line: string): Command | null {
  const words = line.trim().toLowerCase();
  if (!words) return null;
  return COMMANDS.find((c) => c.words.test(words)) ?? null;
}

/**
 * The hero's command line: a real prompt you can type in. While it is empty and not in use, it types its
 * suggestions; Enter runs what you typed. The commands are also plain links underneath, so it all works
 * without typing and without JavaScript.
 */
export function CommandLine() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const idle = !focused && value === "";

  useEffect(() => {
    if (!idle) return;
    let timer: ReturnType<typeof setTimeout>;
    // Reduced motion: the first suggestion, still. Set on a timer, as an effect may not set state as it runs.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer = setTimeout(() => setTyped(SUGGESTIONS[0]), 0);
      return () => clearTimeout(timer);
    }
    const { type, hold } = tokens.terminal.typing;
    let i = 0;
    let n = 0;
    const step = () => {
      const word = SUGGESTIONS[i];
      if (n <= word.length) {
        setTyped(word.slice(0, n++));
        timer = setTimeout(step, n > word.length ? hold : type);
      } else {
        i = (i + 1) % SUGGESTIONS.length;
        n = 0;
        setTyped("");
        timer = setTimeout(step, type * 4);
      }
    };
    timer = setTimeout(step, 0);
    return () => clearTimeout(timer);
  }, [idle]);

  function run(e: React.FormEvent) {
    e.preventDefault();
    const c = commandFor(value);
    if (!c) {
      setReply(value.trim() ? `zsh: command not found: ${value.trim()}. Try: work, cv, contact or ask.` : null);
      return;
    }
    setReply(null);
    setValue("");
    if (c.external) window.open(c.href, "_blank", "noopener,noreferrer");
    else window.location.assign(c.href);
  }

  return (
    <div className={s.cli}>
      <form className={s.line} onSubmit={run} role="search" aria-label="Command line">
        <span className={s.prompt} aria-hidden="true">
          ~ %
        </span>
        <span className={s.field}>
          <input
            ref={input}
            className={s.input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label="Type a command: work, cv, contact or ask"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          {idle && (
            <span className={s.ghost} aria-hidden="true" onClick={() => input.current?.focus()}>
              {typed}
              <span className={s.cursor} />
            </span>
          )}
        </span>
      </form>
      <p className={s.reply} aria-live="polite">
        {reply}
      </p>
      <p className={s.commands}>
        <span className={s.try}>try</span>
        {COMMANDS.map((c) => (
          <a key={c.name} href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {c.name}
          </a>
        ))}
      </p>
    </div>
  );
}
