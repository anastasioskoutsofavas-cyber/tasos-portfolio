import { knowledge, TIMELINE, TOPICS, type Entry } from "@/content/knowledge";
import { ASKED_PAGES, PLACES, WORK } from "@/content/places";
import { REAL_WORDS } from "@/content/real-words";
import { alike, CONTACT, distance, early, MEANT, normalise, slipped, textOf, type AskResult, type Stage } from "@/lib/ask-now";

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
  fav: "favourite",
  // Short words typed with a slip, too short for slipped() to forgive: "teh cv", "hw big", "drak mode", "does it wrok".
  teh: "the",
  hw: "how",
  drak: "dark",
  wrok: "work",
  tpye: "type",
  // A greeting stretched out: "hiii", "heyyy", "hellooo".
  hii: "hi", hiii: "hi", hiiii: "hi", heyy: "hey", heyyy: "hey", heyyyy: "hey", helloo: "hello", hellooo: "hello", helloooo: "hello",
  // Words spelled as other languages spell them, and abbreviations: "my foto", "a DS from scratch".
  foto: "photo",
  fotos: "photos",
  ds: "design system",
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
  // Italian's and Portuguese's "e" is "and" as often as "is" ("e con builder.ai quanto è durato?"): read as neither.
  est: "is", ist: "is", einai: "is", es: "is", c: "it",
  che: "what", questo: "this", questa: "this", sito: "site", sitio: "site", usa: "uses",
  // Greek's and Portuguese's "the" before a name ("poios einai o tasos"), read as nothing.
  o: "",
  une: "an", una: "an", uma: "an", eine: "an", ein: "an",
  ia: "ai", ki: "ai",
  // What he was paid or earned ("¿cuánto le pagaban en zebra?"): the rates answer's word.
  pagaban: "paid", pagaba: "paid", pagado: "paid", pagavano: "paid", pagava: "paid", pagato: "paid", pagaram: "paid", pagavam: "paid",
  // Praise: "che bello questo sito" is "what beautiful this site".
  bello: "beautiful", bella: "beautiful", bellissimo: "beautiful", bellissima: "beautiful", bonito: "beautiful", bonita: "beautiful",
  lindo: "beautiful", linda: "beautiful", hermoso: "beautiful", hermosa: "beautiful", mooi: "beautiful", schoen: "beautiful",
  schone: "beautiful", piekny: "beautiful", piekna: "beautiful", magnifique: "beautiful", superbe: "beautiful",
  ganaba: "paid", ganhava: "paid", guadagnava: "paid", guadagna: "paid", betaald: "paid", bezahlt: "paid", verdiende: "paid", sueldo: "salary",
  // What a thing costs, the experience asked about, and starting: the rates', the skills' and the start's words.
  cuesta: "costs", cuestan: "cost", coute: "costs", coutent: "cost", kostet: "costs", kosten: "cost", costa: "costs", costano: "cost",
  custa: "costs", custam: "cost", kost: "costs", kostar: "costs", kosztuje: "costs", koszt: "cost",
  experiencia: "experience", esperienza: "experience", erfahrung: "experience", ervaring: "experience", doswiadczenie: "experience", erfarenhet: "experience",
  empezar: "start", comenzar: "start", comecar: "start", iniziare: "start", cominciare: "start", commencer: "start", anfangen: "start", beginnen: "start", zaczac: "start",
};
/** Words of other languages that are no English word, the ones read as English above among them. */
const OTHERWORDS = new Set([
  ...Object.keys(OTHER),
  "le", "la", "les", "des", "du", "au", "aux", "avec", "pour", "sont", "il", "elle", "nous", "tu", "ce", "cette", "c", "qu", "j", "l", "d", "n", "pas", "mais", "ou", "oui", "non",
  "el", "los", "las", "por", "para", "con", "como", "pero", "muy", "es", "su", "sus", "tiene", "puede", "hace", "trabaja",
  "os", "um", "da", "na", "nao", "sim", "tem", "pode", "faz", "trabalha", "voces",
  "di", "lo", "gli", "sono", "non", "anche", "lavora", "fa", "per", "il", "un",
  "der", "die", "das", "und", "nicht", "ich", "mit", "fur", "auch", "sie", "du", "ja", "nein", "kann", "arbeitet", "gerade",
  "het", "een", "ik", "jij", "je", "niet", "ook", "werkt", "hij", "wij", "zij", "hebben", "heeft", "met", "nodig", "ervaring", "en", "van", "voor", "zijn", "wat", "hoe", "waar", "kunnen", "mijn", "onze", "ons", "graag", "factuur", "betalingen",
  "jest", "czy", "nie", "tak", "jak", "pan", "pracuje",
  "kai", "tou", "sto", "apo", "pou", "mou", "sou", "ton", "tin", "kaneis", "kanei", "doulevei", "douleveis", "ego", "esy", "nai", "oxi",
  "h", "oi", "apanthseis", "apantiseis", "apanthsh", "grammenes", "grammena", "prin", "mporei", "mporeis", "thelo",
  "e", "je", "de", "serait", "partant", "refonte", "avance", "recrute", "recrutons", "cherche", "cherchons",
  "donde", "en", "descargo", "descargar", "cuando", "puedo", "quiero", "ele", "ela", "se", "contrato", "antes", "prazo",
  "alguma", "algum", "multa", "toparia", "trabalhar", "numa", "num", "siti", "fisso", "verrebbe", "durato", "durata",
  "hangi", "sirketlerde", "sirket", "calisti", "calisiyor", "merhaba", "uzaktan", "mu", "mi", "tesekkurler", "nerede", "nasil", "ne", "kim", "var",
  // Each language's commonest words, none of them an English word, an abbreviation or a word typed in English here
  // ("sans", "todo", "uber", "tag", "jest" and "dir" are, so they aren't among them).
  "avez", "aussi", "autre", "autres", "bien", "cela", "celle", "celui", "ces", "chez", "dans", "depuis", "donc", "elles", "entre", "etes", "etre",
  "faire", "fait", "faut", "ici", "ils", "jai", "leur", "leurs", "lui", "moi", "notre", "peut", "peux", "pourquoi", "quand", "quel", "quelle",
  "quelles", "quels", "ses", "sera", "seulement", "sommes", "sous", "suis", "sur", "tes", "toi", "tous", "toute", "tres", "trop", "vos", "votre",
  "voulez", "voudrais", "travaillez", "travaille", "avoir", "cest", "quest", "quelque", "estce", "entreprise",
  "aqui", "alguna", "alguno", "ahora", "cual", "cuales", "desde", "ella", "ellos", "entonces", "esta", "estas", "este", "esto", "estoy", "hacer",
  "haces", "mas", "mucho", "mucha", "nosotros", "nuestra", "nuestro", "nuestros", "otra", "otro", "poco", "porque", "puedes", "sobre", "somos",
  "tambien", "tengo", "tienes", "todos", "ustedes", "y", "buenos", "dias", "tardes", "trabajas", "trabajado", "empresa", "podria", "podrias",
  "isso", "isto", "esse", "essa", "temos", "tenho", "pelo", "pela", "muito", "muita", "onde", "qual", "quais", "seu", "sua", "seus", "suas", "meu",
  "minha", "nosso", "nossa", "eles", "elas", "estou", "estamos", "sou", "foi", "ser", "ter", "fazer", "tambem", "boa", "bom", "trabalhou",
  "della", "delle", "dello", "degli", "dei", "loro", "mio", "molto", "nel", "nella", "noi", "perche", "piu", "puoi", "puo", "quale", "quali", "suo",
  "tuo", "tua", "vorrei", "buongiorno", "lavori", "lavorato", "hai", "abbiamo", "siete", "fatto", "azienda",
  "aber", "auf", "aus", "bei", "bitte", "dass", "dein", "deine", "deinen", "deiner", "dem", "dich", "einen", "einem", "euch", "gibt", "haben",
  "hast", "hatte", "ihr", "ihre", "ihnen", "kannst", "konnen", "mein", "meine", "mich", "mir", "nach", "noch", "oder", "schon", "sehr", "sein",
  "sich", "sind", "uns", "unser", "unsere", "viel", "viele", "von", "vor", "warum", "weil", "wenn", "wie", "wir", "wo", "wurde", "zu", "zum",
  "zur", "guten", "arbeitest", "gearbeitet", "firma",
  "dat", "deze", "dit", "geen", "heb", "hebt", "jouw", "jullie", "kun", "kunt", "maar", "meer", "nog", "nu", "om", "toch", "uw", "veel", "waarom",
  "wanneer", "welke", "wel", "wie", "zal", "ze", "zo", "gewerkt", "bedrijf",
  "albo", "bardzo", "bez", "byc", "dla", "gdzie", "jaka", "jakie", "jaki", "jestem", "jestes", "juz", "kiedy", "ktory", "ktora", "masz", "mnie",
  "moge", "mozesz", "moze", "prosze", "przez", "przy", "sie", "tez", "twoj", "twoje", "dzien", "dzieki", "pracujesz", "pracowales",
  "att", "det", "din", "ditt", "dina", "eller", "ett", "fran", "har", "hej", "hur", "inte", "jag", "mig", "mitt", "nar", "och", "som", "vad", "vill",
  "jobba", "jobbar", "foretag",
  "bir", "bu", "icin", "neden", "yok", "evet", "hayir", "misin", "musun",
  // Words of the work in each language that no English sentence uses: a site, a page, looking for someone, how long.
  "pagina", "paginas", "diseno", "busco", "buscamos", "necesito", "necesitamos", "proyecto", "cuanto", "tiempo",
  "projeto", "precisamos", "preciso", "procuro", "procuramos", "quanto", "tempo",
  "cerco", "cerchiamo", "bisogno", "pagine",
  "suchen", "suche", "brauchen", "dauert", "unterstutzung", "aufbau", "kapazitat", "monate", "grusse", "agentur",
  "zoeken", "nodig", "duurt", "maanden",
  "przeniesienie", "strony", "strona", "stron", "trwa", "szukam", "szukamy", "kogos", "beda", "komponentow", "komponentach", "potrzebuje",
  "potrzebujemy", "zdalnie", "umowa", "stawka", "dzienna",
  "behover", "soker", "manader",
  "sunt", "pentru", "cine", "unde", "cand", "buna", "multumesc", "lucrezi",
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
  return covering(words, phrases).size;
}
/** The places in the words an answer's phrases cover. */
function covering(words: string[], phrases: string[][]): Set<number> {
  const covered = new Set<number>();
  for (const phrase of phrases)
    for (let i = 0; i + phrase.length <= words.length; i++)
      if (phrase.every((p, k) => same(words[i + k], p))) for (let k = 0; k < phrase.length; k++) covered.add(i + k);
  return covered;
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
  opened: [] as string[],
  about: [] as string[],
}))
  .filter((p) => !p.names.some((n) => ANSWERED.has(n)))
  // The site's own pages that print, named in a question, print as a project does ("is the word ascii skill free?").
  .concat(
    PLACES.filter((p) => p.prints && !p.href.startsWith("/work/")).map(({ href, label, names, opened = [], about = [] }) => ({
      href,
      label,
      names,
      opened,
      about,
    })),
  )
  .map((p) => ({
    ...p,
    names: p.names.map((n) => n.split(" ")).filter((n) => n.some((w) => !EVERYDAY.has(w))),
    // A page's name of everyday words names it only with words saying it's this site's: "the design system of this
    // website" is the style guide; "the design system" alone asks about the skill.
    everyday: [...p.names, ...p.opened].map((n) => n.split(" ")).filter((n) => n.every((w) => EVERYDAY.has(w))),
    about: p.about.map((a) => read(a)),
  }));

