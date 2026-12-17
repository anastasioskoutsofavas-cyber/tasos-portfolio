/**
 * The terminal's questions: what it asks a visitor who wants to send a message, in order, and how each answer is
 * checked before it moves on. The same checks run in the handler on the server (public/api/contact-lib.php); these
 * are for the visitor. Without scripts, the terminal's plain form asks the same (src/components/hero/PlainContact.tsx).
 */

export type TopicKey = "role" | "project" | "question" | "other";

export type Topic = {
  key: TopicKey;
  letter: string;
  label: string;
  /** Whether choosing it asks for the visitor's own words. */
  own?: boolean;
};

/** "What's it about?": picked by click, the arrow keys and Enter, or the letter. */
export const TOPICS: readonly Topic[] = [
  { key: "role", letter: "A", label: "A role" },
  { key: "project", letter: "B", label: "Project work" },
  { key: "question", letter: "C", label: "A question" },
  { key: "other", letter: "D", label: "Something else", own: true },
];

export type Step = "topic" | "message" | "name" | "email" | "review";

export const STEPS: readonly Step[] = ["topic", "message", "name", "email", "review"];

export type Draft = {
  topic: TopicKey | "";
  /** The visitor's own words for "Something else". */
  other: string;
  message: string;
  name: string;
  email: string;
};

export const LIMITS = { other: 100, message: 5000, name: 100, email: 254 } as const;

/** The subject is always one of these, never the visitor's words, so nothing they type reaches a mail header. */
export function subjectFor(topic: TopicKey): string {
  const words: Record<TopicKey, string> = { role: "a role", project: "project work", question: "a question", other: "something else" };
  return `Portfolio: ${words[topic]}`;
}

export function draftFrom(start: Partial<Draft>): Draft {
  return { topic: "", other: "", message: "", name: "", email: "", ...start };
}

/** A plain address: one @, a dot in the domain, and no spaces or line breaks (which could reach a mail header). */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What stops the flow at this step, in words the visitor can act on; null when the answer will do. */
export function checkStep(step: Step, d: Draft): string | null {
  switch (step) {
    case "topic":
      if (!d.topic) return "Choose what it’s about.";
      if (d.topic === "other" && !d.other.trim()) return "Say in a few words what it’s about.";
      if (d.other.length > LIMITS.other) return `Keep it under ${LIMITS.other} characters.`;
      return null;
    case "message":
      if (!d.message.trim()) return "Write your message.";
      if (d.message.length > LIMITS.message) return "Keep it under 5,000 characters.";
      return null;
    case "name":
      if (!d.name.trim()) return "Write your name.";
      if (d.name.length > LIMITS.name) return `Keep it under ${LIMITS.name} characters.`;
      return null;
    case "email": {
      const email = d.email.trim();
      if (!EMAIL.test(email) || email.length > LIMITS.email) return "Write your full email address, so I can reply.";
      return null;
    }
    case "review":
      for (const s of STEPS.slice(0, -1)) {
        const problem = checkStep(s, d);
        if (problem) return problem;
      }
      return null;
  }
}

/** Where the terminal is in its questions: the step in hand, the answers so far, and what's wrong with this one. */
export type Flow = { step: Step; draft: Draft; error: string | null };

/** The questions from the start, or past whatever they were handed: a question the terminal couldn't answer is
 *  already the message, so it asks the name next. */
export function startFlow(start: Partial<Draft> = {}): Flow {
  const draft = draftFrom(start);
  const step = STEPS.find((s) => s === "review" || checkStep(s, draft) !== null)!;
  return { step, draft, error: null };
}

/** The visitor's answer to the step in hand: on to the next question, or stay with what's wrong with it. */
export function answerStep(flow: Flow, answer: Partial<Draft>): Flow {
  const draft = { ...flow.draft, ...answer };
  const error = checkStep(flow.step, draft);
  if (error) return { ...flow, draft, error };
  return { step: STEPS[Math.min(STEPS.indexOf(flow.step) + 1, STEPS.length - 1)], draft, error: null };
}

/** The four questions, in the terminal's words: each is its answer's label. */
export const ASK: Record<Exclude<Step, "review">, string> = {
  topic: "What’s it about?",
  message: "What would you like to say?",
  name: "What’s your name?",
  email: "And your email, so I can reply?",
};

/** What's been answered before the question in hand, as [question, answer]: the lines kept above it. */
export function answered(flow: Flow): [string, string][] {
  const d = flow.draft;
  const about = d.topic === "other" ? `${TOPICS.find((t) => t.own)!.label}: ${d.other.trim()}` : (TOPICS.find((t) => t.key === d.topic)?.label ?? "");
  const said: Record<Exclude<Step, "review">, string> = { topic: about, message: d.message.trim(), name: d.name.trim(), email: d.email.trim() };
  return STEPS.slice(0, STEPS.indexOf(flow.step))
    .filter((s): s is Exclude<Step, "review"> => s !== "review")
    .map((s) => [ASK[s], said[s]]);
}

/** A step back, keeping every answer; from the first question, out of the questions (null). */
export function backStep(flow: Flow): Flow | null {
  const i = STEPS.indexOf(flow.step);
  return i === 0 ? null : { ...flow, step: STEPS[i - 1], error: null };
}
