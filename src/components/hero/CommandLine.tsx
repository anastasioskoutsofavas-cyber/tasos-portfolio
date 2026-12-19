"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import type { Link as AnswerLink } from "@/content/knowledge";
import { PLACES } from "@/content/places";
import { site } from "@/content/site";
import { thinkingWord } from "@/content/thinking";
import { toSectionHere } from "@/lib/section";
import { crumbs, timeAnswer } from "@/lib/window-title";
import { readTurns, type SavedTurn } from "@/lib/visit-state";
import { askNow, type AskResult, type Command } from "@/lib/ask-now";
import { asked, sendAsked } from "@/lib/asked";
import { londonWeather, WEATHER_CREDIT, weatherAnswer } from "@/lib/weather";
import {
  ASK,
  LIMITS,
  STEPS,
  TOPICS,
  answerStep,
  answered,
  backStep,
  checkStep,
  startFlow,
  type Draft,
  type Flow,
  type TopicKey,
} from "@/lib/contact";
import { NUDGE, suggestionsInOrder } from "@/content/suggestions";
import { tokens } from "@/tokens/tokens";
import { Choice } from "@/components/term/Choice";
import { Message, Result, StatusLine } from "@/components/term/Term";
import { PlainContact } from "./PlainContact";
import { Printed, type OnShow } from "./Printed";
import s from "./command-line.module.css";

const TOPICS_LINE = "roles, skills, work, process, availability or this site";

/** A turn sent before the written answers had come: its id (the moment it began to think) and its thinking word. */
type Pending = { id: number; word: string };

/** One question and its answer. Until the answer comes, the turn shows the thinking line with its `word`. */
type Turn = {
  id: number;
  question: string;
  answer: string;
  links?: AnswerLink[];
  word?: string;
  ready: boolean;
  /** No written answer: the question can go to the owner, as a message. */
  handover?: boolean;
  /** Help: a way straight into the questions for a message. */
  write?: boolean;
  /** A message that went: its answer marked in green, as Claude Code marks what went well. */
  sent?: boolean;
  /** What the visitor answered, under "Sent": held in the page only, never in the browser's storage. */
  lines?: [string, string][];
  /** The nudge's answers to "How's your day going?", until one is picked. The nudge has no question of its own. */
  days?: boolean;
  /**
   * A page printed here (src/lib/printouts.ts), by its address: kept so, and printed again from the content when
   * read back. Where it can't be, the answer and its link say where the page is.
   */
  page?: string;
};

type Printouts = typeof import("@/lib/printouts");
let printouts: Promise<Printouts> | null = null;
/**
 * The printouts, loaded the first time one is asked for: they carry every project's words, and the terminal is on
 * every page. A load that fails is tried again the next time.
 */
function loadPrintouts(): Promise<Printouts> {
  printouts ??= import("@/lib/printouts").catch((e) => {
    printouts = null;
    throw e;
  });
  return printouts;
}

type Answers = typeof import("@/lib/ask");
let answers: Promise<Answers> | null = null;
let written: Answers | null = null;
/**
 * The written answers, loaded as a visitor comes to type (the prompt's focus, the nudge) or once the page is idle:
 * they are the terminal's heaviest part, and the terminal is on every page. Kept once loaded; a load that fails is
 * tried again the next time.
 */
function loadAnswers(): Promise<Answers> {
  answers ??= import("@/lib/ask").then(
    (m) => (written = m),
    (e) => {
      answers = null;
      throw e;
    },
  );
  return answers;
}
const preload = () => void loadAnswers().catch(() => {});
/** What a line asks for, told at once: from the page alone (src/lib/ask-now.ts), or from the answers once here. */
const askHere = (line: string): AskResult | undefined => askNow(line) ?? written?.ask(line);
/** The reply when the answers can't load (offline, or the site changed since the page opened). */
const LOST = "My answers didn’t load: reload the page to ask again, or send the question to me.";
/** How long a reply waits for the answers before it says they didn't load: a stalled connection never fails. */
const WAIT = 8000;

const SPIN = tokens.claude.spinner;
const TURNS = "terminal:turns";
/** Set once the visit needs no nudge: it has had one, or the visitor has asked something or begun a message. */
const AWAKE = "terminal:awake";

function awake(): boolean {
  try {
    return sessionStorage.getItem(AWAKE) !== null;
  } catch {
    return true;
  }
}