/**
 * Whether the words name it: a name of one word exactly; a longer one with a word typed with a slip forgiven ("the word
 * acsii skill"), never a word it knows or one spelled right, nor the name's plural ("the skills" isn't "the skill").
 */
const nameIn = (words: string[], name: string[]) => {
  const slip = (w: string, n: string) => w === n || (!KNOWN.has(w) && !REAL.has(w) && slipped(w, n) && distance(w, n) <= near(w));
  if (name.length === 1) return exactly(words, name);
  return words.some((_, i) => i + name.length <= words.length && name.every((n, k) => slip(words[i + k], n)) && name.some((n, k) => words[i + k] === n));
};

/**
 * The work by its names, answered or not, for a question that asks to see one ("trainline case study please", "can I see
 * the design system you did for zebra?"): its case study prints. Never a name of everyday words only.
 */
const SEEN = WORK.map(([key, name, ...also]) => ({
  href: `/work/${key}/`,
  label: name,
  names: [...new Set([name, key, ...also].map(normalise))].map((n) => n.split(" ")).filter((n) => n.some((w) => !EVERYDAY.has(w))),
}));
/**
 * The names a line can give the work and the roles by, which a question that follows on from the last one doesn't
 * give: "you said trainline, what came after?" asks a question of its own.
 */
