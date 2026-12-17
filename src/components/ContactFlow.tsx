"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { site } from "@/content/site";
import { Choice } from "@/components/term/Choice";
import { Message } from "@/components/term/Term";
import { CONTACT_START, LIMITS, STEPS, TOPICS, checkStep, type ContactStart, type Draft, type Step, type TopicKey } from "@/lib/contact";
import s from "./ContactFlow.module.css";

/** Whether the page's script runs: false in the static page and while it hydrates, so without JavaScript the
 *  visitor gets the plain form, and the page hydrates without a mismatch. */
const noSubscribe = () => () => {};
const useScript = () => useSyncExternalStore(noSubscribe, () => true, () => false);

const EMPTY: Draft = { topic: "", other: "", message: "", name: "", email: "" };
const QUESTIONS = STEPS.length - 1;
const OWN = TOPICS.find((t) => t.own)!;
const OPTIONS = TOPICS.filter((t) => !t.own).map((t) => ({ value: t.key, label: t.label }));

type Sending = "idle" | "sending" | "sent" | "failed";

/**
 * Brings what the visitor is answering into view. The terminal window sits above everything, so the free part of the
 * screen is the larger one beside it: above it when it rests low on the screen, below it when it rests high.
 */
function bringIntoView(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  let top = Math.max(0, document.querySelector("[data-navbar]")?.getBoundingClientRect().bottom ?? 0);
  let bottom = window.innerHeight;
  const w = document.querySelector("[data-window]")?.getBoundingClientRect();
  if (w && w.height > 0 && w.top < bottom && w.bottom > top && w.left < r.right && w.right > r.left) {
    if (w.top - top >= bottom - w.bottom) bottom = w.top;
    else top = w.bottom;
  }
  const room = 16;
  let by = Math.max(0, r.bottom - (bottom - room));
  // Its start first, when it can't all be seen.
  if (r.top - by < top + room) by = r.top - (top + room);
  if (Math.abs(by) < 1) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: by, behavior: still ? "auto" : "smooth" });
}

/**
 * The footer's questions, asked as Claude Code asks them: one at a time, the options lettered and picked by a click,
 * by the arrow keys and Enter, or by the letter; "Something else" takes the visitor's own words; then the message,
 * their name and their email, a review, and Send. Enter goes on and Escape goes back. It posts to the site's own
 * handler (public/api/contact.php), which emails the owner: nothing here holds an address.
 *
 * Without JavaScript the same fields are one plain form, posting to the same handler, which answers with a page.
 * The nav's Contact and the terminal open it through startContact() (src/lib/contact.ts), the terminal with the
 * question it had no written answer for.
 */
