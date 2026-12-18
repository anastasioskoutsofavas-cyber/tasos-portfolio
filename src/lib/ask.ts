import { knowledge, TOPICS, type Entry } from "@/content/knowledge";
import { PLACES, WORK } from "@/content/places";
import { REAL_WORDS } from "@/content/real-words";
import { alike, early, MEANT, normalise, slipped, textOf, type AskResult, type Stage } from "@/lib/ask-now";

export { normalise, type AskResult, type Command } from "@/lib/ask-now";

/**
 * Slang and contractions typed without their apostrophe, read as their words, in a question and in the phrases
 * alike: "who r u" is "who are you", "whats ur name" is "what s your name", "dev" is "developer".
 */
const SLANG: Record<string, string> = {
  u: "you",
  r: "are",
  ur: "your",
  ya: "you",
  wat: "what",
  wot: "what",
  wut: "what",
  waht: "what",
  whats: "what s",
  im: "i m",
  ive: "i ve",
  youre: "you re",
  dont: "don t",
  cant: "can t",
  doesnt: "doesn t",
  didnt: "didn t",
  isnt: "isn t",
  wont: "won t",
  hows: "how s",
  thats: "that s",
  whos: "who s",
  wheres: "where s",
  abt: "about",
  pls: "please",
  plz: "please",
  dev: "developer",
  devs: "developers",
  exp: "experience",
  yrs: "years",
  rn: "right now",
  atm: "at the moment",
  urself: "yourself",
  doin: "doing",
  hes: "he s",
};

/**
 * A question about him is a question to him, as the answers are written: "is he" is "are you", "does Tasos" is
 * "do you", "his" and "Tasos's" are "your", "him" is "you". Tasos alone stays his name ("tasos" answers who he is).
 */
const TO_YOU: Record<string, string> = { is: "are", was: "were", does: "do", has: "have" };
const PERSON: [RegExp, (...m: string[]) => string][] = [
  [/\btasos s\b/g, () => "your"],
  [/\b(is|was|does|has) (?:he|tasos)\b/g, (_, verb) => `${TO_YOU[verb]} you`],
  [/\b(did|do|can|could|would|will|should) tasos\b/g, (_, verb) => `${verb} you`],
  [/\bhe (is|was|does|has)\b/g, (_, verb) => `you ${TO_YOU[verb]}`],
  [/\bhe s\b/g, () => "you re"],
  [/\b(?:he|him)\b/g, () => "you"],
  [/\bhis\b/g, () => "your"],
  [/\bhimself\b/g, () => "yourself"],
];

/** A line's or a phrase's words, as normalise() writes them, slang read as its words, him read as you. */
const read = (text: string) =>
  PERSON.reduce(
    (line, [re, to]) => line.replace(re, to),
    normalise(text)
      .split(" ")
      .flatMap((w) => (SLANG[w] ?? w).split(" "))
      .join(" "),
  ).split(" ");

/**
 * How many of the words an answer's phrases explain: each phrase found, word for word and in order, covers its
 * words, and each word counts once, however many phrases hold it ("skills" is the skills answer's "skill" and its
 * "skills", one word). So "ai pipeline" outweighs "ai", and a list of near-synonyms doesn't outweigh a name.
 */
function cover(words: string[], phrases: string[][]): number {
  const covered = new Set<number>();
  for (const phrase of phrases)
    for (let i = 0; i + phrase.length <= words.length; i++)
      if (phrase.every((p, k) => same(words[i + k], p))) for (let k = 0; k < phrase.length; k++) covered.add(i + k);
  return covered.size;
}

/**
 * The work's projects by their names, for a question that names one no written answer covers ("what is metaltech?"):
 * matched word for word, without the slips forgiven elsewhere ("kale" is not Kaloe). A project with a written answer
 * keeps it ("tell me about alexandroupolis.com"), and a name of everyday words only names no project here: "one design
 * system" in a question asks about design systems.
 */
const EVERYDAY = new Set(["one", "design", "system", "systems", "ai", "code", "components", "booking", "engine"]);
const ANSWERED = new Set(knowledge.flatMap((e) => e.match.map(normalise)));
const PROJECTS = WORK.map(([key, name, ...also]) => ({
  href: `/work/${key}/`,
  label: name,
  names: [...new Set([name, key, ...also].map(normalise))],
}))
  .filter((p) => !p.names.some((n) => ANSWERED.has(n)))
  // The site's own pages that print, named in a question, print as a project does ("is the word ascii skill free?").
  .concat(PLACES.filter((p) => p.prints && !p.href.startsWith("/work/")).map(({ href, label, names }) => ({ href, label, names })))
  .map((p) => ({ ...p, names: p.names.map((n) => n.split(" ")).filter((n) => n.some((w) => !EVERYDAY.has(w))) }));

/** Whether the words hold the phrase exactly, in order. */
const exactly = (words: string[], phrase: string[]) =>
  words.some((_, i) => i + phrase.length <= words.length && phrase.every((p, k) => words[i + k] === p));

