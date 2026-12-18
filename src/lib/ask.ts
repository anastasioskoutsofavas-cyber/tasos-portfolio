import { knowledge, TOPICS, VERDICT, type Entry, type Topic } from "@/content/knowledge";
import { PLACES, WORK } from "@/content/places";

export type Command = "home" | "work" | "cv" | "contact" | "ask" | "help" | "clear";
export type AskResult =
  | { kind: "command"; command: Command }
  | { kind: "go"; href: string; label: string; external: boolean }
  /** A page here, printed in the terminal (src/lib/printouts.ts) while the page behind stays where it is. */
  | { kind: "show"; href: string; label: string }
  | { kind: "answer"; entry: Entry }
  | { kind: "none"; topics: readonly Topic[] };

/** A whole line that is a command. Checked first, so "did you work at Trainline?" is a question, not `work`. */
const COMMANDS: [Command, RegExp][] = [
  ["help", /^(help|commands|man|h)$/],
  ["clear", /^(clear|cls|reset)$/],
  ["home", /^(home|home ?page|go home|go to the home ?page|cd|cd ~|~)$/],
  // Opened, the work and the CV go to their pages, a short word before them typed as it comes ("open teh work",
  // "open ur cv"); alone or shown, they print in the terminal (PRINTS). There's no about page: about is the CV.
  ["work", /^(cd work|(open|go to|goto|go|visit|launch|load) ([a-z]{1,4} )?work( page)?)$/],
  ["cv", /^(cd (cv|about)|(open|go to|goto|go|visit|launch|load) ([a-z]{1,4} )?(cv|about( me| tasos)?)( page)?)$/],
  [
    "contact",
    /^(contact|contact me|send (me )?a (request|message)|get in touch|hire me|(e ?)?mail|message( me)?|write( to (me|you|tasos))?|reach out|talk( to (me|you|tasos))?|lets talk|let s talk)$/,
  ],
  ["ask", /^(ask|ask a question)$/],
];

/**
 * A whole line that prints the work's list or the CV in the terminal, the owner's "terminal view": the name alone,
 * a shell's way to list ("ls"), or shown, a short word before it typed as it comes ("show me thw work", "view ur cv").
 * The owner: "make about print the CV instead". "who are you?" is still a question, with its written answer.
 */
const PRINTS: [href: string, label: string, line: RegExp][] = [
  ["/work/", "The work", /^(work|ls( [a-z]+)?|sl|ll|dir|projects?|(list|view|show|see|cat|print|read)( me)?( [a-z]{1,4})? (work|projects?|portfolio))$/],
  // Its PDF is the printout's first line: download cv, cv pdf and pdf print it too.
  ["/cv/", "The CV", /^(cv|resume|about( me| tasos)?|(cv|resume) pdf|pdf|(view|show|see|cat|print|read|download|get)( me)?( [a-z]{1,4})? (cv|resume|about( me| tasos)?)( pdf| as a pdf)?)$/],
];

/** Lower case, punctuation to spaces, one space between words: "Next.js?" becomes "next js". */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Edit distance where swapping two neighbouring letters counts once ("desing" is one step from "design"). */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * Two words are the same word: exactly, or with one slip from five letters, two from eight. A slip never changes
 * the first letter: typos rarely do, and other words often differ only there ("looking" is not "booking"). A word
 * an answer knows is typed as meant, never as a slip for another: "claude" is not "clause", "passport" not "password".
 */
function same(word: string, term: string): boolean {
  if (word === term) return true;
  // A plural is the same word, from three letters: "logos" is "logo", "fonts" is "font" ("ais" isn't "ai").
  if ((term.length >= 3 && word === `${term}s`) || (word.length >= 3 && term === `${word}s`)) return true;
  if (term.length < 5 || word.length < 4 || word[0] !== term[0] || KNOWN.has(word)) return false;
  return distance(word, term) <= (term.length >= 8 ? 2 : 1);
}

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
 * The words before a place's name that open its page ("open", "go to the"), those that print it in the terminal
 * ("show me", "cat"), and those after it ("page"), which name no place themselves.
 */
const OPEN =
  /^(?:please )?(?:open|go back to|get back to|back to|return to|get to|go to|goto|go back|go|visit|take me back to|take me back|take me to|bring me back to|bring me back|bring me to|navigate to|load|launch|jump to|cd)\s+(.+)$/;
const SHOW = /^(?:please )?(?:show me|show|view|see|cat|print|read|list|where is|where s|wheres|where are|find)\s+(.+)$/;
const THE = /^(?:the|your)\s+(.+)$/;
const PAGE = /^(.+?)\s+(?:page|project|case study|site|website|profile|please|here|in here|in the terminal|in this window|for me)$/;
/** A request before those words ("how do i", "can you"), which leaves the line a request to go or to see. */
const REQUEST =
  /^(?:how (?:do|can|would) i|can i|could i|may i|(?:can|could|would|will) (?:you|u)|i want to|i d like to|i would like to|let me|i need to)\s+(.+)$/;

/**
 * Where a whole line names a page here or one of the site's links: by name, with a slip forgiven as answers are. A
 * page that prints (the work and the CV, every project) prints in the terminal, unless the line opens it.
 */
