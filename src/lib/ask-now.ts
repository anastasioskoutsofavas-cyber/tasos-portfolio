import type { Entry, Topic } from "@/content/knowledge";
import { PLACES } from "@/content/places";

/*
 * What the terminal can tell from a line before its written answers have loaded (src/lib/ask.ts): a command, a page
 * or a link out, the message line. The steps that need no written answer are here, in the order ask() takes them, so
 * the two never disagree; the terminal answers these at once, and a link out opens while the key press still counts.
 */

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
  ["clear", /^(clear|clean|cls|reset)$/],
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
export function distance(a: string, b: string): number {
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

/** Two words are one word: exactly, or as a plural, from three letters ("logos" is "logo"; "ais" isn't "ai"). */
export function alike(word: string, term: string): boolean {
  return word === term || (term.length >= 3 && word === `${term}s`) || (word.length >= 3 && term === `${word}s`);
}

/**
 * A word typed with a slip for another: one slip from five letters, two from eight. A slip never changes the first
 * letter: typos rarely do, and other words often differ only there ("looking" is not "booking"). Whether a word an
 * answer knows is ever a slip is ask()'s to judge: it never is.
 */
export function slipped(word: string, term: string): boolean {
  if (term.length < 5 || word.length < 4 || word[0] !== term[0]) return false;
  return distance(word, term) <= (term.length >= 8 ? 2 : 1);
}

/**
 * The one-word commands and pages a word typed with a slip means ("claer" is clear, "porjects" projects): five
 * letters or more, as slipped() forgives, and never a word an answer knows ("contract" asks about contract work).
 */
export const MEANT = ["clear", "reset", "commands", "homepage", "contact", "message", "projects", "resume", "about", "portfolio"];

/** A file's name reads as its name: "cat about.txt" is "cat about". Not a framework's: Next.js stays Next.js. */
export const FILE = /\.(?:txt|md|markdown|pdf|docx?|rtf|log)\b/gi;

/**
 * "contact" anywhere is a message, before the typo-tolerant answers can read it as "contract"; so is a line that asks
 * how to reach him ("talk to him", "get hold of him"), as one asking how to reach you is.
 */
const CONTACT =
  /^message\b|\b(send (me |you |tasos |him )?a (request|message|msg|note)|(pass|leave|drop|give) (you |tasos |him )?a (note|message|msg|line)|a (note|message|msg) (to|for) (you|tasos|him)|get in touch|get hold of (you|him|tasos)|contact|(message|msg|dm|(e ?)?mail|write to|talk to|reach) (you|me|tasos|him)|reach out)\b/;

/** Praise of the site or the work as a line opens, and a complaint about it: the compliment and missed answers. */
const GOOD = "(?:beautiful|beatiful|gorgeous|amazing|great|awesome|cool|stunning|nice|lovely|incredible|fantastic|brilliant|clean|slick|sick|fire|dope|impressive|neat)";
const BAD = "(?:bad|terrible|awful|ugly|rubbish|trash|garbage|shit|crap|boring|lame)";
const THING = "(?:site|website|portfolio|terminal|page|design|work)";
export const PRAISED = String.raw`(?:wow |omg |oh )?(?:(?:this|your|ur|the) ${THING}(?: is| looks)(?: so| really| very| super| absolutely| truly)? ${GOOD}|(?:very |really |super |so )?${GOOD} ${THING})`;
export const FAULTED = String.raw`(?:(?:this|your|ur|the) (?:site|website|portfolio|terminal|page|design)(?: (?:is|looks)(?: so| really| very| super| absolutely)? ${BAD}| sucks)|${BAD} (?:site|website|portfolio|design))`;
/** The words a question or a request opens with, after praise or a greeting. */
const ASKING = "(?:are|is|am|do|does|did|can|could|would|will|should|may|how|what|whats|why|where|when|who|which|have|has|show|tell|give|send|open|print)";
/** Praise or a complaint, then a question or a request: ask() answers what follows, as if it were asked alone. */
export const VERDICT = new RegExp(String.raw`^(?:${PRAISED}|${FAULTED}) (?:(?:but|and|so|btw|by the way) )?(${ASKING} .+)$`);
/**
 * A greeting, then a question or a request ("good afternoon, would it be possible to see the CV?", "hi, recruiting
 * for a fintech"): ask() answers what follows. A greeting alone, or with a name, is still the hello.
 */
const GREETED = new RegExp(
  String.raw`^(?:hi|hello|hey|heya|hiya|howdy|yo|greetings|good (?:morning|afternoon|evening|day)|morning|afternoon|evening|dear (?:tasos|sir|madam|all|team))(?: (?:there|tasos|mate|all|team|again|friend|everyone|folks|sir))?(?: (?:quick question|a quick question|one question|question))? ((?:${ASKING}|i|im|i m|we|we re|my|our|just|recruiting|looking|wondering|any|please|pls|got|need) .+)$`,
);

/**
 * How a stage judges what the written answers would: whether two words are one, the command a word typed with a slip
 * meant, a line in another script (one with letters outside a-z), and a line with no words. The first stage can't
 * tell where the answers' own words decide, and leaves those lines to them.
 */
export type Stage = {
  same(word: string, term: string): boolean;
  meant(word: string): string | undefined;
  typed(line: string): AskResult | undefined;
  /** A line normalise() leaves empty: nothing typed, or no letter it keeps (a line in another script). */
  empty(line: string): AskResult;
};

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
function place(line: string, asked: boolean, stage: Stage): AskResult | null {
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
  const bare = verb && !named.includes(" ") ? (stage.meant(named) ?? named) : named;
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
      return a.length === b.length && b.every((w, i) => stage.same(a[i], w));
    }) ??
    found((v, n) => joined(v).length >= 6 && joined(v) === joined(n))
  );
}