function wake(why: "nudged" | "asked") {
  try {
    sessionStorage.setItem(AWAKE, why);
  } catch {
    // Without the browser's storage it nudges no one: awake() says so.
  }
}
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
/** A turn's id: the moment it was asked. Out here, as it's only ever read on a visitor's move, never while drawing. */
const stamp = () => Date.now();
/** How long it thinks before an answer, as Claude Code does: a moment between THINK.min and THINK.max. */
const pause = () => THINK.min + Math.random() * (THINK.max - THINK.min);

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

/**
 * A field grows with what is typed, from two lines to four, as Claude Code's input does. On a touch screen it is drawn
 * smaller than it is set, so typing doesn't zoom the page (command-line.module.css): its place is the drawn height.
 */
function fit(f: HTMLTextAreaElement | null) {
  if (!f) return;
  f.style.height = "auto";
  f.style.height = `${f.scrollHeight}px`;
  const drawn = f.getBoundingClientRect().height;
  f.parentElement!.style.height = drawn < f.offsetHeight - 0.5 ? `${drawn}px` : "";
}

/** Where a command goes. A message stays here: the terminal asks its questions itself. */
const GO: Partial<Record<Command, { href: string; name: string }>> = {
  home: { href: "/", name: "the home page" },
  work: { href: "/work/", name: "the work" },
  cv: { href: "/cv/", name: "the CV" },
};

/**
 * A page here, named in a sentence as typing its name says it: "the CV", "AI Code Components", "this site’s design
 * system". A project keeps its own name as it is.
 */
function pageName(path: string): string {
  const name =
    Object.values(GO).find((g) => g?.href === path)?.name ?? PLACES.find((p) => p.href === path)?.label ?? crumbs(path).at(-1) ?? "the page";
  return path.startsWith("/work/") ? name : name.replace(/^(The|This) /, (w) => w.toLowerCase());
}

const REPLY: Partial<Record<Command, string>> = {
  ask: `Go ahead: ask me about ${TOPICS_LINE}, in your own words.`,
  help: `Type a question in your own words; work, cv, style guide or a project’s name (voy, trainline) to read it here, or open and the name to go to its page; linkedin; or message. I can answer about ${TOPICS_LINE}.`,
};

/** The questions for a message (src/lib/contact.ts), as the terminal asks them. */
const OWN = TOPICS.find((t) => t.own)!;
const OPTIONS = TOPICS.filter((t) => !t.own).map((t) => ({ value: t.key, label: t.label }));
const QUESTIONS = STEPS.length - 1;
const COUNT = ["No", "One", "Two", "Three", "Four"];
type Review = "send" | "change" | "stop";
const REVIEW: { value: Review; label: string }[] = [
  { value: "send", label: "Yes, send it" },
  { value: "change", label: "No, change something" },
  { value: "stop", label: "No, stop" },
];
/** The keys each question answers to, listed under it as Claude Code lists them. */
const KEYS: Record<Flow["step"], string> = {
  topic: "↑ ↓ or a letter to pick · Enter to go on · Esc to stop",
  message: "Enter to go on · Shift+Enter for a new line · Esc to go back",
  name: "Enter to go on · Esc to go back",
  email: "Enter to go on · Esc to go back",
  review: "↑ ↓ or a letter to pick · Enter to choose · Esc to go back",
};
const SENT = "Sent. Thanks, it’s in my inbox. I’ll reply soon.";
const STOPPED = "Stopped. Nothing was sent.";

/**
 * The hero window's session, drawn as Claude Code: what you asked, then a ● answer with its links under └, then
 * the input between grey rules with ❯, and a status line. Questions get written answers (src/content/knowledge.ts);
 * work and cv go to their pages. While the field is empty and not in use, it types its suggestions.
 *
 * "message" (or "email", "get in touch" and the like, src/lib/ask.ts) starts the questions for a message, in the
 * prompt's place, as Claude Code asks its own: what it's about, the message, a name and an email, one at a time, then
 * a look before it goes. Enter goes on and Esc goes back. It posts to the site's own handler (public/api/contact.php),
 * which emails the owner: nothing here holds an address. Without JavaScript, a plain form takes the prompt's place.
 */
