import { knowledge, TOPICS, type Entry } from "@/content/knowledge";
import { PLACES, WORK } from "@/content/places";
import { REAL_WORDS } from "@/content/real-words";
import { alike, distance, early, MEANT, normalise, slipped, textOf, type AskResult, type Stage } from "@/lib/ask-now";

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
 * Common words of the languages visitors write in, read as their English words, so a short question in French,
 * Spanish, Portuguese, Italian, German, Dutch, Polish or Greek in Latin letters can still find its answer ("Tasos
 * est-il disponible ?" is "tasos is il available"). Only words no English sentence uses.
 */
const OTHER: Record<string, string> = {
  bonjour: "hello", bonsoir: "hello", salut: "hello", hola: "hello", buenas: "hello", ola: "hello", ciao: "hello", hallo: "hello", hoi: "hello", czesc: "hello", geia: "hello", yassou: "hello", yasou: "hello",
  merci: "thanks", gracias: "thanks", obrigado: "thanks", obrigada: "thanks", grazie: "thanks", danke: "thanks", bedankt: "thanks", dziekuje: "thanks", efharisto: "thanks", efxaristo: "thanks", eyxaristo: "thanks",
  qui: "who", quien: "who", quem: "who", chi: "who", wer: "who", kto: "who", poios: "who",
  quoi: "what", que: "what", cosa: "what", ti: "what",
  combien: "how much", cuanto: "how much", cuanta: "how much", quanto: "how much", quanta: "how much", wieviel: "how much", ile: "how much", poso: "how much",
  disponible: "available", disponibles: "available", disponivel: "available", disponibile: "available", verfugbar: "available", beschikbaar: "available", dostepny: "available", diathesimos: "available",
  travail: "work", trabajo: "work", trabalho: "work", lavoro: "work", arbeit: "work", werk: "work", praca: "work", douleia: "work",
  projets: "projects", projet: "project", proyectos: "projects", proyecto: "project", projetos: "projects", projeto: "project", progetti: "projects", progetto: "project", projekte: "projects", projekt: "project", projecten: "projects",
  prix: "price", precio: "price", preco: "price", prezzo: "price", preis: "price", prijs: "price", cena: "price",
  tarif: "rate", tarifs: "rates", tarifa: "rate", tarifas: "rates", tariffa: "rate",
  salaire: "salary", salario: "salary", stipendio: "salary", gehalt: "salary", salaris: "salary", pensja: "salary",
  vous: "you", usted: "you", voce: "you", vc: "you", eres: "are you", sei: "are you", bist: "are you", eisai: "are you",
  est: "is", ist: "is", einai: "is", es: "is", e: "is", c: "it",
  che: "what", questo: "this", questa: "this", sito: "site", sitio: "site", usa: "uses",
  // Greek's and Portuguese's "the" before a name ("poios einai o tasos"), read as nothing.
  o: "",
  une: "an", una: "an", uma: "an", eine: "an", ein: "an",
  ia: "ai", ki: "ai",
};
/** Words of other languages that are no English word, the ones read as English above among them. */
const OTHERWORDS = new Set([
  ...Object.keys(OTHER),
  "le", "la", "les", "des", "du", "au", "aux", "avec", "pour", "sont", "il", "elle", "nous", "tu", "ce", "cette", "c", "qu", "j", "l", "d", "n", "pas", "mais", "ou", "oui", "non",
  "el", "los", "las", "por", "para", "con", "como", "pero", "muy", "es", "su", "sus", "tiene", "puede", "hace", "trabaja",
  "os", "um", "da", "na", "nao", "sim", "tem", "pode", "faz", "trabalha", "voces",
  "di", "lo", "gli", "sono", "non", "anche", "lavora", "fa", "per", "il", "un",
  "der", "die", "das", "und", "nicht", "ich", "mit", "fur", "auch", "sie", "du", "ja", "nein", "kann", "arbeitet", "gerade",
  "het", "een", "ik", "jij", "je", "niet", "ook", "werkt",
  "jest", "czy", "nie", "tak", "jak", "pan", "pracuje",
  "kai", "tou", "sto", "apo", "pou", "mou", "sou", "ton", "tin", "kaneis", "kanei", "doulevei", "douleveis", "ego", "esy", "nai", "oxi",
]);
/** Greek's letters: Tasos reads Greek, so a line in Greek the answers can't read goes to him as it is. */
const GREEK = /[\u0370-\u03ff\u1f00-\u1fff]/;
/** Letters of the other scripts: Cyrillic, Hebrew, Arabic, Japanese, Chinese, Korean. */
const ELSEWISE = /[\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;
const SCRIPT = new RegExp(`${GREEK.source}|${ELSEWISE.source}`);
/** A line in another language: in another script, or two of its words in another language and a third of them. */
function foreign(line: string, text: string): boolean {
  if (SCRIPT.test(line)) return true;
  const words = text.split(" ");
  const other = words.filter((w) => OTHERWORDS.has(w)).length;
  return other >= 2 && other * 3 >= words.length;
}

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
const read = (text: string, other = false) =>
  PERSON.reduce(
    (line, [re, to]) => line.replace(re, to),
    normalise(text)
      .split(" ")
      .flatMap((w) => (SLANG[w] ?? (other ? OTHER[w] : undefined) ?? w).split(" "))
      .filter(Boolean)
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
  about: [] as string[],
}))
  .filter((p) => !p.names.some((n) => ANSWERED.has(n)))
  // The site's own pages that print, named in a question, print as a project does ("is the word ascii skill free?").
  .concat(
    PLACES.filter((p) => p.prints && !p.href.startsWith("/work/")).map(({ href, label, names, about = [] }) => ({ href, label, names, about })),
  )
  .map((p) => ({
    ...p,
    names: p.names.map((n) => n.split(" ")).filter((n) => n.some((w) => !EVERYDAY.has(w))),
    about: p.about.map((a) => read(a)),
  }));