function place(line: string, asked: boolean): AskResult | null {
  const request = REQUEST.exec(line)?.[1];
  const text = request !== undefined && (OPEN.test(request) || SHOW.test(request)) ? request : line;
  const opened = OPEN.exec(text)?.[1];
  const shown = opened === undefined ? SHOW.exec(text)?.[1] : undefined;
  const from = opened ?? shown ?? text;
  const verb = from !== text;
  // A question names a place only after words that go or show: "where is the work?", never "trainline?".
  if (asked && !verb) return null;
  const variants: [string, boolean][] = [[text, false]];
  if (verb) variants.push([from, true]);
  const named = THE.exec(from)?.[1] ?? from;
  const bare = verb && !named.includes(" ") ? (meant(named) ?? named) : named;
  if (bare !== from) variants.push([bare, verb]);
  const core = PAGE.exec(bare)?.[1];
  if (core) variants.push([core, verb]);
  // "go to the cv" is the cv, as "cv" is: opened, it goes to its page; shown, it prints here.
  for (const [v] of variants.slice(1)) {
    for (const [command, re] of COMMANDS) if (command === "home" && re.test(v)) return { kind: "command", command };
    for (const [href, label, re] of PRINTS)
      if (re.test(v)) return opened !== undefined ? { kind: "command", command: href === "/cv/" ? "cv" : "work" } : { kind: "show", href, label };
    // Shown, the portfolio is the work, as "show me the portfolio" is; alone, "portfolio" asks about this site.
    if (shown !== undefined && !v.includes(" "))
      for (const [href, label, re] of PRINTS) if (re.test(`show ${v}`)) return { kind: "show", href, label };
  }
  const names = (p: (typeof PLACES)[number], verb: boolean) => (verb ? [...p.names, ...(p.opened ?? [])] : p.names);
  const found = (match: (v: string, name: string) => boolean): AskResult | null => {
    for (const [v, verb] of variants) {
      const hit = PLACES.find((p) => names(p, verb).some((n) => match(v, n)));
      if (!hit) continue;
      if (hit.prints && opened === undefined) return { kind: "show", href: hit.href, label: hit.label };
      return { kind: "go", href: hit.href, label: hit.label, external: hit.external === true };
    }
    return null;
  };
  // A name typed with a space it doesn't have, or without one it has ("metal tech" is Metaltech): a long name only,
  // so short words can't run together into one.
  const joined = (s: string) => s.replace(/ /g, "");
  return (
    found((v, n) => v === n) ??
    found((v, n) => {
      const a = v.split(" ");
      const b = n.split(" ");
      return a.length === b.length && b.every((w, i) => same(a[i], w));
    }) ??
    found((v, n) => joined(v).length >= 6 && joined(v) === joined(n))
  );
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

/**
 * The one-word commands and pages a word typed with a slip means ("claer" is clear, "porjects" projects): five
 * letters or more, as same() forgives, and never a word an answer knows ("contract" asks about contract work).
 */
const MEANT = ["clear", "reset", "commands", "homepage", "contact", "message", "projects", "resume", "about", "portfolio"];
const KNOWN = new Set(PHRASES.flatMap(([, phrases]) => phrases.flat()));
const meant = (word: string) => (KNOWN.has(word) || MEANT.includes(word) ? undefined : MEANT.find((w) => same(word, w)));

/** A file's name reads as its name: "cat about.txt" is "cat about". Not a framework's: Next.js stays Next.js. */
const FILE = /\.(?:txt|md|markdown|pdf|docx?|rtf|log)\b/gi;

/**
 * What a line typed at the hero's prompt asks for: a command, a page or link to open, a written answer, or nothing
 * it can answer (with the topics it can). A line that is only a place's name opens it, unless it ends in "?": then
 * it's a question. A phrase scores its length in words, so "ai pipeline" outweighs "ai"; the highest score wins,
 * and on a tie the entry listed first.
 */
export function ask(line: string): AskResult {
  const text = normalise(line.slice(0, 500).replace(FILE, ""));
  // The owner: "?" opens the questions for a message straight away (the status line says so); help is "help".
  if (line.trim() === "?") return { kind: "command", command: "contact" };
  for (const [command, re] of COMMANDS) if (re.test(text)) return { kind: "command", command };
  for (const [href, label, re] of PRINTS) if (re.test(text)) return { kind: "show", href, label };
  const slip = text.includes(" ") ? undefined : meant(text);
  if (slip) return ask(slip);
  // "contact" anywhere is a message, before the typo-tolerant answers can read it as "contract".
  if (/^message\b|\b(send (me |you |tasos )?a (request|message)|get in touch|contact|(message|(e ?)?mail|write to|talk to|reach) (you|me|tasos)|reach out)\b/.test(text))
    return { kind: "command", command: "contact" };
  // A line in another script, Greek's hello: normalise() keeps only a-z and digits, so it's read as typed.
  const typed = line.slice(0, 500).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const script = knowledge.find((e) => e.typed?.test(typed));
  if (script) return { kind: "answer", entry: script };
  if (!text) return { kind: "none", topics: TOPICS };
  // Praise or a complaint, then a question: the question is answered ("this site is gorgeous, are you available?").
  const then = VERDICT.exec(text)?.[1];
  if (then) return ask(line.trim().endsWith("?") ? `${then}?` : then);
  const there = place(text, line.trim().endsWith("?"));
  if (there) return there;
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