/** Each answer's phrases, read once. */
const PHRASES: [Entry, string[][]][] = knowledge.map((e) => [e, e.match.map(read)]);

/**
 * A project's other names find the answer written for it: "the zebra design system" in a question is Zebra's answer,
 * where "design system" alone would outweigh "zebra". Only for a project one answer covers by one of its names, and
 * never a name of everyday words only, which stays a general question ("one design system for many brands").
 */
for (const [key, name, ...also] of WORK) {
  const names = [...new Set([name, key, ...also].map(normalise))];
  const owners = PHRASES.filter(([, phrases]) => phrases.some((p) => names.includes(p.join(" "))));
  if (owners.length !== 1) continue;
  for (const n of names)
    if (n.includes(" ") && !ANSWERED.has(n) && n.split(" ").some((w) => !EVERYDAY.has(w))) owners[0][1].push(read(n));
}

/** Every word the answers' phrases hold. */
export const KNOWN: ReadonlySet<string> = new Set(PHRASES.flatMap(([, phrases]) => phrases.flat()));
/** Words spelled right that a slip would read as another (src/content/real-words.ts). */
const REAL = new Set(REAL_WORDS);

/**
 * Two words are the same word: alike (exactly, or a plural), or one typed with a slip for the other (src/lib/ask-now.ts).
 * A word typed as written is meant, never a slip for another: one an answer knows ("claude" is not "clause",
 * "passport" not "password"), or one spelled right ("spring" is not "spying", "contrast" not "contract"), unless it is
 * the word with an ending ("closed" is "close").
 */
const same = (word: string, term: string) =>
  alike(word, term) || (!KNOWN.has(word) && (!REAL.has(word) || word.startsWith(term)) && slipped(word, term));

/**
 * Every word a typed word can be read as a slip for: the phrases' words, the places' names and the one-word commands.
 * The list of words spelled right is made from these.
 */
export const SLIP_TERMS: readonly string[] = [
  ...new Set([
    ...PHRASES.flatMap(([, phrases]) => phrases.flat()),
    ...PLACES.flatMap((p) => [...p.names, ...(p.opened ?? [])]).flatMap((n) => n.split(" ")),
    ...MEANT,
  ]),
];

/** The command a word typed with a slip means, unless an answer knows the word ("contract" asks about contract work). */
const meant = (word: string) => (KNOWN.has(word) || MEANT.includes(word) ? undefined : MEANT.find((w) => same(word, w)));

/** The written answers' judgement, for the steps they share with the first stage. */
const FULL: Stage = {
  same,
  meant,
  typed(line) {
    // A line in another script, Greek's hello: normalise() keeps only a-z and digits, so it's read as typed.
    const typed = line.slice(0, 500).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const script = knowledge.find((e) => e.typed?.test(typed));
    return script && { kind: "answer", entry: script };
  },
  empty: () => ({ kind: "none", topics: TOPICS }),
};

/**
 * What a line typed at the hero's prompt asks for: a command, a page or link to open, a written answer, or nothing
 * it can answer (with the topics it can). A line that is only a place's name opens it, unless it ends in "?": then
 * it's a question. A phrase scores its length in words, so "ai pipeline" outweighs "ai"; the highest score wins,
 * and on a tie the entry listed first.
 */
export function ask(line: string): AskResult {
  const text = textOf(line);
  const first = early(line, text, FULL);
  if (typeof first === "string") return ask(first);
  if (first) return first;
  // A reply ("busy", "pretty good, thanks") is the whole line or nothing (src/content/knowledge.ts).
  const reply = knowledge.find((e) => e.line?.test(text));
  if (reply) return { kind: "answer", entry: reply };
  const words = read(text);
  let best: Entry | null = null;
  let top = 0;
  for (const [entry, phrases] of PHRASES) {
    const score = cover(words, phrases);
    if (score > top) [best, top] = [entry, score];
  }
  // A project the question names outweighs as many words of an answer; on a tie the answer wins ("trainline?").
  let project: (typeof PROJECTS)[number] | null = null;
  for (const p of PROJECTS) {
    const score = Math.max(0, ...p.names.filter((n) => exactly(words, n)).map((n) => n.length));
    if (score > top) [project, top] = [p, score];
  }
  if (project) return { kind: "show", href: project.href, label: project.label };
  if (best) return { kind: "answer", entry: best };
  // No phrase scored, but the line still fits an answer: "did you work at google?" is about the roles.
  const otherwise = knowledge.find((e) => e.otherwise?.test(words.join(" ")));
  if (otherwise) return { kind: "answer", entry: otherwise };
  // No written answer, but a word for a message (a typo aside, as in "can i sedn you a message?"): the questions.
  if (/\b(message|contact|(e ?)?mail|in touch)\b/.test(text)) return { kind: "command", command: "contact" };
  return { kind: "none", topics: TOPICS };
}