export function ContactFlow() {
  const script = useScript();
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [step, setStep] = useState<Step>("topic");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<Sending>("idle");
  // When the page opened, for the handler's check that no person sends within 3 seconds of it.
  const opened = useRef(0);
  // Where the focus goes once the step shows: set by the visitor's own moves, never as the page loads.
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    opened.current = Date.now();
  }, []);

  useEffect(() => {
    const field = focusAfter.current;
    const box = root.current;
    if (!field || !box) return;
    focusAfter.current = null;
    const el =
      field === "topic"
        ? (box.querySelector<HTMLElement>('input[name="topic"]:checked') ?? box.querySelector<HTMLElement>('input[name="topic"]'))
        : box.querySelector<HTMLElement>(`[name="${field}"], [data-field="${field}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    bringIntoView(el.closest<HTMLElement>("[data-step]") ?? el);
  });

  // From the nav or the terminal: the questions open where they were left, with the terminal's question, if any,
  // as the message. After a message has gone, they start afresh.
  useEffect(() => {
    const start = (e: Event) => {
      const { topic, message } = (e as CustomEvent<ContactStart>).detail ?? {};
      setDraft((d) => ({ ...(sending === "sent" ? EMPTY : d), ...(topic ? { topic } : {}), ...(message ? { message } : {}) }));
      setSending("idle");
      setError(null);
      const to: Step = message ? "message" : "topic";
      setStep(to);
      focusAfter.current = to;
    };
    window.addEventListener(CONTACT_START, start);
    return () => window.removeEventListener(CONTACT_START, start);
  }, [sending]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  function go(to: Step) {
    setError(null);
    if (sending === "failed") setSending("idle");
    setStep(to);
    focusAfter.current = to === "review" ? "send" : to;
  }

  function next(d: Draft = draft) {
    const problem = checkStep(step, d);
    if (problem) {
      setError(problem);
      focusAfter.current = step === "topic" ? (d.topic === "other" ? "other" : "topic") : step;
      return;
    }
    const to = STEPS[STEPS.indexOf(step) + 1];
    if (to) go(to);
  }

  function back() {
    const i = STEPS.indexOf(step);
    if (i > 0 && sending !== "sending") go(STEPS[i - 1]);
  }

  /** An option chosen outright: the questions go on, or, for Something else, ask for the visitor's own words. */
  function pick(key: TopicKey) {
    const d = { ...draft, topic: key };
    setDraft(d);
    if (key === "other") {
      setError(null);
      focusAfter.current = "other";
      return;
    }
    next(d);
  }

  /** Enter goes on, as in the terminal; in the message, Shift+Enter is a new line, and on a touch screen Enter is. */
  function fieldKeys(e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    if (e.currentTarget instanceof HTMLTextAreaElement && (e.shiftKey || window.matchMedia("(pointer: coarse)").matches)) return;
    e.preventDefault();
    next();
  }

  function keys(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Escape" && step !== "topic") {
      e.preventDefault();
      back();
    }
  }

  async function send() {
    if (sending === "sending") return;
    const problem = checkStep("review", draft);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSending("sending");
    const body = new URLSearchParams({
      topic: draft.topic,
      other: draft.topic === "other" ? draft.other.trim() : "",
      message: draft.message.trim(),
      name: draft.name.trim(),
      email: draft.email.trim(),
      website: root.current?.querySelector<HTMLInputElement>('input[name="website"]')?.value ?? "",
      elapsed: String(Date.now() - opened.current),
    });
    let ok = false;
    try {
      const r = await fetch("/api/contact.php", { method: "POST", headers: { Accept: "application/json" }, body });
      ok = r.ok && (await r.json()).ok === true;
    } catch {
      ok = false;
    }
    setSending(ok ? "sent" : "failed");
    if (ok) focusAfter.current = "status";
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    if (!script) return; // the plain form posts to the handler itself
    e.preventDefault();
    if (step === "review") void send();
    else next();
  }

  const shows = (st: Step) => !script || step === st;
  const errorId = `${id}-error`;
  const failed = sending === "failed";
  const wrong = (st: Step) => script && !!error && step === st;
  const invalid = (st: Step) => (wrong(st) ? { "aria-invalid": true, "aria-describedby": errorId } : {});
  const problem = (st: Step) =>
    wrong(st) ? (
      <p id={errorId} className={s.error}>
        {error}
      </p>
    ) : null;
  const count = (st: Step) =>
    script ? (
      <span className={s.count}>
        {" "}
        {STEPS.indexOf(st) + 1} of {QUESTIONS}
      </span>
    ) : null;
  const ownWrong = wrong("topic") && draft.topic === "other";

  return (
    <section id="contact" ref={root} className={s.contact} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={s.title}>
        Send me a message
      </h2>
      {sending === "sent" ? (
        <Message tone="green">
          <p className={s.thanks} tabIndex={-1} data-field="status">
            Thanks, it’s in my inbox. I’ll reply soon.
          </p>
        </Message>
      ) : (
        <form className={s.form} method="post" action="/api/contact.php" noValidate={script} onSubmit={submit} onKeyDown={keys}>
          <div className={s.step} hidden={!shows("topic")} data-step="topic">
            <Choice
              name="topic"
              question={<>What’s it about?{count("topic")}</>}
              options={OPTIONS}
              other={{ label: OWN.label, name: "other", field: "In your words" }}
              otherInput={{
                value: draft.other,
                onChange: (e) => set("other", e.target.value),
                maxLength: LIMITS.other,
                ...(ownWrong ? { "aria-invalid": true, "aria-describedby": errorId } : {}),
              }}
              value={draft.topic}
              onChange={(v) => set("topic", v as TopicKey)}
              onPick={script ? (v) => pick(v as TopicKey) : undefined}
              onEnter={script ? () => next() : undefined}
              required
              describedBy={wrong("topic") ? errorId : undefined}
              hint={script ? "Pick with ↑ ↓ and Enter, or press a letter." : null}
            />
            {problem("topic")}
            {script && <Moves onNext={() => next()} />}
          </div>

          <Question step="message" label="Your message" count={count("message")} shows={shows("message")} error={problem("message")} moves={script} onNext={() => next()} onBack={back} many>
            <textarea
              name="message"
              required
              rows={4}
              maxLength={LIMITS.message}
              value={draft.message}
              onChange={(e) => set("message", e.target.value)}
              onKeyDown={fieldKeys}
              {...invalid("message")}
            />
          </Question>

          <Question step="name" label="Your name" count={count("name")} shows={shows("name")} error={problem("name")} moves={script} onNext={() => next()} onBack={back}>
            <input
              name="name"
              required
              maxLength={LIMITS.name}
              autoComplete="name"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              onKeyDown={fieldKeys}
              {...invalid("name")}
            />
          </Question>

          <Question step="email" label="Your email" count={count("email")} shows={shows("email")} error={problem("email")} moves={script} onNext={() => next()} onBack={back}>
            <input
              type="email"
              name="email"
              required
              maxLength={LIMITS.email}
              autoComplete="email"
              spellCheck={false}
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
              onKeyDown={fieldKeys}
              {...invalid("email")}
            />
          </Question>

          {script && step === "review" && (
            <div className={s.step} data-step="review">
              <p className={s.question}>Send this?</p>
              <dl className={s.review}>
                <dt>About</dt>
                <dd>
                  {draft.topic === "other" ? `${OWN.label}: ${draft.other.trim()}` : TOPICS.find((t) => t.key === draft.topic)?.label}
                </dd>
                <dt>Message</dt>
                <dd className={s.said}>{draft.message.trim()}</dd>
                <dt>Name</dt>
                <dd>{draft.name.trim()}</dd>
                <dt>Email</dt>
                <dd>{draft.email.trim()}</dd>
              </dl>
              {problem("review")}
              {failed && (
                <p className={s.error} role="alert">
                  It didn’t go through. Please try again, or message me on{" "}
                  <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
                    LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                  .
                </p>
              )}
              <p className={s.moves}>
                <button type="submit" className={s.send} data-field="send" aria-disabled={sending === "sending" || undefined}>
                  {sending === "sending" ? "Sending…" : "Send"}
                </button>
                <button type="button" className={s.back} onClick={back}>
                  Back
                </button>
                <span className={s.keys}>Enter to send · Esc to go back</span>
              </p>
            </div>
          )}

          {/* A trap for spam: people never see it or reach it; a bot that fills it in is thanked and ignored. */}
          <div className={s.trap} aria-hidden="true">
            <label>
              Leave this empty
              <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>

          {!script && (
            <p className={s.moves}>
              <button type="submit" className={s.send}>
                Send
              </button>
            </p>
          )}
          <p className={s.privacy}>Your details are used only to reply.</p>
        </form>
      )}
    </section>
  );
}

/** Continue, and Back from the second question on: for a pointer, as Enter and Escape are for the keyboard. */
function Moves({ onNext, onBack }: { onNext: () => void; onBack?: () => void }) {
  return (
    <p className={s.moves}>
      <button type="button" className={s.go} onClick={onNext}>
        Continue
      </button>
      {onBack && (
        <button type="button" className={s.back} onClick={onBack}>
          Back
        </button>
      )}
      <span className={s.keys}>Enter to go on{onBack ? " · Esc to go back" : ""}</span>
    </p>
  );
}

/** A question answered in words: the question, then ❯ and the field on an underlined line, its error, the moves. */
function Question({
  step,
  label,
  count,
  shows,
  error,
  moves,
  onNext,
  onBack,
  many,
  children,
}: {
  step: Step;
  label: string;
  count: ReactNode;
  shows: boolean;
  error: ReactNode;
  /** Continue and Back, with JavaScript. */
  moves: boolean;
  onNext: () => void;
  onBack: () => void;
  /** Several lines: the message. */
  many?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={s.step} hidden={!shows} data-step={step}>
      <label className={s.field}>
        <span className={s.question}>
          {label}
          {count}
        </span>
        <span className={s.line}>
          <span className={many ? `${s.place} ${s.many}` : s.place}>{children}</span>
        </span>
      </label>
      {error}
      {moves && <Moves onNext={onNext} onBack={onBack} />}
    </div>
  );
}