const NAMED = [
  ...new Set([...WORK.flatMap(([key, name, ...also]) => [name, key, ...also]), ...TIMELINE.flatMap(([, n]) => n)].map(normalise)),
]
  .map((n) => n.split(" "))
  .filter((n) => n.some((w) => !EVERYDAY.has(w)));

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

/** Each page's intents (src/content/places.ts ASKED_PAGES), read once. */
const PAGES = ASKED_PAGES.map((p) => ({ ...p, asks: p.asks.map((a) => read(a)) }));
/**
 * The words that ask to see something: a request ("can I see", "show me"), never a line that says it sees ("I see
 * Zebra on your CV, did you lead the team?"). A line can open with the asking too (OPENS_SEEING): "view the zebra work".
 */
const SEEING = [
  "case study", "case studies", "show me", "screens", "screenshots", "can i see", "could i see", "can we see", "could we see", "let me see",
  "like to see", "want to see", "possible to see", "can i view", "could i view", "can i look at", "let me look at", "have a look at",
  "take a look at",
].map((s) => s.split(" "));
const OPENS_SEEING = ["see", "view", "look at"].map((s) => s.split(" "));

/** Every word the answers' phrases and intents hold, and the pages' intents. */
export const KNOWN: ReadonlySet<string> = new Set(
  [...[...PHRASES, ...INTENTS].map(([, phrases]) => phrases), ...PAGES.map((p) => p.asks), SEEING].flatMap((phrases) => phrases.flat()),
);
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
    ...PAGES.flatMap((p) => p.asks.flat()),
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
 * (Entry.said) one more; on a tie the one its phrases cover more, then the one listed first. A line that points back
 * to the last answer ("that team", "you listed") asks the follow-up's question, unless it names the work or a role, or
 * an answer's phrases cover as much of it: then it asks a question of its own ("the font, which one is it?").
 */