export function CommandLine() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const router = useRouter();
  // The printouts, once loaded; false when they couldn't be: the printed turns then say where their pages are.
  const [lib, setLib] = useState<Printouts | null | false>(null);
  const print = () =>
    loadPrintouts().then(
      (m) => {
        setLib(m);
        return m;
      },
      () => {
        setLib((l) => l || false);
        return null;
      },
    );

  // The conversation lasts the visit: kept from page to page, and through a reload. It is read once mounted:
  // reading it while rendering would differ from the server's page.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let saved: SavedTurn[] = [];
    try {
      // Only the turns that can be read whole (src/lib/visit-state.ts).
      saved = readTurns(sessionStorage.getItem(TURNS));
    } catch {
      // Storage blocked: the conversation starts afresh.
      saved = [];
    }
    const kept: Turn[] = saved.map((t) => ({ ...t, ready: true }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring the visit's conversation after hydration
    setTurns(kept);
    setRestored(true);
    if (kept.some((t) => t.page)) void print();
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(
        TURNS,
        // What a visitor answered for a message stays in the page: never in the browser's storage.
        JSON.stringify(
          turns.filter((t) => t.ready).map((t) => ({ ...t, lines: undefined })),
        ),
      );
    } catch {
      // Storage full or blocked: the conversation lasts from page to page, but not through a reload.
    }
  }, [restored, turns]);

  // The questions for a message, while they're asked: where they are, what started them, and the sending.
  const [flow, setFlow] = useState<Flow | null>(null);
  const [opening, setOpening] = useState({ asked: "", intro: "" });
  const [sending, setSending] = useState<"idle" | "sending" | "failed">("idle");
  const [review, setReview] = useState<Review>("send");
  const busy = useRef(false);
  // The written answers, once the page has loaded and has nothing else to do: off the page's first load, and
  // there before most visitors type.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let call: number | undefined;
    const soon = () => {
      if ("requestIdleCallback" in window) call = window.requestIdleCallback(preload, { timeout: 3000 });
      else timer = setTimeout(preload, 1000);
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      window.removeEventListener("load", soon);
      clearTimeout(timer);
      if (call !== undefined) window.cancelIdleCallback(call);
    };
  }, []);

  // When the page opened, for the handler's check that no person sends within 3 seconds of it.
  const opened = useRef(0);
  useEffect(() => {
    opened.current = stamp();
  }, []);
  // Where the focus goes once the visitor's move is drawn: set by their moves, never as the page loads.
  const focusTo = useRef<"step" | "own" | "prompt" | "printout" | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const flowBox = useRef<HTMLDivElement>(null);
  const answerBox = useRef<HTMLTextAreaElement>(null);

  const field = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const idle = !focused && value === "" && !flow;
  // The suggestions in this visit's order: shuffled once, in the effect below, so the page as built stays the same.
  const order = useRef<string[] | null>(null);

  useEffect(() => {
    if (!idle) return;
    const suggestions = (order.current ??= suggestionsInOrder());
    let timer: ReturnType<typeof setTimeout>;
    // Reduced motion: the first suggestion, still. Set on a timer, as an effect may not set state as it runs.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer = setTimeout(() => setTyped(suggestions[0]), 0);
      return () => clearTimeout(timer);
    }
    const { type, hold } = tokens.terminal.typing;
    let i = 0;
    let n = 0;
    const step = () => {
      const word = suggestions[i];
      if (n <= word.length) {
        setTyped(word.slice(0, n++));
        timer = setTimeout(step, n > word.length ? hold : type);
      } else {
        i = (i + 1) % suggestions.length;
        n = 0;
        setTyped("");
        timer = setTimeout(step, type * 4);
      }
    };
    timer = setTimeout(step, 0);
    return () => clearTimeout(timer);
  }, [idle]);

  // The nudge (src/content/suggestions.ts): once a visit, after a quiet stretch with nothing asked, it asks how the
  // visitor's day is going. Typing, clicking or scrolling starts the stretch again; it never takes the focus.
  const quiet = restored && turns.length === 0 && !flow;
  useEffect(() => {
    if (!quiet || awake()) return;
    let timer: ReturnType<typeof setTimeout>;
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(nudge, NUDGE.after);
    };
    const nudge = () => {
      if (awake()) return;
      // Not to a window nobody can read, or over a line being typed: after the next quiet stretch, then.
      const mode = document.querySelector("[data-window]")?.getAttribute("data-mode");
      if (document.hidden || mode === "closed" || mode === "folded" || field.current?.value) return again();
      wake("nudged");
      preload();
      setTurns((t) => [...t, { id: stamp(), question: "", answer: NUDGE.text, ready: true, days: true }]);
    };
    const moves = ["scroll", "pointerdown", "keydown", "wheel", "touchstart"] as const;
    for (const m of moves) window.addEventListener(m, again, { passive: true });
    again();
    return () => {
      clearTimeout(timer);
      for (const m of moves) window.removeEventListener(m, again);
    };
  }, [quiet]);

  const asking = flow !== null;
  const message = flow?.draft.message;
  const at = flow?.step;
  useEffect(() => fit(field.current), [value, asking]);
  useEffect(() => fit(answerBox.current), [message, at]);

  useEffect(() => {
    const to = focusTo.current;
    if (!to) return;
    focusTo.current = null;
    if (to === "prompt") {
      field.current?.focus();
      return;
    }
    // The window shows a new printout from its first line (HeroWindow): its title takes the focus where it is.
    if (to === "printout") {
      const titles = document.querySelectorAll<HTMLElement>("[data-window] [role='log'] [data-printout] > * > p:first-child a");
      titles[titles.length - 1]?.focus({ preventScroll: true });
      return;
    }
    const box = flowBox.current;
    if (!box || !flow) return;
    const pick = (name: string) =>
      box.querySelector<HTMLElement>(`input[name="${name}"]:checked`) ??
      box.querySelector<HTMLElement>(`input[name="${name}"]`);
    const own = box.querySelector<HTMLInputElement>('input[name="other"]');
    const el =
      flow.step === "topic"
        ? own && (to === "own" || (flow.error && flow.draft.topic === "other"))
          ? own
          : pick("topic")
        : flow.step === "review"
          ? pick("review")
          : box.querySelector<HTMLElement>("[data-answer]");
    el?.focus({ preventScroll: true });
    // Back at an answer, the caret goes to its end, to carry on.
    if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === "text"))
      el.setSelectionRange(el.value.length, el.value.length);
    // The window keeps its last line in view as the answers grow (HeroWindow). Once it has, the question in hand
    // shows from its first line: at the foot of the window when all of it fits, at the top when it doesn't, as on a
    // phone, where a finger-sized option is taller than a line.
    requestAnimationFrame(() => {
      const body = box.closest<HTMLElement>("[data-body]");
      if (!body) return;
      const pad = parseFloat(getComputedStyle(body).paddingTop) || 0;
      const top = box.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - pad;
      body.scrollTop = Math.min(body.scrollHeight - body.clientHeight, top);
    });
  });

  /** The questions, from the start or past whatever they were handed: a question becomes the message. */
  function begin(start: Partial<Draft> = {}, said = "message") {
    wake("asked");
    const f = startFlow(start);
    const left = QUESTIONS - STEPS.indexOf(f.step);
    setOpening({
      asked: said,
      intro: `${start.message ? "I’ll pass your question on." : "Glad you’re getting in touch."} ${COUNT[left]} quick question${left === 1 ? "" : "s"}, then you see it before it goes.`,
    });
    setFlow(f);
    setSending("idle");
    setReview("send");
    focusTo.current = "step";
  }

  /** The questions end: the message went, or the visitor stopped. Either way the prompt is back, empty. */
  function finish(f: Flow, sent: boolean) {
    setTurns((ts) => [
      ...ts,
      {
        id: stamp(),
        question: opening.asked,
        answer: sent ? SENT : STOPPED,
        ready: true,
        ...(sent ? { sent: true, lines: answered({ ...f, step: "review" }) } : {}),
      },
    ]);
    setFlow(null);
    setSending("idle");
    focusTo.current = "prompt";
  }

  /** Posts the answers to the site's own handler (public/api/contact.php), which emails the owner. */
  async function send(f: Flow) {
    if (busy.current) return;
    const problem = checkStep("review", f.draft);
    if (problem) {
      setFlow({ ...f, error: problem });
      return;
    }
    busy.current = true;
    setSending("sending");
    const d = f.draft;
    const body = new URLSearchParams({
      topic: d.topic,
      other: d.topic === "other" ? d.other.trim() : "",
      message: d.message.trim(),
      name: d.name.trim(),
      email: d.email.trim(),
      // The plain form's trap for spam (PlainContact): no person fills it in.
      website: "",
      elapsed: String(stamp() - opened.current),
    });
    let ok = false;
    try {
      const r = await fetch("/api/contact.php", {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
      });
      ok = r.ok && (await r.json()).ok === true;
    } catch {
      ok = false;
    }
    busy.current = false;
    if (ok) finish(f, true);
    else setSending("failed");
  }

  const edit = (patch: Partial<Draft>) =>
    setFlow((f) => f && { ...f, draft: { ...f.draft, ...patch } });

  /** The answer to the question in hand: on to the next, or the same one, with what's wrong with it. */
  function answer(patch: Partial<Draft> = {}) {
    setFlow((f) => f && answerStep(f, patch));
    setSending("idle");
    focusTo.current = "step";
  }

  /** An option chosen outright: on to the message; for Something else, the visitor's own words first. */
  function pickTopic(v: string) {
    if (v === "other") {
      edit({ topic: "other" });
      focusTo.current = "own";
      return;
    }
    answer({ topic: v as TopicKey });
  }

  function back() {
    if (busy.current || !flow) return;
    setSending("idle");
    const prev = backStep(flow);
    if (!prev) return finish(flow, false);
    setFlow(prev);
    focusTo.current = "step";
  }

  function stop() {
    if (busy.current || !flow) return;
    finish(flow, false);
  }

  function decide(v: Review) {
    if (!flow) return;
    if (v === "send") void send(flow);
    else if (v === "stop") stop();
    else {
      // Back to the first question, every answer kept: Enter walks through them to here again.
      setSending("idle");
      setReview("send");
      setFlow({ ...flow, step: "topic", error: null });
      focusTo.current = "step";
    }
  }

  // Esc goes back a question, and from the first stops, as Claude Code's Esc cancels. Taken here, so a window that
  // fills the screen keeps it (HeroWindow).
  function flowKeys(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    back();
  }

  // Enter goes on; in the message, Shift+Enter is a new line.
  function answerKeys(e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    answer();
  }

  function run(e?: FormEvent) {
    e?.preventDefault();
    const question = value.trim();
    if (!question) return;
    setValue("");
    wake("asked");
    reply(question, question, (r, pending) => act(question, r, pending));
  }

  /**
   * Answers a line at once where it can be told (src/lib/ask-now.ts), or from the written answers once loaded. Sent
   * before they have come (the moment a page loads), its turn thinks while they come, and the answer takes the
   * thinking line's place within the pause every answer takes.
   */
  function reply(question: string, line: string, then: (r: AskResult, pending?: Pending) => void) {
    const r = askHere(line);
    if (r) return then(r);
    const pending: Pending = { id: stamp(), word: nextThought() };
    setTurns((t) => [...t, { id: pending.id, question, answer: "", word: pending.word, ready: false }]);
    // The first of the answers and the wait settles the turn; the other comes to nothing.
    let settled = false;
    const lost = () => {
      if (settled) return;
      settled = true;
      setTurns((t) => t.map((x) => (x.id === pending.id ? { ...x, answer: LOST, ready: true, handover: true } : x)));
    };
    const wait = window.setTimeout(lost, WAIT);
    void loadAnswers().then(
      (m) => {
        window.clearTimeout(wait);
        if (settled) return;
        settled = true;
        then(m.ask(line), pending);
      },
      () => {
        window.clearTimeout(wait);
        lost();
      },
    );
  }
  /** A pending turn's thinking line, taken away when its line opened a page or the questions for a message. */
  const drop = (pending?: Pending) => {
    if (pending) setTurns((t) => t.filter((x) => x.id !== pending.id));
  };

  /** What a typed line asked for, done: a command, a page opened here, a link out, or an answer in its turn. */
  function act(question: string, r: AskResult, pending?: Pending) {
    // The question log: on the live site only, without the asker's details (src/lib/asked.ts). Only what is typed
    // here: never the message form's answers.
    const line = asked(question, r, window.location.hostname);
    if (line) sendAsked(line);
    if (r.kind === "command" && r.command === "contact") {
      drop(pending);
      begin({}, question);
      return;
    }
    // As a terminal's clear: the conversation goes, the greeting stays.
    if (r.kind === "command" && r.command === "clear") {
      setTurns([]);
      return;
    }
    const place = r.kind === "command" ? GO[r.command] : r.kind === "go" && !r.external ? { href: r.href, name: r.label } : undefined;
    if (place) {
      drop(pending);
      // Inside the site, without a reload: the window stays as it is, full screen included (the owner: every mode
      // carries from page to page). Full screen hides the page it opened, so it says where that is.
      if (document.querySelector("[data-window]")?.getAttribute("data-mode") === "zoomed")
        setTurns((t) => [
          ...t,
          { id: stamp(), question, answer: `Opened ${pageName(place.href)} behind this window: Esc or the green light shows it.`, ready: true },
        ]);
      // Already at the address (the work on the work page, the home page on it), Next.js would not move: it goes there itself.
      if (!toSectionHere(place.href)) router.push(place.href);
      return;
    }
    // A link out opens now, while the key press still counts as the visitor's (later, browsers block the tab);
    // the reply links it too, in case they did.
    if (r.kind === "go") window.open(r.href, "_blank", "noopener,noreferrer");
    respond(question, r, false, pending);
  }

  /** The nudge's answer, picked: its reply comes as a typed one's does, but stays out of the question log. */
  function day(nudge: number, label: string, words: string, e: MouseEvent<HTMLButtonElement>) {
    setTurns((ts) => ts.map((x) => (x.id === nudge ? { ...x, days: false } : x)));
    reply(label, words, (r, pending) => respond(label, r, false, pending));
    // The answers go once one is picked, so the focus goes back to the prompt, for what comes next. Not after a
    // finger's tap (only a keyboard's press has no click count): on a phone, the prompt's keyboard would cover the reply.
    if (e.detail === 0 || !window.matchMedia("(pointer: coarse)").matches) focusTo.current = "prompt";
  }

  // Full screen hides the page behind, so a page opened from a link in the conversation (a printout's, or an answer's)
  // says where it opened, as a typed name does. A link out, a file, or a part of the page you're on opens nothing there.
  useEffect(() => {
    const el = log.current;
    if (!el) return;
    const click = (e: globalThis.MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      const href = a?.getAttribute("href");
      if (!a || !href || a.target === "_blank" || a.hasAttribute("download") || !/^\/([\w.-]+\/)*(#[\w-]+)?$/.test(href)) return;
      const path = href.split("#")[0];
      if (path === location.pathname || document.querySelector("[data-window]")?.getAttribute("data-mode") !== "zoomed") return;
      setTurns((t) => [
        ...t,
        { id: stamp(), question: "", answer: `Opened ${pageName(path)} behind this window: Esc or the green light shows it.`, ready: true },
      ]);
    };
    el.addEventListener("click", click);
    return () => el.removeEventListener("click", click);
  }, []);

  /** A name picked in a printout prints its page, as if typed; it stays out of the question log, as the nudge does. */
  const pick: OnShow = (page, label, e) => {
    wake("asked");
    respond(label, { kind: "show", href: page, label }, e.detail === 0);
  };

  /**
   * A line's turn: it thinks for a moment, as Claude Code does, then the answer takes the thinking line's place. A
   * page printed here loads quietly behind while it thinks, so it opens at once when asked; the page behind stays.
   */
  function respond(question: string, r: AskResult, keyboard = false, pending?: Pending) {
    const word = pending?.word ?? nextThought();
    const id = pending?.id ?? stamp();
    const turn: Turn =
      r.kind === "show"
        ? {
            id,
            question,
            answer: `${r.label}, on its page.`,
            links: [{ label: r.label, href: r.href }],
            page: r.href,
            word,
            ready: false,
          }
        : r.kind === "go"
        ? {
            id,
            question,
            answer: `Opening ${r.label} in a new tab.`,
            links: [{ label: r.label, href: r.href }],
            word,
            ready: false,
          }
        : r.kind === "answer"
        ? {
            id,
            question,
            answer: r.entry.answer,
            links: r.entry.links,
            word,
            ready: false,
            ...(r.entry.handover ? { handover: true } : {}),
          }
        : r.kind === "command"
          ? {
              id,
              question,
              answer: REPLY[r.command] ?? "",
              word,
              ready: false,
              ...(r.command === "help" ? { write: true } : {}),
            }
          : {
              id,
              question,
              answer: `I don’t have a written answer for that yet. Ask me about ${TOPICS_LINE}, or send the question to me.`,
              word,
              ready: false,
              handover: true,
            };
    if (pending) setTurns((t) => t.map((x) => (x.id === pending.id ? turn : x)));
    else setTurns((t) => [...t, turn]);
    const wait = Math.max(0, pause() - (pending ? stamp() - pending.id : 0));
    const ready = (live?: Partial<Turn>) =>
      setTurns((ts) => ts.map((x) => (x.id === turn.id ? { ...x, ...live, ready: true } : x)));
    // London's weather is looked up while it thinks, from the site's own handler; the answer waits for it, a few
    // seconds at most. Without it, the written answer says it can't see the sky.
    if (r.kind === "answer" && r.entry.id === "weather")
      void Promise.all([londonWeather(), new Promise((done) => setTimeout(done, wait))]).then(([w]) =>
        ready(w ? { answer: weatherAnswer(w, question), links: [WEATHER_CREDIT] } : undefined),
      );
    // The time and the date, read from the clock as it answers, as a terminal's date does.
    else if (r.kind === "answer" && r.entry.id === "time") setTimeout(() => ready({ answer: timeAnswer(new Date()) }), wait);
    else if (r.kind === "show") {
      router.prefetch(r.href);
      void Promise.all([print(), new Promise((done) => setTimeout(done, wait))]).then(([m]) => {
        ready(m?.printout(r.href) ? undefined : { page: undefined });
        if (keyboard) focusTo.current = "printout";
      });
    } else setTimeout(() => ready(), wait);
  }

  function keys(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) run(e);
  }

  const errorId = `${id}-error`;
  const keysId = `${id}-keys`;
  const answerId = `${id}-answer`;
  const keptId = `${id}-kept`;
  const said = flow?.step === "message" || flow?.step === "name" || flow?.step === "email" ? flow.step : null;
  const described = [flow?.error ? errorId : "", keysId].filter(Boolean).join(" ");
  const invalid = flow?.error ? ({ "aria-invalid": true } as const) : {};

  return (
    <div className={s.session}>
      <p className={s.tip}>
        Ask me anything about my work, or type work, cv or message.
        <span className={s.kept} id={keptId}>
          Questions are kept to improve the answers, never who asked.
        </span>
      </p>
      <div ref={log} className={s.log} role="log" aria-live="polite" aria-label="Answers">
        {turns.map((t) => (
          <div key={t.id} className={s.turn}>
            {t.question && (
              <p className={s.asked} data-asked="">
                {t.question}
              </p>
            )}
            {!t.ready && t.word && <Thinking word={t.word} />}
            {t.ready && t.page && lib && lib.printout(t.page) ? (
              <Printed p={lib.printout(t.page)!} onShow={pick} />
            ) : (
              t.ready &&
              !(t.page && lib === null) && (
                <Message tone={t.sent ? "green" : undefined}>
                  <p>{t.answer}</p>
                </Message>
              )
            )}
            {t.ready &&
              t.lines?.map(([q, a]) => (
                <Result key={q}>
                  <span className={s.said}>
                    {q} → {a}
                  </span>
                </Result>
              ))}
            {t.ready &&
              !(t.page && lib !== false && (lib === null || lib.printout(t.page))) &&
              t.links?.map((l) => (
                <Result key={l.href}>
                  <a
                    href={l.href}
                    {...(l.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {l.label}
                    {l.href.startsWith("http") && <span className="visually-hidden"> (opens in a new tab)</span>}
                  </a>
                </Result>
              ))}
            {t.ready && t.handover && (
              <Result>
                <button
                  type="button"
                  className={s.handover}
                  onClick={() => begin({ topic: "question", message: t.question })}
                >
                  Send this question to Tasos
                </button>
              </Result>
            )}
            {t.ready && t.days && (
              <Result>
                <span className={s.days}>
                  {NUDGE.days.map(([label, words]) => (
                    <button key={label} type="button" className={s.handover} onClick={(e) => day(t.id, label, words, e)}>
                      {label}
                    </button>
                  ))}
                </span>
              </Result>
            )}
            {t.ready && t.write && (
              <Result>
                <button type="button" className={s.handover} onClick={() => begin()}>
                  Write to Tasos
                </button>
              </Result>
            )}
          </div>
        ))}
        {flow && (
          <div className={s.turn}>
            <p className={s.asked}>{opening.asked}</p>
            <Message>
              <p>{opening.intro}</p>
            </Message>
            {answered(flow).map(([q, a]) => (
              <Result key={q}>
                <span className={s.said}>
                  {q} → {a}
                </span>
              </Result>
            ))}
            {sending === "sending" && <Thinking word="Sending" />}
          </div>
        )}
      </div>
      {flow ? (
        <div className={s.flow} ref={flowBox} onKeyDown={flowKeys} data-flow={flow.step}>
          {flow.step === "topic" ? (
            <Choice
              name="topic"
              question={
                <>
                  {ASK.topic} <span className={s.count}>1 of {QUESTIONS}</span>
                </>
              }
              options={OPTIONS}
              other={{ label: OWN.label, name: "other", field: "In your words" }}
              otherInput={{
                value: flow.draft.other,
                onChange: (e) => edit({ other: e.target.value }),
                maxLength: LIMITS.other,
                ...(flow.error && flow.draft.topic === "other"
                  ? { "aria-invalid": true, "aria-describedby": errorId }
                  : {}),
              }}
              value={flow.draft.topic}
              onChange={(v) => edit({ topic: v as TopicKey })}
              onPick={pickTopic}
              onEnter={() => answer()}
              describedBy={described}
              hint={null}
            />
          ) : flow.step === "review" ? (
            <Choice
              name="review"
              question="Send this to Tasos?"
              options={REVIEW}
              value={review}
              onChange={(v) => setReview(v as Review)}
              onPick={(v) => decide(v as Review)}
              onEnter={() => decide(review)}
              describedBy={described}
              hint={null}
            />
          ) : said ? (
            <>
              <label className={s.ask} htmlFor={answerId}>
                {ASK[said]}{" "}
                <span className={s.count}>
                  {STEPS.indexOf(said) + 1} of {QUESTIONS}
                </span>
              </label>
              {/* Its own form for each question: the message's grown height never carries over to the next. */}
              <form
                key={said}
                className={s.input}
                onSubmit={(e) => {
                  e.preventDefault();
                  answer();
                }}
                noValidate
              >
                <span className={s.field}>
                  {said === "message" ? (
                    <textarea
                      ref={answerBox}
                      id={answerId}
                      data-answer=""
                      className={s.text}
                      name="message"
                      rows={2}
                      value={flow.draft.message}
                      onChange={(e) => edit({ message: e.target.value })}
                      onKeyDown={answerKeys}
                      maxLength={LIMITS.message}
                      enterKeyHint="next"
                      aria-describedby={described}
                      {...invalid}
                    />
                  ) : (
                    <input
                      id={answerId}
                      data-answer=""
                      className={`${s.text} ${s.one}`}
                      type={said === "email" ? "email" : "text"}
                      name={said}
                      autoComplete={said}
                      autoCapitalize={said === "name" ? "words" : "off"}
                      spellCheck={false}
                      enterKeyHint={said === "email" ? "done" : "next"}
                      maxLength={LIMITS[said]}
                      value={flow.draft[said]}
                      onChange={(e) => edit({ [said]: e.target.value } as Partial<Draft>)}
                      onKeyDown={answerKeys}
                      aria-describedby={described}
                      {...invalid}
                    />
                  )}
                </span>
              </form>
            </>
          ) : null}
          {flow.error && (
            <p id={errorId} className={s.error} role="alert">
              {flow.error}
            </p>
          )}
          {sending === "failed" && (
            <p className={s.error} role="alert">
              It didn’t go through. Press Enter to try again, or message me on{" "}
              <a href={site.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn<span className="visually-hidden"> (opens in a new tab)</span>
              </a>
              .
            </p>
          )}
          <p className={s.keys} id={keysId}>
            <span className={s.keyNames}>{KEYS[flow.step]}</span>
            {flow.step !== "topic" && (
              <button type="button" className={s.move} onClick={back}>
                Back
              </button>
            )}
            <button type="button" className={s.move} onClick={stop}>
              Stop
            </button>
          </p>
        </div>
      ) : (
        <form
          className={s.input}
          onSubmit={run}
          role="search"
          aria-label="Command line"
        >
          <label className="visually-hidden" htmlFor={id}>
            Ask a question, or type a command: message, work, cv or help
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
              onFocus={() => {
                setFocused(true);
                preload();
              }}
              onBlur={() => setFocused(false)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              maxLength={500}
              aria-describedby={keptId}
            />
            {idle && (
              <span className={s.ghost} aria-hidden="true">
                {typed}
                <span className={s.cursor} />
              </span>
            )}
          </span>
        </form>
      )}
      <noscript>
        <PlainContact />
      </noscript>
      <StatusLine
        label="Status"
        items={[
          { text: "written answers", tone: "yellow" },
          { text: "~/portfolio", tone: "cyan" },
          { text: "open to work", tone: "green" },
          { text: "? to message me" },
        ]}
      />
    </div>
  );
}
