/**
 * The footer's questions: what the contact flow asks, in order, and how each answer is checked before it moves on.
 * The same checks run in the handler on the server (public/api/contact-lib.php); these are for the visitor.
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

/** The terminal asks the footer to take over: its question becomes the message (src/components/ContactFlow.tsx). */
export const CONTACT_START = "contact:start";

export type ContactStart = { topic?: TopicKey; message?: string };

export function startContact(detail: ContactStart = {}) {
  window.dispatchEvent(new CustomEvent<ContactStart>(CONTACT_START, { detail }));
}
