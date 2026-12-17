"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { Link as AnswerLink } from "@/content/knowledge";
import { thinkingWord } from "@/content/thinking";
import { ask, type Command } from "@/lib/ask";
import { startContact } from "@/lib/contact";
import { tokens } from "@/tokens/tokens";
import { Message, Result, StatusLine } from "@/components/term/Term";
import s from "./command-line.module.css";

/** What the prompt types by itself, in turn, while nobody is typing. */
const SUGGESTIONS = [
  "view the work",
  "open the cv",
  "send me a request",
  "ask a question",
];
const TOPICS_LINE = "roles, skills, work, process, availability or this site";

/** One question and its answer. Until the answer comes, the turn shows the thinking line with its `word`. */
type Turn = {
  id: number;
  question: string;
  answer: string;
  links?: AnswerLink[];
  word?: string;
  ready: boolean;
  /** No written answer: the question can go to the owner, through the footer's questions. */
  handover?: boolean;
};

const SPIN = tokens.claude.spinner;
const TURNS = "terminal:turns";
/** The thinking words this visit has seen: none comes round again until all have. */
const THOUGHTS = "terminal:thinking";

/** The next thinking word for this visit, remembered from page to page and through a reload. */
function nextThought(): string {
  let shown: unknown = [];
  try {
    shown = JSON.parse(sessionStorage.getItem(THOUGHTS) ?? "[]");
  } catch {
    shown = [];
  }
  const next = thinkingWord(
    Array.isArray(shown) ? shown.filter((w) => typeof w === "string") : [],
  );
  try {
    sessionStorage.setItem(THOUGHTS, JSON.stringify(next.shown));
  } catch {
    // Storage full or blocked: the word is still new to this page.
  }
  return next.word;
}
const THINK = tokens.claude.think;

/** Claude Code's thinking line: the star spins (still, with reduced motion) beside a random Greek-rooted word. */
function Thinking({ word }: { word: string }) {
  const [frame, setFrame] = useState(SPIN.frames.indexOf("✶"));
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(
      () => setFrame((f) => (f + 1) % SPIN.frames.length),
      SPIN.interval,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <p className={s.thinking} data-part="thinking">
      <span className={s.glyph} data-glyph="" aria-hidden="true">
        {SPIN.frames[frame]}
      </span>
      <span className={s.word}>{word}…</span>
    </p>
  );
}

/** Where a command goes. Contact opens the footer's questions, on whichever page this is. */
const GO: Partial<Record<Command, { href: string }>> = {
  work: { href: "/#work" },
  cv: { href: "/cv/" },
};

/** To the footer's questions, with the terminal's question when there is one. A full-screen window gives way. */
function toQuestions(question?: string) {
  window.dispatchEvent(new Event("terminal:go"));
  startContact(question ? { topic: "question", message: question } : {});
}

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
  const router = useRouter();

  // The conversation lasts the visit: kept from page to page, and through a reload. It is read once mounted:
  // reading it while rendering would differ from the server's page.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let saved: Turn[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(TURNS) ?? "[]");
    } catch {
      saved = [];
    }
    const kept = Array.isArray(saved)
      ? saved.map((t) => ({ ...t, ready: true }))
      : [];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the visit's conversation after hydration
    setTurns(kept);
    setRestored(true);
  }, []);
  useEffect(() => {
    if (restored)
      sessionStorage.setItem(
        TURNS,
        JSON.stringify(turns.filter((t) => t.ready)),
      );
  }, [restored, turns]);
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

  // The field grows with what is typed, from two lines to four, as Claude Code's input does. On a touch screen it is
  // drawn smaller than it is set, so typing doesn't zoom the page (command-line.module.css): its place is the drawn
  // height.
  useEffect(() => {
    const f = field.current;
    if (!f) return;
    f.style.height = "auto";
    f.style.height = `${f.scrollHeight}px`;
    const drawn = f.getBoundingClientRect().height;
    f.parentElement!.style.height = drawn < f.offsetHeight - 0.5 ? `${drawn}px` : "";
  }, [value]);

  function run(e?: FormEvent) {
    e?.preventDefault();
    const question = value.trim();
    if (!question) return;
    const r = ask(question);
    setValue("");
    if (r.kind === "command" && r.command === "contact") {
      toQuestions();
      return;
    }
    if (r.kind === "command" && GO[r.command]) {
      // Inside the site, without a reload: the window stays as it is, and gives way if it fills the screen.
      window.dispatchEvent(new Event("terminal:go"));
      router.push(GO[r.command]!.href);
      return;
    }
    const word = nextThought();
    const turn: Turn =
      r.kind === "answer"
        ? {
            id: Date.now(),
            question,
            answer: r.entry.answer,
            links: r.entry.links,
            word,
            ready: false,
          }
        : r.kind === "command"
          ? {
              id: Date.now(),
              question,
              answer: REPLY[r.command] ?? "",
              word,
              ready: false,
            }
          : {
              id: Date.now(),
              question,
              answer: `I don’t have a written answer for that yet. Ask me about ${TOPICS_LINE}, or send the question to me.`,
              word,
              ready: false,
              handover: true,
            };
    setTurns((t) => [...t, turn]);
    // It thinks for a moment, as Claude Code does, then the answer takes the thinking line's place.
    const wait = THINK.min + Math.random() * (THINK.max - THINK.min);
    setTimeout(
      () =>
        setTurns((ts) =>
          ts.map((x) => (x.id === turn.id ? { ...x, ready: true } : x)),
        ),
      wait,
    );
  }

  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) run(e);
  }

  return (
    <div className={s.session}>
      <p className={s.tip}>
        Ask me anything about my work, or type work, cv or contact.
      </p>
      <div className={s.log} role="log" aria-live="polite" aria-label="Answers">
        {turns.map((t) => (
          <div key={t.id} className={s.turn}>
            <p className={s.asked}>{t.question}</p>
            {!t.ready && t.word && <Thinking word={t.word} />}
            {t.ready && (
              <Message>
                <p>{t.answer}</p>
              </Message>
            )}
            {t.ready &&
              t.links?.map((l) => (
                <Result key={l.href}>
                  <a
                    href={l.href}
                    {...(l.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {l.label}
                  </a>
                </Result>
              ))}
            {t.ready && t.handover && (
              <Result>
                <button type="button" className={s.handover} onClick={() => toQuestions(t.question)}>
                  Send this question to Tasos
                </button>
              </Result>
            )}
          </div>
        ))}
      </div>
      <form
        className={s.input}
        onSubmit={run}
        role="search"
        aria-label="Command line"
      >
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
            <span className={s.ghost} aria-hidden="true">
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
