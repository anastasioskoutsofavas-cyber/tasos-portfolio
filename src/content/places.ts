import { site } from "./site";

/**
 * The pages and links the terminal knows by name ("voy", "open trainline", "linkedin"), as "home" goes home
 * (src/lib/ask.ts): a project, the style guide and the Word-ASCII skill print in the terminal, and the rest open. A
 * question about one ("what did you do at voy?") still gets its written answer.
 */
export type Place = {
  href: string;
  label: string;
  /** The words that name it, as normalise() writes them: lower case, punctuation as spaces. */
  names: string[];
  /** Names that are a place only after "open", "go to" or "show": alone, "design system" asks about the skill. */
  opened?: string[];
  external?: boolean;
  /** Printed in the terminal when named alone or shown, its page opened only after "open", "go to" or "cd". */
  prints?: boolean;
  /**
   * Words a question about the page holds besides its name, counted with the name when a question names it (src/lib/
   * ask.ts): "does the skill need claude code?" is about the skill, which is for Claude, so Claude's words are its own.
   */
  about?: string[];
};

/**
 * The home page's list of work, in its order: key, name, then other names people would type. Kept here, small,
 * so the terminal on every page doesn't carry the projects' content; a test keeps it in step with workList().
 */
export const WORK: [key: string, name: string, ...also: string[]][] = [
  ["voy", "AI Code Components"],
  ["booking-engine", "Booking engine"],
  ["samothraki", "samothraki.com"],
  ["eucalyptus", "Eucalyptus Design System"],
  ["trainline", "Design System for Trainline", "trainline design system"],
  ["zebra", "Design System for Zebra Technologies", "zebra technologies", "zebra design system"],
  ["alexandroupolis", "alexandroupolis.com"],
  ["tasos-portfolio", "tasos.outboxed.net"],
  ["voy-webflow", "Voy Webflow"],
  ["deriv", "Deriv"],
  ["xbto", "XBTO"],
  ["one-design-system", "One Design System", "one world", "oneworld", "one world gtm"],
  ["builder-design-system", "Design system for Builder.ai", "builder ai design system"],
  ["freetrade", "Freetrade.io"],
  ["builder-ai", "Builder.ai", "builder"],
  ["noodio", "Noodio.fm"],
  ["digitas-2021", "The Digitas 2021 review", "digitas", "digitas review", "digitas 2021 review"],
  ["outboxed", "Outboxed"],
  ["dermatica", "Dermatica"],
  ["medexpress", "Medexpress"],
  ["hedge-fund-magazine", "Hedge Fund Magazine"],
  ["process-hub", "Process Hub"],
  ["color-in-tech", "Color In Tech", "colour in tech"],
  ["fundmap", "Fundmap"],
  ["material-cultures-of-energy", "Material Cultures of Energy"],
  ["reluctant-internationalists", "Reluctant Internationalists"],
  ["one-dealer", "One Dealer"],
  ["metron-lifts", "Metron Lifts", "metron"],
  ["rist", "Rist ecommerce"],
  ["kaloe", "Kaloe ecommerce"],
  ["join-juice", "Join Juice"],
  ["magical-recipes-online", "Magical Recipes Online", "magical recipes"],
  ["euroglass", "Euroglass"],
  ["nevris-furs", "Nevris furs", "nevris"],
  ["aegean-ionian-properties", "Aegean Ionian Properties", "aegean ionian", "real estate"],
  ["christakis-constructions", "Christakis Constructions", "christakis"],
  ["canda", "Canda.io"],
  ["upscalespaces", "Upscalespaces Interiors", "interiors", "interior design", "interiors studio", "interiors studios"],
  ["asymmethree", "Asymmethree Architects", "architects", "for architects"],
  ["proentasi", "Proentasi"],
  ["global-m2m-communications", "Global M2M Communications", "global m2m", "m2m"],
  ["sapon-soaps", "Sapon Soaps", "sapon", "soaps", "soap shop", "soap brand", "handmade soap", "handmade soaps"],
  ["elite-resort", "Elite Resort"],
  ["honda-mobile", "Honda Mobile Site", "honda"],
  ["w-bac", "W-BAC", "wbac"],
  ["my-drupal", "My Drupal", "mydrupal"],
  ["tatarna-font", "Tatarna Font", "tatarna"],
  ["blackstock", "Blackstock"],
  ["metaltech", "Metaltech"],
  ["t-caine", "T-Caine", "tcaine"],
  ["alcatel-lucent", "Alcatel-Lucent", "alcatel"],
  ["fotografia-en-curs", "Fotografia en curs", "fotografia"],
  ["callisto", "Callisto"],
  ["figure-eat-out", "Figure Eat Out"],
  ["pitsos", "Pitsos"],
  ["messinia", "Messinia"],
];