/** Whether the words hold the phrase exactly, in order. */
const exactly = (words: string[], phrase: string[]) =>
  words.some((_, i) => i + phrase.length <= words.length && phrase.every((p, k) => words[i + k] === p));

/** Each answer's phrases, read once. */
const PHRASES: [Entry, string[][]][] = knowledge.map((e) => [e, e.match.map((m) => read(m))]);
/** Each answer's intents (Entry.intents), read once: the answers with intents or a form as typed. */
const INTENTS: [Entry, string[][]][] = knowledge
  .filter((e) => e.intents || e.said)
  .map((e) => [e, (e.intents ?? []).map((m) => read(m))]);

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

/** Every word the answers' phrases and intents hold. */
export const KNOWN: ReadonlySet<string> = new Set([...PHRASES, ...INTENTS].flatMap(([, phrases]) => phrases.flat()));
/** Words spelled right that a slip would read as another (src/content/real-words.ts). */
const REAL = new Set(REAL_WORDS);

/**
 * Two words are the same word: alike (exactly, or a plural), or one typed with a slip for the other (src/lib/ask-now.ts).
 * A word typed as written is meant, never a slip for another: one an answer knows ("claude" is not "clause",
 * "passport" not "password"), or one spelled right ("spring" is not "spying", "contrast" not "contract"), unless it is
 * the word with an ending ("closed" is "close").
 */
const same = (word: string, term: string) =>
  alike(word, term) ||
  (!KNOWN.has(word) && (!REAL.has(word) || word.startsWith(term)) && slipped(word, term) && distance(word, term) <= near(word));

/**
 * How far a word typed with a slip is from the nearest word it could be a slip for: it reads as that word, or as any
 * as near, never as one farther ("contarct" is "contract", or "contact", never "contrast", two slips away).
 */