function asked(line: string, words: string[]): { entry: Entry; score: number; intents: string[][] } | null {
  let best: { entry: Entry; score: number; intents: string[][] } | null = null;
  let more = 0;
  for (const [entry, intents] of INTENTS) {
    const score = cover(words, intents) + (entry.said?.test(line) ? 1 : 0);
    if (!score) continue;
    if (entry === FOLLOW_UP && (NAMED.some((n) => exactly(words, n)) || PHRASES.some(([, p]) => cover(words, p) >= score))) continue;
    const matched = cover(words, PHRASES_OF.get(entry) ?? []);
    if (!best || score > best.score || (score === best.score && matched > more)) [best, more] = [{ entry, score, intents }, matched];
  }
  return best;
}

/** The page a line asks for by its intents, as an answer's are counted: "how are your tokens named?" is the style guide. */
function wanted(words: string[]): { page: (typeof PAGES)[number]; score: number } | null {
  let best: { page: (typeof PAGES)[number]; score: number } | null = null;
  for (const page of PAGES) {
    const score = cover(words, page.asks);
    if (score && (!best || score > best.score)) best = { page, score };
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
  // How the work was organised and measured that no answer gives: a team's or a system's size, time a pipeline saves.
  "how many components", "pipeline save", "time does the", "rag", "tokens studio", "style dictionary", "figma file",
  "figma files", "who should own", "should own", "insists", "data safe", "client data", "client code",
  // Advice and choices a visitor would ask him for: what to learn, how to start, what to use.
  "how do i become", "should i learn", "learn figma", "webflow or custom", "or custom code", "mono free", "breaking changes",
  // Advice to a team, and how he works that no answer measures: whether they need a system, how fast, keeping up.
  "even need", "need a design system", "hardest part of running", "running a design system", "how much faster",
  "stay up to date", "keep up with", "keep up to date", "measure adoption", "with founders",
  "c suite", "inside itself", "easter egg", "easter eggs", "how would you lead", "lead a design system team",
  // This site's details no answer holds: its versions, a blog, why it greets you as it does, how the work list moves,
  // the size of its text (one size, as the browser zooms it).
  "next js version", "which version", "what version", "built with tailwind", "made with tailwind", "blog", "how my day",
  "evening for me", "it s evening", "slides over", "slide over", "scrolls over", "text is too small", "zoom in", "zoom out",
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
/** The answers the steps above give by name: a line in another language, a question about the world, a follow-up. */
/** The answers about him in general, and the roles by their names (TIMELINE), each with its written answer. */
const GENERAL = new Set(["about", "roles", "skills", "services", "latest"]);
const ROLES = TIMELINE.filter(([, names]) => names.length).map(([id, names]) => ({ entry: answerOf(id), names: names.map((n) => read(n)) }));

/**
 * The words that point back to the last answer: "that one", "about those", "was that", the second one, saying it again;
 * and in a short line a bare "that", "them" or "the team" too ("how big was the team?"). In a longer line "that" is
 * most often the line's own ("tell me about a project that went wrong").
 */
const BACK =
  /\b(?:(?:that|this|those|these) (?:one|ones|thing|things|project|projects|role|roles|job|jobs|team|company|client|place)|(?:about|of|with|from|on|at|before|after) (?:that|those|them)|(?:did|was|were) (?:that|those)|(?:do|did|done) that|(?:can|could|would) you repeat|repeat please|please repeat|the (?:first|second|third|fourth|last|next|previous|other|1st|2nd|3rd|4th) (?:one|ones|thing|things|project|role|job)|repeat that|say (?:that )?again)\b/;
const BACK_SHORT =
  /\b(?:that|those|them|repeat|the (?:first|second|third|fourth|last|next|previous|other|1st|2nd|3rd|4th)|the (?:team|project|company|client|role|job|outcome|result|results))\b/;
const ELSEWHERE = answerOf("other-language");
const OFF_TOPIC = answerOf("off-topic");
const FOLLOW_UP = answerOf("follow-up");
const FOLLOW_UP_INTENTS = INTENTS.find(([e]) => e === FOLLOW_UP)?.[1] ?? [];

/**
 * A line that opens by pointing back, then asks a question of its own ("another one: do you do Webflow?", "one more
 * thing, are you available in March?"): that question's answer, if it has one other than the follow-up's. Not a line
 * whose pointing back is the question ("cool. how many people were on that team?", "the second one you listed. tell
 * me more").
 */
function ownQuestion(line: string, words: string[], other: boolean): AskResult | null {
  const at = line.search(/[,:;.!?](?=\s*\S)/);
  if (at < 0) return null;
  const opening = read(textOf(line.slice(0, at)), other).length;
  if ([...covering(words, FOLLOW_UP_INTENTS)].some((i) => i >= opening)) return null;
  const rest = ask(line.slice(at + 1));
  return rest.kind === "none" || (rest.kind === "answer" && rest.entry === FOLLOW_UP) ? null : rest;
}

/** The answers that are only pleasantries: a greeting, praise, thanks, a goodbye, a nod or a reply about the day. */
const PLEASANT = new Set(["hello", "hello-greek", "how-are-you", "doing", "day-good", "day-busy", "day-browsing", "day-bad", "nod", "laugh", "welcome", "compliment", "thanks", "bye"]);
const pleasant = (r: AskResult) => r.kind === "answer" && PLEASANT.has(r.entry.id);

/**
 * A line of several sentences, some of them only pleasantries ("Hello Tasos, really nice website!! how did you make
 * the portrait out of words?", "Hi! Greetings from Athens. Can I book a room through the Samothraki site? Thanks"):
 * what the rest asks, as if asked alone, when the answers know it. A question outweighs the courtesies around it.
 */
function beyondPleasantries(line: string): AskResult | null {
  const parts = [...line.slice(0, 500).matchAll(/[^.!?;,:()]+/g)].filter((m) => textOf(m[0]));
  if (parts.length < 2) return null;
  const kinds = parts.map((m) => pleasant(ask(m[0])));
  // Those before it and after it: what's left is always shorter than the line.
  if (!kinds.includes(false) || (kinds[0] === false && kinds.at(-1) === false)) return null;
  const first = parts[kinds.indexOf(false)];
  const last = parts[kinds.lastIndexOf(false)];
  const end = last.index! + last[0].length;
  const asking = line.slice(first.index!, end) + (line[end] === "?" ? "?" : "");
  // Only a question or a request: "ok cool, thank you so much, have a lovely evening" is still thanks.
  if (!asking.endsWith("?") && !ASKS.test(textOf(asking))) return null;
  const rest = ask(asking);
  return rest.kind === "none" || pleasant(rest) ? null : rest;
}

/** The way a question can describe its asker ("explain it like I'm a recruiter, not an engineer"), which isn't asked. */
const FRAMED = /\blike (?:i m|i am|im) (?:a |an )?[a-z0-9]+(?: not (?:a |an )?[a-z]+)?\b/g;

/**
 * Whether an answer's intents found in a line in another language can be trusted: two words or more, or a word read
 * from that language ("pagaban" is "paid"). A word of English in it alone may be a loan word ("equity", "freelance").
 */
/** The English words a line in another language was read as, and didn't type itself ("pagaban" is "paid"). */
function readFrom(text: string): Set<string> {
  const typed = new Set(text.split(" "));
  return new Set(text.split(" ").flatMap((w) => OTHER[w]?.split(" ") ?? []).filter((w) => w && !typed.has(w)));
}

function trusted(text: string, words: string[], found: { score: number; intents: string[][] }): boolean {
  // A long line's few words of an answer may be loan words in it, as below: not what it asks.
  if (words.length >= 8 && found.score * 4 < words.length) return false;
  const translated = readFrom(text);
  // Two words found are enough when one of them was read from the language, or three when none was: two loan words
  // alone ("webflow do next js") ask nothing.
  if (found.score >= 3) return true;
  if (found.score >= 2 && [...covering(words, found.intents)].some((i) => translated.has(words[i]))) return true;
  return found.intents.some((p) => p.some((w) => translated.has(w)) && cover(words, [p]) === p.length);
}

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
  const beyond = beyondPleasantries(line);
  if (beyond) return beyond;
  const other = foreign(line, text);
  const words = read(text.replace(FRAMED, " ").trim(), other);
  // What is asked outranks what it's about: an answer's intents, or a page's, the page on a tie.
  const intent = asked(line, words);
  if (intent?.entry === FOLLOW_UP) {
    const own = ownQuestion(line, words, other);
    if (own) return own;
  }
  const asking = intent?.score ?? 0;
  const page = wanted(words);
  if (page && page.score >= asking && (!other || page.score >= 2)) return { kind: "show", href: page.page.href, label: page.page.label };
  // A question that asks to see a project by name prints its case study, written answer or not ("trainline case study
  // please", "can I see the design system you did for zebra?"), unless more of it asks something else.
  const seeing = Math.max(
    0,
    ...SEEING.filter((s) => exactly(words, s)).map((s) => s.length),
    ...OPENS_SEEING.filter((s) => s.every((w, k) => words[k] === w)).map((s) => s.length),
  );
  const seen = seeing ? SEEN.map((p) => ({ p, n: Math.max(0, ...p.names.filter((n) => exactly(words, n)).map((n) => n.length)) })).find((s) => s.n) : undefined;
  if (seen && seeing + seen.n >= asking) return { kind: "show", href: seen.p.href, label: seen.p.label };
  // A topic no written answer covers, though an answer's words are in it: no answer, so the question can go to Tasos.
  // As much of it as an answer's intents find is that topic, not the answer's ("who should own a design system?").
  const unwritten = Math.max(0, ...UNWRITTEN.filter((p) => exactly(words, p)).map((p) => p.length));
  if (unwritten && unwritten >= asking) return { kind: "none", topics: TOPICS };
  // A long line that asks how to reach him ("...what's the best way to get in touch with Tasos?") wants a message,
  // unless more of it asks something else ("we're hiring for a fintech... how do I reach him?").
  if (CONTACT.test(text) && asking < 2) return { kind: "command", command: "contact" };
  if (intent && (!other || trusted(text, words, intent))) return { kind: "answer", entry: intent.entry };
  // A word for a message typed with a slip ("contcat info"): the questions for a message.
  if (words.some(sending)) return { kind: "command", command: "contact" };
  let best: Entry | null = null;
  let top = 0;
  for (const [entry, phrases] of PHRASES) {
    const score = cover(words, phrases);
    if (score > top) [best, top] = [entry, score];
  }
  // In another language, an answer one word found may not be what was asked: the answer that says it reads English,
  // or, in Greek, none, so the question can go to Tasos as it is.
  // A long line's few words of an answer may be loan words in it ("refonte de design system"): not what it asks.
  // An answer found only by words every language borrows ("React o Astro?", "z Webflow do Next.js?") isn't what's asked:
  // that's in the words around them. It needs a word read from the language ("disponible" is "available").
  const loaned = best !== null && other && ![...covering(words, PHRASES_OF.get(best) ?? [])].some((i) => readFrom(text).has(words[i]));
  if (other && (top < 2 || (words.length >= 8 && top * 4 < words.length) || loaned))
    return GREEK.test(line) ? { kind: "none", topics: TOPICS } : { kind: "answer", entry: ELSEWHERE };
  // A project the question names outweighs as many words of an answer: a name is what it asks about ("pitsos, the
  // appliance brand?"). A name of the work with a written answer is that answer's (PROJECTS leaves it out).
  let project: (typeof PROJECTS)[number] | null = null;
  let named = 0;
  for (const p of PROJECTS) {
    const name = Math.max(0, ...p.names.filter((n) => nameIn(words, n)).map((n) => n.length));
    const about = cover(words, p.about);
    const plain = about ? Math.max(0, ...p.everyday.filter((n) => exactly(words, n)).map((n) => n.length)) : 0;
    const score = name ? name + about : plain && plain + about;
    if (score > named) [project, named] = [p, score];
  }
  if (project && named >= top) return { kind: "show", href: project.href, label: project.label };
  // Two roles or more named ("the ones at trainline and zebra"): no one role's answer is what's asked, but what the
  // question asks of them is ("what did he learn building the design systems"); with three or more, the roles; with
  // two, the one the phrases found ("heliosx and playfields, what are those").
  const several = ROLES.filter((r) => r.names.some((n) => exactly(words, n)));
  if (best && several.length >= 2 && several.some((r) => r.entry === best)) {
    let asks: Entry | null = null;
    let most = 0;
    for (const [entry, phrases] of PHRASES) {
      if (ROLES.some((r) => r.entry === entry)) continue;
      const score = cover(words, phrases);
      if (score > most) [asks, most] = [entry, score];
    }
    if (asks && most >= 2) return { kind: "answer", entry: asks };
    if (several.length >= 3) return { kind: "answer", entry: answerOf("roles") };
  }
  // A role the question names outweighs an answer about him in general: "what's voy and what do you do there" asks
  // about Voy, though "what do you do" alone is who he is.
  if (best && GENERAL.has(best.id) && several.length === 1) return { kind: "answer", entry: several[0].entry };
  if (best) return { kind: "answer", entry: best };
  // No phrase scored, but the line still fits an answer: "did you work at google?" is about the roles.
  const otherwise = knowledge.find((e) => e.otherwise?.test(words.join(" ")));
  if (otherwise) return { kind: "answer", entry: otherwise };
  // No written answer, but a word for a message (a typo aside, as in "can i sedn you a message?"): the questions.
  if (/\b(message|msg|contact|(e ?)?mail|in touch)\b/.test(text)) return { kind: "command", command: "contact" };
  // A line that points back to the last answer and asks nothing of its own ("how long did that take", "tell me more
  // about the 2nd one", "how many people were in the team?"), or carries on from it ("and in euros?"): the follow-up's
  // answer, which says each question stands alone.
  if (BACK.test(text) || (words.length <= 7 && BACK_SHORT.test(text)) || (/^(?:and|but|so|also|plus|or) /.test(text) && words.length <= 5))
    return { kind: "answer", entry: FOLLOW_UP };
  // A question about the world, nothing in it about Tasos, his work or this site ("why is the sky blue?"). Not one
  // that follows on ("what about zorblax then?") or is a name and little else ("what is zorblax?"): that may be a tool
  // he'd answer about, so it can go to him.
  if (ASKS.test(text) && !FOLLOWS.test(text) && words.length >= 4 && !words.some((w) => HIS.has(w)))
    return { kind: "answer", entry: OFF_TOPIC };
  return { kind: "none", topics: TOPICS };
}