/**
 * Questions that ask for a page itself, whatever else they hold, counted as an answer's intents are (src/lib/ask.ts):
 * the page that holds the answer prints. "How are your tokens named?" is the style guide's, which names every token;
 * "can I make my own word portrait?" the Word-ASCII skill's; "is there a write-up on this site?" its case study's.
 */
const ASKS: [href: string, asks: string[]][] = [
  [
    "/design-system/",
    ["tokens named", "token names", "naming convention", "naming conventions", "name your tokens", "name the tokens", "your tokens", "the tokens",
      "hex", "hex code", "hex codes", "hex value", "hex values", "rgb", "colour values", "color values", "colour codes", "color codes",
      "design system for this site", "design system for this website", "design system of this site", "design system of this website",
      "design system on this site", "this site s design system", "this website s design system", "the site s design system"],
  ],
  [
    "/word-ascii/",
    ["claude plan", "paid claude", "my word portrait", "my own word portrait", "word portrait of me", "my own portrait", "portrait of my",
      "my photo", "my own photo", "my pet", "claude skill", "a claude skill", "wordascii", "wordascii skill", "use the skill", "use this skill", "install the skill", "skill work with",
      "the skill work"],
  ],
  [
    "/work/tasos-portfolio/",
    ["a write up", "write up on", "write up about", "case study about this site", "case study of this site", "case study on this site",
      "case study for this site", "this site s case study"],
  ],
];

/** Lower case, punctuation to spaces, one space between words, as src/lib/ask.ts reads a line. */
const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Every place, the work first: a name two places share goes to the first (the list's own order). */
export const PLACES: Place[] = [
  ...WORK.map(([key, name, ...also]) => ({
    href: `/work/${key}/`,
    label: name,
    names: [...new Set([plain(name), plain(key), ...also])],
    prints: true,
  })),
  {
    href: "/design-system/",
    label: "This site’s design system",
    names: ["system", "style guide", "styleguide", "a style guide", "design system page", "this site s design system", "the site s design system"],
    opened: ["design system", "the design system", "design tokens", "tokens"],
    about: ["this site", "the site", "this website"],
    prints: true,
  },
  {
    href: "/word-ascii/",
    label: "The Word-ASCII skill",
    // "the skill": the one skill the site offers, as the footer's link names it.
    names: ["word ascii", "word ascii skill", "wordascii", "ascii", "ascii skill", "the skill", "pet photos", "pet photo"],
    about: ["claude", "claude code", "claude app", "desktop app", "install", "download", "free", "photo", "photos"],
    prints: true,
  },
  { href: site.linkedin, label: "LinkedIn", names: ["linkedin", "linked in", "linkedin profile"], external: true },
  ...(site.repoUrl
    ? [
        {
          href: site.repoUrl,
          label: "This site’s code on GitHub",
          names: ["github", "git hub", "repo", "repository", "source code", "this site s code", "the site s code", "site code", "git clone"],
          external: true,
        },
      ]
    : []),
  { href: site.outboxed, label: "outboxed.net", names: ["outboxed net", "www outboxed net"], external: true },
];

/** The pages a question can ask for by its intents (ASKS), with the labels they print under. */
export const ASKED_PAGES = ASKS.map(([href, asks]) => {
  const label = PLACES.find((p) => p.href === href)?.label;
  if (!label) throw new Error(`no page ${href}`);
  return { href, label, asks };
});