const NEAR = new Map<string, number>();
function near(word: string): number {
  let d = NEAR.get(word);
  if (d === undefined) {
    d = Math.min(...SLIP_TERMS.filter((t) => slipped(word, t)).map((t) => distance(word, t)));
    NEAR.set(word, d);
  }
  return d;
}

/**
 * Every word a typed word can be read as a slip for: the phrases' words, the places' names and the one-word commands.
 * The list of words spelled right is made from these.
 */
export const SLIP_TERMS: readonly string[] = [
  ...new Set([
    ...[...PHRASES, ...INTENTS].flatMap(([, phrases]) => phrases.flat()),
    ...PLACES.flatMap((p) => [...p.names, ...(p.opened ?? []), ...(p.about ?? [])]).flatMap((n) => n.split(" ")),
    ...MEANT,
  ]),
];

/** The command a word typed with a slip means, unless an answer knows the word ("contract" asks about contract work). */
const meant = (word: string) => (KNOWN.has(word) || MEANT.includes(word) ? undefined : MEANT.find((w) => same(word, w)));

/** Each answer's phrases by the answer, for asked() to break a tie. */
const PHRASES_OF = new Map(PHRASES);

/**
 * What a line asks, whatever it's about: the answer whose intents cover most of its words, its form as typed
 * (Entry.said) one more; on a tie the one its phrases cover more, then the one listed first.
 */
function asked(line: string, words: string[]): Entry | null {
  let best: Entry | null = null;
  let top = 0;
  let more = 0;
  for (const [entry, intents] of INTENTS) {
    const score = cover(words, intents) + (entry.said?.test(line) ? 1 : 0);
    if (!score) continue;
    const matched = cover(words, PHRASES_OF.get(entry) ?? []);
    if (score > top || (score === top && matched > more)) [best, top, more] = [entry, score, matched];
  }
  return best;
}

/** The words for a message, read as one when typed with a slip ("contcat", "mesage"). */
const SENDING = ["contact", "message"];
/**
 * A word typed with a slip for one of them and for no other word an answer knows, same() reading a slip only as the
 * words it's nearest: "contcat" is contact, but "contarct" is as near "contract", and "messages" is no slip at all.
 */
const sending = (word: string) =>
  SENDING.some((s) => !alike(word, s) && same(word, s)) && ![...KNOWN].some((k) => !SENDING.includes(k) && same(word, k));

/**
 * Topics no written answer covers, though their words would find one ("design system governance" is not the design
 * systems answer): the question gets no answer, so it can go to Tasos.
 */
const UNWRITTEN: string[][] = [
  "who decides", "decides what goes", "versioning", "semver", "changelog", "version and release", "styles to variables",
  "learn to code", "learned to code", "learn coding", "self taught", "time saved", "save the team", "time did",
  "openai", "open ai", "gpt", "touch screen", "touch screens", "touchscreen", "touch devices", "slot based",
].map((p) => read(p));

/** A line that asks something: a question word or a verb first. */
const ASKS = /^(?:how|what|whats|why|who|where|when|which|is|are|can|could|do|does|did|will|would|should|tell|explain|give|recommend|name|write)\b/;
/** A line that follows on from another: about whatever came before, not about the world. */
const FOLLOWS = /^(?:what|how) about\b/;
/** The words that make a question about Tasos, his work or this site, as read() writes them. */
const HIS = new Set([
  "you", "your", "yours", "yourself", "tasos", "anastasios", "koutsofavas", "site", "website", "websites", "portfolio",
  "page", "pages", "terminal", "window", "work", "job", "jobs", "role", "roles", "hire", "hiring", "cv", "resume",
  "design", "designs", "designer", "code", "coding", "developer", "project", "projects", "skills", "team", "company",
  "client", "clients", "this", "here", "we", "us", "our",
]);