/**
 * The steps that need no written answer, in ask()'s order: a result; a line to ask again (the command a slip meant,
 * the question after praise); or null, for the written answers to judge.
 */
export function early(line: string, text: string, stage: Stage): AskResult | string | null {
  // The owner: "?" opens the questions for a message straight away (the status line says so); help is "help".
  if (line.trim() === "?") return { kind: "command", command: "contact" };
  for (const [command, re] of COMMANDS) if (re.test(text)) return { kind: "command", command };
  for (const [href, label, re] of PRINTS) if (re.test(text)) return { kind: "show", href, label };
  const slip = text.includes(" ") ? undefined : stage.meant(text);
  if (slip) return slip;
  if (CONTACT.test(text)) return { kind: "command", command: "contact" };
  const script = stage.typed(line);
  if (script) return script;
  if (!text) return stage.empty(line);
  // Praise, a complaint or a greeting, then a question: the question is answered ("this site is gorgeous, are you
  // available?", "hi, is he free in March?").
  const then = (VERDICT.exec(text) ?? GREETED.exec(text))?.[1];
  if (then) return line.trim().endsWith("?") ? `${then}?` : then;
  return place(text, line.trim().endsWith("?"), stage);
}

/** The line as the steps read it: its first 500 characters, a file's name as its name, then normalise(). */
export const textOf = (line: string) => normalise(line.slice(0, 500).replace(FILE, ""));

const LATER = Symbol("for the written answers");
function later(): never {
  throw LATER;
}

/** The first stage: where the answers' own words would decide, it leaves the line to them. */
const NOW: Stage = {
  same: (word, term) => alike(word, term) || (slipped(word, term) ? later() : false),
  meant: (word) => (MEANT.includes(word) || !MEANT.some((w) => alike(word, w) || slipped(word, w)) ? undefined : later()),
  // Lines in another script are the written answers' (Greek's hello); a line in a-z and digits never is.
  typed: (line) => (/[^\x00-\x7f]/.test(line) ? later() : undefined),
  empty: later,
};

/** What a line asks for, where the page alone can tell; undefined where only the written answers can. */
export function askNow(line: string): AskResult | undefined {
  try {
    const r = early(line, textOf(line), NOW);
    return typeof r === "string" ? askNow(r) : (r ?? undefined);
  } catch (e) {
    if (e === LATER) return undefined;
    throw e;
  }
}
