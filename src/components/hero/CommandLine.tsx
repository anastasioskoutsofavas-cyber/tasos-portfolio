"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { site } from "@/content/site";
import type { Link as AnswerLink } from "@/content/knowledge";
import { ask, type Command } from "@/lib/ask";
import { tokens } from "@/tokens/tokens";
import { Message, Result, StatusLine } from "@/components/term/Term";
import s from "./command-line.module.css";

/** What the prompt types by itself, in turn, while nobody is typing. */
const SUGGESTIONS = ["view the work", "open the cv", "send me a request", "ask a question"];
const TOPICS_LINE = "roles, skills, work, process, availability or this site";

type Turn = { id: number; question: string; answer: string; links?: AnswerLink[] };

/** Where a command goes. Contact opens LinkedIn until the footer's questions exist. */
const GO: Partial<Record<Command, { href: string; external?: boolean }>> = {
  work: { href: "/#work" },
  cv: { href: "/cv/" },
  contact: { href: site.linkedin, external: true },
};

const REPLY: Partial<Record<Command, string>> = {
  ask: `Go ahead: ask me about ${TOPICS_LINE}, in your own words.`,
  help: `Type a question in your own words, or a command: work, cv, contact. I can answer about ${TOPICS_LINE}.`,
};

/**
 * The hero window's session, drawn as Claude Code: what you asked, then a ● answer with its links under └, then
 * the input between grey rules with ❯, and a status line. Questions get written answers (src/content/knowledge.ts);
 * work, cv and contact run. While the field is empty and not in use, it types its suggestions.
 */
export function CommandLine() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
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

  // The field grows with what is typed, from two lines to four, as Claude Code's input does.
  useEffect(() => {
    const f = field.current;
    if (!f) return;
    f.style.height = "auto";
    f.style.height = `${f.scrollHeight}px`;
  }, [value]);

  function run(e?: FormEvent) {
    e?.preventDefault();
    const question = value.trim();
    if (!question) return;
    const r = ask(question);
    setValue("");
    if (r.kind === "command" && GO[r.command]) {
      const go = GO[r.command]!;
      if (go.external) window.open(go.href, "_blank", "noopener,noreferrer");
      else window.location.assign(go.href);
      return;
    }
    const turn: Turn =
      r.kind === "answer"
        ? { id: Date.now(), question, answer: r.entry.answer, links: r.entry.links }
        : r.kind === "command"
          ? { id: Date.now(), question, answer: REPLY[r.command] ?? "" }
          : { id: Date.now(), question, answer: `I don’t have a written answer for that yet. Ask me about ${TOPICS_LINE}, or type contact.` };
    setTurns((t) => [...t, turn]);
  }

  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) run(e);
  }

  return (
    <div className={s.session}>
      <p className={s.tip}>Ask me anything about my work, or type work, cv or contact.</p>
      <div className={s.log} role="log" aria-live="polite" aria-label="Answers">
        {turns.map((t) => (
          <div key={t.id} className={s.turn}>
            <p className={s.asked}>{t.question}</p>
            <Message>
              <p>{t.answer}</p>
            </Message>
            {t.links?.map((l) => (
              <Result key={l.href}>
                <a href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {l.label}
                </a>
              </Result>
            ))}
          </div>
        ))}
      </div>
      <form className={s.input} onSubmit={run} role="search" aria-label="Command line">
        <label className="visually-hidden" htmlFor={id}>
          Ask a question, or type a command: work, cv, contact or help
        </label>
        <span className={s.field}>
          <textarea
            ref={field}
            id={id}
            className={s.text}
            rows={2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={keys}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            maxLength={500}
          />
          {idle && (
            <span className={s.ghost} aria-hidden="true" onClick={() => field.current?.focus()}>
              {typed}
              <span className={s.cursor} />
            </span>
          )}
        </span>
      </form>
      <StatusLine
        label="Status"
        items={[
          { text: "written answers", tone: "yellow" },
          { text: "~/portfolio", tone: "cyan" },
          { text: "open to work", tone: "green" },
          { text: "? for help" },
        ]}
      />
    </div>
  );
}