const answerOf = (id: string) => {
  const e = knowledge.find((k) => k.id === id);
  if (!e) throw new Error(`no written answer ${id}`);
  return e;
};
/** The answers the steps above give by name: a line in another language, and a question about the world. */
const ELSEWHERE = answerOf("other-language");
const OFF_TOPIC = answerOf("off-topic");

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
  // Nothing normalise() keeps: a line in Greek can go to Tasos as it is, one in another script is told what he reads.
  empty: (line) => (ELSEWISE.test(line) && !GREEK.test(line) ? { kind: "answer", entry: ELSEWHERE } : { kind: "none", topics: TOPICS }),
};

/**
 * What a line typed at the hero's prompt asks for: a command, a page or link to open, a written answer, or nothing
 * it can answer (with the topics it can). A line that is only a place's name opens it, unless it ends in "?": then
 * it's a question. What a question asks (an answer's intents: pay, a contract's terms) outranks what it's about; then
 * a phrase scores its length in words, so "ai pipeline" outweighs "ai"; the highest score wins, and on a tie the
 * entry listed first. A line in another language that little of can be read says so.
 */
export function ask(line: string): AskResult {
  const text = textOf(line);
  const first = early(line, text, FULL);
  if (typeof first === "string") return ask(first);
  if (first) return first;
  // A reply ("busy", "pretty good, thanks") is the whole line or nothing (src/content/knowledge.ts).
  const reply = knowledge.find((e) => e.line?.test(text));
  if (reply) return { kind: "answer", entry: reply };
  const other = foreign(line, text);
  const words = read(text, other);
  // What is asked outranks what it's about.
  const intent = asked(line, words);
  if (intent) return { kind: "answer", entry: intent };
  // A word for a message typed with a slip ("contcat info"): the questions for a message.
  if (words.some(sending)) return { kind: "command", command: "contact" };
  // A topic no written answer covers, though an answer's words are in it: no answer, so the question can go to Tasos.
  if (UNWRITTEN.some((p) => exactly(words, p))) return { kind: "none", topics: TOPICS };
  let best: Entry | null = null;
  let top = 0;
  for (const [entry, phrases] of PHRASES) {
    const score = cover(words, phrases);
    if (score > top) [best, top] = [entry, score];
  }
  // In another language, an answer one word found may not be what was asked: the answer that says it reads English,
  // or, in Greek, none, so the question can go to Tasos as it is.
  if (other && top < 2) return GREEK.test(line) ? { kind: "none", topics: TOPICS } : { kind: "answer", entry: ELSEWHERE };
  // A project the question names outweighs as many words of an answer; on a tie the answer wins ("trainline?").
  let project: (typeof PROJECTS)[number] | null = null;
  for (const p of PROJECTS) {
    const named = Math.max(0, ...p.names.filter((n) => exactly(words, n)).map((n) => n.length));
    const score = named && named + cover(words, p.about);
    if (score > top) [project, top] = [p, score];
  }
  if (project) return { kind: "show", href: project.href, label: project.label };
  if (best) return { kind: "answer", entry: best };
  // No phrase scored, but the line still fits an answer: "did you work at google?" is about the roles.
  const otherwise = knowledge.find((e) => e.otherwise?.test(words.join(" ")));
  if (otherwise) return { kind: "answer", entry: otherwise };
  // No written answer, but a word for a message (a typo aside, as in "can i sedn you a message?"): the questions.
  if (/\b(message|msg|contact|(e ?)?mail|in touch)\b/.test(text)) return { kind: "command", command: "contact" };
  // A question about the world, nothing in it about Tasos, his work or this site ("why is the sky blue?"). Not one
  // that follows on ("what about zorblax then?") or is a name and little else ("what is zorblax?"): that may be a tool
  // he'd answer about, so it can go to him.
  if (ASKS.test(text) && !FOLLOWS.test(text) && words.length >= 4 && !words.some((w) => HIS.has(w)))
    return { kind: "answer", entry: OFF_TOPIC };
  return { kind: "none", topics: TOPICS };
}
