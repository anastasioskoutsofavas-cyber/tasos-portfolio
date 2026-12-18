import { tokens } from "@/tokens/tokens";

/**
 * What the prompt types by itself, in turn, while nobody is typing: the work first, then the rest in a new order each
 * visit, so a visitor who stays sees more of what they can ask. Each is a line the terminal answers.
 */
export const SUGGESTIONS = [
  "view the work",
  "show me the cv",
  "send me a message",
  "what's your process?",
  "how do you use ai?",
  "are you available?",
  "what is outboxed?",
  "what's the weather in london?",
  "tell me a joke",
  "neofetch",
];

/** The suggestions for one visit: the work first, the rest shuffled (Fisher–Yates), each once. */
export function suggestionsInOrder(random: () => number = Math.random): string[] {
  const rest = SUGGESTIONS.slice(1);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [SUGGESTIONS[0], ...rest];
}

const BLINK = parseFloat(tokens.terminal.cursor.blink) * 1000;

/**
 * After a quiet stretch (no typing, clicking or scrolling), once a visit, the terminal asks how the visitor's day is
 * going, with three answers to pick from (or type). It comes once the cursor has blinked forty times, as it says.
 */
export const NUDGE = {
  after: Math.round(40 * BLINK),
  text: "Still there? This cursor has blinked about forty times waiting for you. How’s your day going?",
  days: [
    ["Good", "good"],
    ["Busy", "busy"],
    ["Just looking", "just looking"],
  ] as const,
};
