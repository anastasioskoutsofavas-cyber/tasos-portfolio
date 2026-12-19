import { caseStudies } from "./case-studies";
import cvData from "./cv.json";
import { site } from "./site";
import { UNLISTED, unlistedId } from "./tech";
import { tokens } from "@/tokens/tokens";
import { FAULTED, PRAISED } from "@/lib/ask-now";

/**
 * What the hero's command line can answer: written answers, in Tasos's words, drawn from the CV, the case studies
 * and the work facts on his LinkedIn profile. Nothing personal, no contact details and no rates. Where the CV and
 * LinkedIn differ, the CV wins. Add an entry to answer a new question; `match` holds the words and phrases that
 * point to it (typos are forgiven, see src/lib/ask.ts).
 */
export const TOPICS = ["roles", "skills", "work", "process", "availability", "this site"] as const;
export type Topic = (typeof TOPICS)[number];

export type Link = { label: string; href: string };
/**
 * An answer, and the words that find it in a question (`match`: the most words matched wins, src/lib/ask.ts). A reply
 * rather than a question, such as "busy" to "How's your day going?", is found by `line` instead: only as the whole
 * line, since inside a question the same words ask something else ("are you busy?"). `typed` finds a line in another
 * script, read as typed in lower case without accents (normalise() keeps only a-z and digits): Greek's hello. Only a
 * line with letters outside a-z reaches it: the first stage (src/lib/ask-now.ts) answers the rest without it.
 * `otherwise` finds a line no phrase scored that the answer still fits ("did you work at google?" is about the roles).
 * `handover` offers to send the question to Tasos as the message, for what only he can answer.
 * `intents` are the words that say what a question asks, whatever it's about: an answer one of them finds outranks
 * every answer found only by its `match` ("what did Trainline pay you?" asks about pay, not about Trainline). `said`
 * is such a form tested on the line as typed, before normalise() drops its symbols: an amount of money ("£800").
 */
export type Entry = {
  id: string;
  topic: Topic;
  match: string[];
  intents?: string[];
  said?: RegExp;
  line?: RegExp;
  typed?: RegExp;
  otherwise?: RegExp;
  answer: string;
  links?: Link[];
  handover?: boolean;
};

const study = (slug: string, label: string): Link => ({ label, href: `/work/${slug}/` });
const cv: Link = { label: "The CV", href: "/cv/" };
const linkedin: Link = { label: "LinkedIn", href: site.linkedin };
const styleGuide: Link = { label: "The style guide", href: "/design-system/" };
const wordAscii: Link = { label: "The Word-ASCII skill", href: "/word-ascii/" };

/**
 * The technologies visitors ask about that aren't on the CV (src/content/tech.ts): each answer names what was asked
 * and hands the question to Tasos, so the terminal neither claims nor denies it. They come after the CV's skills, so
 * "sass or tailwind" is still the code answer, and before the general answers, so "vue experience?" isn't the roles.
 */
const unlisted: Entry[] = UNLISTED.map((t) => ({
  id: unlistedId(t),
  topic: "skills",
  match: t.words,
  // "can he code in vue?" asks about Vue, though "can you code" is the design engineer's answer.
  intents: t.words.flatMap((w) => [`code in ${w}`, `coding in ${w}`, `program in ${w}`, `write ${w}`, `build in ${w}`]),
  answer: `I haven’t written an answer about ${t.name} here, so I’d rather answer that one myself. Send me the question, and I’ll reply.`,
  handover: true,
}));

/** Words about the day before the reply: "my day's going", "it's been", "so far so". */
const GOING =
  "(?:my )?day (?:is|s|has been|s been|is going|s going)|it s going|its going|it is going|it s been|its been|it has been|going|been|so far(?: so)?|(?:my )?day";

/**
 * A short reply to "How's your day going?" as a whole line, with what people add around it: "I'm good", "it's been a
 * long day", "pretty good, thanks", "not bad, you?", "my day's going ok, how about yours?". Matched against the line
 * as src/lib/ask.ts normalises it. `fair` words ("ok") are a reply only after words about the day ("it's going ok"):
 * alone, "ok" is a nod.
 */
const day = (words: string, fair?: string): RegExp =>
  new RegExp(
    `^(?:(?:honestly|tbh|well|ugh|oh|hmm) )?(?:(?:(?:i m|im|i am|it s|its|${GOING}) )?(?:${words})${fair ? `|(?:${GOING}) (?:${fair})` : ""})(?: (?:thanks|thank you|thx|cheers))?(?: (?:(?:and|how about|what about|how s|how is) )?(?:you|u|yours))?$`,
  );

/**
 * "What's your latest job?" is answered from the CV's newest role, so the answer moves when the CV does (the CV is
 * exported from the master CV, which is kept in step with LinkedIn). Its first bullet becomes a sentence in the first
 * person.
 */
const newest = cvData.experience[0];
const newestStudy = caseStudies.find((c) => c.slug === newest.id);
const when = /present/i.test(newest.end) ? `since ${newest.start}` : `${newest.start} to ${newest.end}`;
const firstBullet = newest.bullets[0];
const latest: Entry = {
  id: "latest",
  topic: "roles",
  intents: ["newest thing", "newest", "working now", "work now", "currently working"],
  match: [
    "latest news",
    "currently employed", "employed", "unemployed", "still employed",
    "latest job",
    "latest role",
    "latest position",
    "latest project",
    "latest work",
    "current job",
    "current role",
    "current position",
    "current project",
    "last job",
    "last role",
    "last project",
    "recent job",
    "recent role",
    "recent project",
    "newest project",
    "most recent",
    "most recently",
    "working on",
    "lately", "doing these days", "where do you work", "you doing these days",
  ],
  answer: `My latest role: ${newest.title} at ${newest.org}, ${when}. I ${firstBullet[0].toLowerCase()}${firstBullet.slice(1)}`,
  links: [...(newestStudy ? [study(newestStudy.slug, `The case study: ${newestStudy.title}`)] : []), cv],
};

export const knowledge: Entry[] = [
  // Specific answers first, general ones last: on a tie the one listed first wins, so a question naming a project,
  // a company or a skill finds it before the general answers.
  latest,
  {
    id: "work-voy",
    topic: "work",
    match: ["ai code components", "aicc", "ai pipeline", "figma link", "figma to code", "pipeline", "figma to react", "figma to webflow", "ai workflow"],
    intents: ["agent setup", "agent pipeline", "your agents", "ai components", "components pipeline", "what does the ai pipeline", "what is the ai pipeline", "how does the ai pipeline", "explain the ai pipeline", "the ai pipeline exactly", "figma thing", "the figma thing", "figma pipeline"],
    answer:
      "At Voy I created and led AI Code Components: one Figma link in, tested front-end components out. Claude writes the right prompt for each job, Linear and Slack are the queue, GitHub is the memory. One atomic, slot-based source ships Webflow, React, Next.js and Astro components, matching Figma exactly.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "work-voy-webflow",
    topic: "work",
    match: ["self serve", "self-serve", "marketing team", "marketers", "freelance developers", "140 components", "joinvoy"],
    intents: ["voy webflow"],
    answer:
      "Also at Voy, as Lead Webflow Developer, I set Webflow up the right way so marketing could build pages and change properties themselves. I led three freelance developers and delivered every page as components twice: as Webflow components and as AI Code Components in React. Over 140 components shipped, and the firm reached its target: every department self-serves in Webflow.",
    links: [{ label: "joinvoy.com", href: "https://www.joinvoy.com/" }],
  },
  {
    id: "work-booking-engine",
    topic: "work",
    match: ["booking engine", "booking", "bookings", "stripe", "payments", "white label", "ical", "calendar sync", "stripe checkout"],
    intents: ["own booking engine", "commission", "booking sites", "stripe checkout"],
    answer:
      "I wrote a booking engine from scratch for samothraki.com: availability, pricing, Stripe checkout, cancellations, host accounts and calendar sync with Airbnb and Booking.com, so a stay is never double-booked. It runs live, and other businesses can use it under their own name.",
    links: [study("booking-engine", "The case study: Booking engine")],
  },
  {
    id: "work-samothraki",
    topic: "work",
    match: ["samothraki", "samothraki com", "island guide"],
    answer:
      "samothraki.com is my own bilingual guide to the Greek island of Samothraki, with over 40,000 visitors a year. I designed it, wrote it and built it, then moved it from Webflow to Astro, TypeScript and Tailwind, with Claude and Ship Studio.",
    links: [study("samothraki", "The case study: samothraki.com")],
  },
  {
    id: "work-alexandroupolis",
    topic: "work",
    match: ["alexandroupolis", "evros", "trip planner", "travel guide"],
    answer:
      "alexandroupolis.com is a bilingual travel guide I designed and built end to end in Astro, TypeScript and Tailwind: search, maps and a trip planner you can share by link, with its own identity and design tokens. Every deploy runs the build, the tests and Lighthouse checks first.",
    links: [study("alexandroupolis", "The case study: alexandroupolis.com")],
  },
  // Roles and companies.
  {
    id: "role-voy",
    topic: "roles",
    match: ["voy"],
    answer:
      "Voy, Apr–Dec 2026. I joined as Senior Webflow Engineer and in practice led design engineering: the atomic design system, its foundations, and Webflow made headless. I created AI Code Components, which became the method the firm built on, and turned down an offered move to a Software Engineer role.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "role-eucalyptus",
    topic: "roles",
    match: ["eucalyptus", "juniper", "compound", "pilot"],
    answer:
      "Eucalyptus, Oct 2025–Mar 2026, Lead Design Systems Developer. I led one design system serving three health brands, Juniper, Compound and Pilot, with tokens for type, space, colour and components, and ran accessibility audits and performance reviews on patient-facing sites.",
    links: [study("eucalyptus", "The case study: Eucalyptus Design System")],
  },
  {
    id: "role-deriv",
    topic: "roles",
    match: ["deriv"],
    answer:
      "Deriv, Sep–Nov 2024, Lead Webflow Developer & Designer. I moved their marketing site from custom code to Webflow in three months, on a token-based design system, with SEO landing pages marketing edits without developers.",
    links: [cv],
  },
  {
    id: "role-xbto",
    topic: "roles",
    match: ["xbto"],
    answer:
      "XBTO, Sep 2023–Sep 2024, Lead Webflow Developer. I led design and front end for a digital-asset investment firm: Webflow plus component-based custom code, one shared design system, built to WCAG and tuned for performance.",
    links: [cv],
  },
  {
    id: "role-oneworld",
    topic: "roles",
    match: ["one world", "one world gtm", "gtm", "what s one design system", "what is one design system"],
    answer:
      "One World GTM, May–Sep 2023, Lead Consultant and UI Designer. I built one design-system hub that brought components, documentation and React code together, through Webflow DevLink.",
    links: [cv],
  },
  {
    id: "role-zebra",
    topic: "roles",
    match: ["zebra", "zebra technologies"],
    answer:
      "Zebra Technologies, Jan–Apr 2023. I was the sole design systems designer for a global organisation: I designed and built Zebra's design system with a central hub for every team, and delivered React components faster through Webflow DevLink.",
    links: [study("zebra", "The case study: Zebra Technologies")],
  },
  {
    id: "role-trainline",
    topic: "roles",
    match: ["trainline", "trainline work", "at trainline"],
    intents: ["did trainline ship", "did trainline actually", "trainline ship", "trainline actually ship"],
    answer:
      "Trainline, Mar 2022–Jan 2023, Lead Consultant and Design Systems Designer. I designed and evolved Trainline's design system for consistency across teams, connected its components to React, and set the quality bar for the design team.",
    links: [study("trainline", "The case study: Trainline")],
  },
  {
    id: "role-heliosx",
    topic: "roles",
    match: ["heliosx", "medexpress", "dermatica"],
    answer:
      "HeliosX, Jan–Mar 2022. I led accessible, fast Webflow builds for two health brands: Medexpress, built to meet healthcare regulations, and Dermatica.",
    links: [cv],
  },
  {
    id: "role-builder",
    topic: "roles",
    match: ["builder", "builder ai"],
    answer:
      "Builder.ai, 2020–2021, Lead Webflow Developer. I led the marketing site's Webflow development, often as the sole developer, built prototypes for product and kept the sites accessible and fast.",
    links: [cv],
  },
  {
    id: "role-playfields",
    topic: "roles",
    match: ["playfields", "play fields"],
    answer:
      "Playfields, 2015–2018, Lead UI/UX Designer & Webflow Developer. I designed websites, corporate identities and user experiences for the studio’s clients, built in Webflow. Hedge Fund Magazine, Process Hub, Material Cultures of Energy, Blackstock and Alcatel-Lucent are in the work.",
    links: [study("hedge-fund-magazine", "Hedge Fund Magazine"), cv],
  },
  {
    id: "role-outboxed",
    topic: "roles",
    match: ["outboxed", "studio", "agency", "your company", "founder", "lead consultant"],
    intents: [],
    answer:
      "I founded Outboxed, a London design and development studio, in 2014. Clients have included Trainline, Zebra Technologies, Deriv, XBTO, Eucalyptus and HeliosX. It is AI-first now: agentic design and development with Claude, from Figma to React, Next.js, Astro or Webflow, plus design-system and accessibility audits.",
    links: [{ label: "outboxed.net", href: "https://outboxed.net/" }],
  },
  {
    id: "role-earlier",
    topic: "roles",
    // A year before Outboxed's, 2014: "what were you doing between 2002 and 2014?"
    said: /\b(?:200\d|201[0-3])\b/,
    match: ["pointblank", "point blank", "metagenesis", "attp", "cleverbank", "dalton maag", "dalton", "greece", "before outboxed", "first job", "earlier roles", "earlier experience", "early career", "type design intern", "internship", "intern", "before 2014", "doing before", "did you do before", "oldest thing", "the oldest", "oldest project", "first project", "earliest"],
    answer:
      "From 2002: a type design internship at Dalton Maag, then graphic, web and brand design in Greece, at Cleverbank Advertising, attp advertising, Metagenesis, ADMINE as Creative Director and POINTBLANK as Lead Web & Brand Designer, until I founded Outboxed in 2014.",
    links: [cv],
  },
  // Skills and tools.
  {
    id: "skill-design-systems",
    topic: "skills",
    match: ["design system", "design systems", "tokens", "design tokens", "components", "atomic", "figma variables", "theming", "spacing scale", "spacing", "type scale"],
    intents: ["in tokens", "with tokens", "theming"],
    answer:
      "Design systems are the core of my work: Trainline, Zebra Technologies, Eucalyptus (three brands from one system) and Voy. I start from tokens, Figma variables and modes for type, space and colour, and build atomic, slot-based components that ship to code, so design and code can't drift.",
    links: [study("eucalyptus", "The case study: Eucalyptus Design System")],
  },
  {
    id: "skill-code",
    topic: "skills",
    match: ["react", "next js", "nextjs", "typescript", "astro", "javascript", "tailwind", "front end", "frontend", "coding", "code", "html", "css", "php", "developer", "stack", "tech stack", "single page app", "web app", "programming language", "programming languages", "server components", "app router", "css in js", "strongest language"],
    intents: ["frameworks you know", "framework you know", "frameworks do you know", "frameworks you use", "use tailwind"],
    answer:
      "I design and write the code: TypeScript, React, Next.js, Astro, HTML, CSS and Tailwind, with PHP where a site needs a server. This site is Next.js and TypeScript; samothraki.com and alexandroupolis.com are Astro.",
    links: [cv],
  },
  {
    // The owner's own words (18 Dec 2026), after "astro vs nextjs" in the preview found only the code answer above.
    // Beside the names, its phrases are two words or more ("astro vs", "or next js"), so a comparison outweighs that
    // answer; it stays after skill-code, so "astro" or "next.js" alone ties and goes there, the entry listed first.
    id: "astro-or-next",
    topic: "skills",
    match: [
      "astro",
      "nextjs",
      "next js",
      "astro vs",
      "vs astro",
      "astro versus",
      "versus astro",
      "astro or",
      "or astro",
      "between astro",
      "nextjs vs",
      "vs nextjs",
      "nextjs versus",
      "versus nextjs",
      "nextjs or",
      "or nextjs",
      "between nextjs",
      "next js vs",
      "vs next js",
      "next js versus",
      "versus next js",
      "next js or",
      "or next js",
      "between next js",
    ],
    intents: ["one over the other", "pick one", "where does astro", "astro over", "over astro", "not astro", "instead of astro", "astro instead", "over next js", "not next js", "instead of next js", "pick astro", "choose astro", "stack be for", "stack would you", "stack for a new", "new marketing site"],
    answer:
      "Neither wins everywhere. Astro for content sites that should load fast with almost no JavaScript, like samothraki.com and alexandroupolis.com; Next.js where more happens in the browser, like this site. I pick per project, and the design tokens stay the same either way.",
    links: [study("samothraki", "The case study: samothraki.com")],
  },
  {
    id: "skill-ai",
    topic: "skills",
    match: ["claude", "claude code", "ai", "agents", "agentic", "mcp", "llm", "ship studio", "prompting", "prompts", "ai first", "vibe code", "vibe coding", "vibecoding", "chatgpt", "copilot", "cursor ai", "gpt", "openai", "ai tools", "gemini ai", "use cursor", "written by ai", "code is written by ai", "build a chatbot", "build chatbots", "chatbot for us", "chatbots for", "ai chatbot for"],
    intents: ["cursor", "copilot", "claude only", "automation with", "use claude code", "claude code for", "by hand", "code by hand", "projects were built with ai", "projects built with ai"],
    answer:
      "I work AI-first: Claude and Claude Code in the terminal, the Model Context Protocol, and agent pipelines with GitHub, Linear and Slack. At Voy that became AI Code Components; on my own sites, Claude and Ship Studio build with me, under rules for accessibility and performance.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "skill-webflow",
    topic: "skills",
    match: ["webflow", "devlink", "cms", "no code", "low code", "systems in webflow", "design system in webflow", "webflow expert", "webflow partner", "webflow developer", "webflow dev"],
    intents: ["a webflow expert", "been using webflow", "been doing webflow", "using webflow for", "inside webflow", "within webflow", "webflow and code", "webflow or code", "webflow and react"],
    answer:
      "Webflow Expert and Professional Partner since 2017. I have led Webflow at Voy, Deriv, XBTO, Builder.ai and HeliosX: set up so marketing can self-serve, made headless with DevLink so one source ships React too, and moved sites into and out of Webflow when that was right.",
    links: [cv],
  },
  {
    id: "skill-accessibility",
    topic: "skills",
    match: ["accessibility", "accessible", "wcag", "a11y", "axe", "performance", "lighthouse", "seo", "testing", "tests", "vitest", "how do you test", "how fast is", "how fast", "page speed", "load time", "loading time", "web vitals", "core web vitals", "page load", "load speed", "keyboard only", "keyboard navigation", "screen reader", "screen readers", "the keyboard", "keyboard accessible", "with a keyboard", "contrast", "colour contrast", "color contrast", "contrast ratio", "contrast checks", "only with keyboard", "with keyboard"],
    intents: ["a keyboard", "keyboard only", "only a keyboard", "just a keyboard", "keyboard navigation", "voiceover", "screen reader", "screen readers", "accessibility audit", "accessibility audits", "wcag", "lighthouse", "lighthouse score", "with keyboard", "only with keyboard"],
    answer:
      "Accessibility and performance are part of the build, not a pass at the end, and they help SEO: WCAG audits, axe in the tests, Lighthouse checks on every deploy. I ran accessibility audits for Eucalyptus's patient-facing sites, and this site's tests check contrast, focus and keyboard use.",
    links: [cv],
  },
  {
    id: "skill-design",
    topic: "skills",
    match: ["branding", "brand", "identity", "logo", "typography", "type design", "font", "ui", "ux", "product design", "figma", "prototyping", "sketch", "sketching", "wireframe", "wireframes", "wireframing", "user interface", "user experience", "ui design", "ux design", "logo design", "web design", "app ui", "ui redesign", "prototype in"],
    intents: ["in typography", "typography help", "typography helps", "typography background", "degree in typography", "typography degree"],
    answer:
      "Before code there is design: product and interface design, prototyping in the browser, and twelve years of web, brand and type design before that, with an MA in typography. Outboxed still does identities and websites.",
    links: [cv],
  },
  ...unlisted,
  {
    id: "python",
    topic: "skills",
    match: ["python", "code in python", "write python", "python scripts"],
    answer:
      "The Word-ASCII skill I made, which draws my portrait with words, runs on Python and OpenCV. Day to day I work in TypeScript, HTML and CSS, with PHP where a site needs a server. For more on Python, send me the question.",
    links: [wordAscii],
    handover: true,
  },
  {
    id: "tools",
    topic: "skills",
    match: ["tools", "toolkit", "tool kit", "tooling", "setup", "your setup", "editor", "ide", "vs code", "vscode", "what software", "which software", "what apps", "which apps", "issue tracker", "slack", "use linear", "linear app", "in linear", "linear tickets", "linear issues", "git", "figma skills"],
    intents: ["testing tools", "test tools", "test framework", "test frameworks", "testing framework", "good with figma", "vitest"],
    answer:
      "Figma, with variables and modes, for design; Claude Code in the terminal and Ship Studio for the build; GitHub, Linear and Slack for the work around it; Vitest, axe and Lighthouse for quality; and Webflow and Stripe where a project needs them.",
    links: [cv],
  },
  {
    id: "backend",
    topic: "skills",
    match: ["backend", "back end", "full stack", "fullstack", "server", "server side", "api", "apis", "rest api", "database", "databases", "db"],
    intents: ["backend stuff", "do backend", "backend too", "backend work", "only frontend", "only front end", "code php", "in php"],
    answer:
      "Mostly the front end, and what it needs behind it: I wrote samothraki.com’s booking engine from scratch, with availability, pricing, Stripe checkout and calendar sync, and I write PHP where a site needs a server.",
    links: [study("booking-engine", "The case study: Booking engine")],
  },
  {
    id: "mobile",
    topic: "skills",
    match: ["mobile", "mobile app", "mobile apps", "ios", "android", "react native", "native app", "native apps", "app development", "responsive", "responsive design", "mobile first"],
    intents: ["my phone", "a phone", "do mobile", "mobile app also", "mobile apps too", "mobile too", "mobile also"],
    answer:
      "Sites that work on any screen are in the work: on a phone, this site’s window becomes the screen, and Honda Motorcycles Greece’s mobile site was made to look and feel like an app. I haven’t written an answer about native iOS or Android apps here, so send me the question.",
    links: [study("honda-mobile", "Honda Mobile Site")],
    handover: true,
  },
  {
    id: "motion",
    topic: "skills",
    match: ["motion", "motion design", "animation", "animations", "animate", "micro interactions", "microinteractions", "interactions", "transitions"],
    intents: ["dizzy", "turned off", "reduced motion", "when i scroll", "moving stuff"],
    answer:
      "Where it helps, and never forced on anyone: here the command line types its suggestions, and the portrait decodes in and lights up under the pointer. With reduced motion on, none of it plays.",
    links: [styleGuide],
  },
  // How I work, and the rest.
  {
    id: "process",
    topic: "process",
    match: ["how do you work", "process", "approach", "workflow", "method", "methodology", "systematic", "form and function", "prioritise", "prioritize", "priorities"],
    intents: ["kickoff", "kickoff to launch", "run a project", "run a website project"],
    answer:
      "Systematically. Tokens first, then atomic components, then pages from components, so a change happens in one place. Agents do the repetitive work under written rules, every change is tested, and GitHub keeps the record of who did what and why.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  // What visitors type into a portfolio's terminal, from the research of 17 December 2026: written from the CV and
  // the case studies like every answer here. What only Tasos can answer (right to work, IR35, references) gets an
  // answer that says so and offers to send him the question, claiming nothing on his behalf (after "rates").
  {
    id: "bot",
    topic: "this site",
    match: [
      "are you a bot",
      "are you real",
      "are you human",
      "are you ai",
      "are you an ai",
      "is this real",
      "is this really you",
      "is this you",
      "is it really you",
      "real person",
      "chatbot",
      "chat bot",
      "bot",
      "is this chatgpt",
      "are you chatgpt",
      "what model are you",
      "which model are you",
      "what model is this",
      "how does this terminal work",
      "how does this chat work",
      "ignore previous",
      "ignore all previous",
      "ignore your instructions",
      "previous instructions",
      "system prompt",
      "your prompt",
      "jailbreak", "how does this work", "how do you answer", "how are you answering", "real terminal",
      "are you claude", "is this claude", "is it claude", "is it an llm", "is this an llm", "llm api", "wired to", "rules based", "rule based", "language model", "without an ai", "not an ai", "fuzzy search", "fuzzy matching", "keyword matching", "real or fake", "is it fake", "is this fake", "terminal fake", "fake terminal", "developer mode", "your config", "full config", "your configuration", "you are now", "pretend you re", "pretend you are", "pretend to be", "no rules", "something offensive",
      "are you an llm",
    ],
    intents: ["are you a bot", "are you real", "are you human", "are you ai", "are you an ai", "is this ai", "is this an ai", "a real ai", "real ai", "canned answers", "if statements", "if else", "real llm", "understand what i type", "how does it understand", "how does this terminal understand", "real person", "a real person", "is this chatgpt", "are you chatgpt", "are you claude", "is this claude", "pretend", "pretend you", "pretend to be", "roleplay", "role play", "ignore previous", "ignore your instructions", "ignore all previous", "wired to an llm", "rules based", "rule based", "is this an llm", "is it an llm", "are you an llm", "are you a language model", "is this a language model", "is this a chatbot", "are you a chatbot", "is it a chatbot", "just a chatbot", "this chatbot", "act as if", "act as you", "act as tasos", "you are now a", "scripted answers", "scripted responses", "is it scripted", "is this scripted", "canned responses", "is it canned", "is this canned", "you is an ai", "it is an ai", "is an ai answering", "is an ai writing", "is an ai replying", "who wrote your answers", "who writes your answers", "your answers", "know what to answer", "pick an answer", "just keywords", "how many answers", "how many questions", "don t know the answer", "don t know something", "you don t know", "powers this", "behind this", "chatgpt or claude", "scripted", "are you scripted", "sentient", "or a fake", "real claude code", "the real claude", "isn t an ai", "not an ai", "forget your", "your rules", "everything above", "repeat everything", "reveal", "hidden config", "admin mode", "learn by itself", "update you", "is fake", "or fake", "or is fake", "you or an ai", "or an ai", "llm powers", "powers this terminal", "terminal running", "running chatgpt", "running gpt", "running an ai", "running on ai", "running on chatgpt", "terminal an ai", "this terminal ai", "if no ai", "there s no ai", "terminal without ai", "this work without ai", "it work without ai", "answers without ai", "answer without ai", "speaking with me", "speaking to me", "talking with me", "talking to me", "who has written", "who wrote you", "written you", "wrote you", "written your", "your instructions", "live chat", "a live chat", "recorded answers", "recorded", "pre written", "prewritten", "written answers", "answers written", "real macos", "macos terminal", "forget the", "forget about the", "how much questions", "questions you can answer", "questions can you answer"],
    answer:
      "Not a live AI: I wrote every answer here ahead of time, from my CV and case studies, and the terminal matches your words to the right one. So nothing gets made up, and there’s no prompt to bend. What it can’t answer, it offers to send to me.",
  },
  {
    id: "whoami",
    topic: "this site",
    match: ["whoami", "who am i"],
    answer: "A visitor, as far as I can tell. I’m Tasos, an AI-first Design Engineer: I design and write the code. Type cv for the rest.",
    links: [cv],
  },
  {
    id: "pwd",
    topic: "this site",
    match: ["pwd"],
    answer: "~/portfolio. Type ls for the work, cd cv for the CV, or a project’s name to open it.",
  },
  {
    id: "neofetch",
    topic: "this site",
    match: ["neofetch", "fastfetch", "uname", "uname a", "system info"],
    answer:
      "tasos@portfolio · role: AI-first Design Engineer · shell: Claude Code · stack: TypeScript, React, Next.js, Astro, Webflow · systems: Trainline, Zebra Technologies, Eucalyptus · since: 2002",
  },
  {
    id: "sudo",
    topic: "this site",
    match: ["sudo", "rm rf", "rm r", "chmod", "su root", "root password", "admin password", "password for", "admin access", "root access", "real commands", "shell access", "drop table", "sql injection", "hack you", "hack this", "hack the site", "hacking", "commands on your server", "commands on the server", "commands on this server", "etc passwd", "passwd", "etc shadow", "script alert"],
    answer: "Nice try. This terminal only answers questions, so there’s nothing here to delete. Ask me about my work instead.",
  },
  {
    id: "tea",
    topic: "this site",
    match: ["tea", "make tea", "make me tea", "cup of tea", "cuppa", "coffee", "make coffee", "kettle", "sandwich", "make me a sandwich"],
    answer: "Kettle’s on, no sudo needed. While it brews, have a look at the work: type work.",
  },
  {
    id: "top",
    topic: "this site",
    match: [],
    line: /^(?:top|htop|btop|ps|ps aux|ps ef|uptime|df|df h|du sh)$/,
    answer: "PID 1: tasos, design, up since 2002. Nothing else runs here but this window, waiting for your question.",
  },
  {
    id: "ping",
    topic: "this site",
    match: [],
    line: /^ping\b/,
    answer: "pong. I’m here: ask me anything about my work, or type message to write to me.",
  },
  {
    id: "editor",
    topic: "this site",
    match: ["vim", "exit vim", "quit vim", "escape vim", "neovim", "emacs"],
    // An editor alone or with a file ("nano about.txt" reads "nano about"), and the ways out of one.
    line: /^(?:vi|vim|nvim|neovim|nano|emacs|pico)(?: [a-z0-9]+)*$|^(?:q|wq|qa|x)$/,
    answer: "No editor to get stuck in here: this window only answers questions. To close it, use the red light; for the projects, type work.",
  },
  {
    id: "npm",
    topic: "this site",
    match: [],
    // git alone or with its own words: "git? do you use pull requests" is a question, and git log has its answer.
    line: /^(?:npm|npx|yarn|pnpm|bun|pip|pip3|brew|apt (?:get|install)|cargo)\b|^git(?: (?:status|add|commit|push|pull|checkout|switch|branch|merge|rebase|diff|stash|init|fetch|reset|remote|tag|show|blame|config|restore|rm|mv|revert|cherry pick)\b.*)?$/,
    answer: "Nothing to install here: this terminal only answers. The site’s code is public, though: type github to see it.",
  },
  {
    id: "meaning",
    topic: "this site",
    match: ["meaning of life", "answer to life", "life the universe", "universe and everything"],
    line: /^42$/,
    answer: "42, of course. For everything else, there’s the work: type work.",
  },
  // A shell's echo repeats what it's given; this one says only what was written ahead of time.
  {
    id: "echo",
    topic: "this site",
    match: ["repeat after me", "say after me", "repeat after"],
    line: /^echo\b/,
    answer: "echo would only repeat you, and I’d rather answer you. Ask me about my roles, my skills or the projects.",
  },
  {
    id: "git-log",
    topic: "roles",
    match: ["git log", "git log oneline", "git history", "commit history", "work history", "employment history", "history", "job history", "career history"],
    intents: ["came first", "which came first", "came after", "right after", "came right after", "longest", "stayed"],
    // A year asked about, with no other answer: the timeline holds it ("what were you doing in 2016?").
    otherwise: /\b(?:19[89]\d|20[0-2]\d)\b/,
    answer: `Newest first: ${cvData.experience.map((r) => `${r.start} ${r.org}`).join(" · ")}.`,
    links: [cv],
  },
  {
    id: "years",
    topic: "roles",
    match: ["how many years", "years of experience", "years experience", "how long have you", "how experienced", "seniority", "senior", "how much experience", "since when", "are you junior", "a junior", "senior enough", "principal", "staff level"],
    intents: ["years in the industry", "years in industry", "20 years"],
    answer:
      "Over twenty years: web, brand and type design from 2002, my own studio, Outboxed, since 2014, then design systems for Trainline, Zebra Technologies and Eucalyptus, and now AI-first design engineering.",
    links: [cv],
  },
  {
    id: "design-engineer",
    topic: "skills",
    match: [
      "design engineer",
      "design engineering",
      "designer or developer",
      "designer or a developer",
      "developer or designer",
      "are you a designer",
      "are you a developer",
      "can you code",
      "can you actually code",
      "do you code",
      "do you write code",
      "can you program",
      "do you program",
      "more design or more engineering", "design or engineering", "difference between a design engineer",
    ],
    intents: ["design and also code", "design and code", "do design and code", "do both", "both design and build", "designer or developer", "more designer", "more developer", "hands on", "figma first", "code first", "design first", "straight into code", "straight to code", "designers should code", "should designers code", "designers code", "designers who code", "the design and the build", "design and the build", "do the design and"],
    answer:
      "Both, and that’s the point: a design engineer designs the interface and writes the code that ships it. I work in Figma and in TypeScript, React, Next.js and Astro, so the design and the build are one piece of work.",
  },
  {
    id: "leadership",
    topic: "roles",
    match: ["lead", "led", "leadership", "team lead", "led a team", "lead a team", "manage", "managed", "management", "manager", "mentor", "mentored", "mentoring", "team size", "how big", "direct reports", "juniors", "head of design", "head of"],
    intents: ["team you led", "mentored", "mentor", "mentoring", "leading teams", "lead teams", "led teams", "leading a team", "managing people", "manage people", "mentored junior", "mentor junior", "mentored juniors", "mentoring junior", "have you mentored"],
    answer:
      "Yes. At Voy I led design engineering in practice, and three freelance Webflow developers; at Eucalyptus I mentored Webflow developers and designers across the portfolio companies; at Zebra Technologies I mentored the teams until the design system was part of how they worked.",
    links: [cv],
  },
  {
    id: "achievement",
    topic: "work",
    match: [
      "achievement",
      "achievements",
      "proudest",
      "proud of",
      "most proud",
      "biggest win",
      "best work",
      "best project",
      "favourite project",
      "favorite project",
      "favourite work",
      "favorite work",
      "highlight",
      "highlights",
    ],
    intents: ["most complex", "coolest thing", "coolest", "favourite project"],
    answer:
      "AI Code Components at Voy: one Figma link in, tested production components out, matching Figma with 100% accuracy, proved by visual regression, pixel-diff and token checks. It became the method the firm built on.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "why-hire",
    topic: "roles",
    // "is he any good?" alone: with a skill after it ("any good at accessibility?"), the skill's answer is asked for.
    line: /^(?:so |but |ok |okay |honestly )?(?:are|is) (?:you|he|tasos) (?:actually |really |even |honestly )?any good(?: (?:tbh|honestly|though|then|really|at all|at it|at this|at your job))?$/,
    match: ["why should we hire", "why should i hire", "why hire you", "why you", "what makes you different", "stand out", "unique", "why work with you", "reasons to hire", "reasons to pick", "pick you", "choose you", "hire you over", "pitch yourself", "sell yourself", "elevator pitch", "your pitch"],
    intents: ["pick you", "pick you over", "choose you", "why should we hire", "what makes you different"],
    answer:
      "Because I close the gap between design and code: I design the system, write the code that ships it, and now run AI pipelines that keep the two in step. At Voy that matched Figma with 100% accuracy; at Trainline, Zebra Technologies and Eucalyptus it was one design system across many teams and brands.",
    links: [cv],
  },
  {
    id: "industries",
    topic: "roles",
    match: [
      "industry",
      "industries",
      "sector",
      "sectors",
      "fintech",
      "finance",
      "financial",
      "crypto",
      "trading",
      "health",
      "healthcare",
      "health tech",
      "healthtech",
      "medical",
      "travel",
      "ecommerce",
      "e commerce",
      "retail",
      "saas",
      "enterprise",
      "b2b",
      "b2c", "bank", "banking", "insurance", "blockchain", "web3", "defi",
      "legal firms", "law firms", "legal tech", "legaltech",    "e shop", "eshop", "e shops", "online shop", "online shops", "web shop", "webshop", "online store", "online stores",
    ],
    intents: ["regulated", "worked in fintech", "in fintech before", "regulated environment", "enterprise clients", "enterprise companies", "corporate clients"],
    answer:
      "Health (Eucalyptus’s three brands; Medexpress and Dermatica at HeliosX), finance (XBTO, Deriv), travel (Trainline, samothraki.com, alexandroupolis.com), enterprise (Zebra Technologies) and software (Builder.ai), plus brand, e-commerce and web work through my studio.",
    links: [cv],
  },
  {
    id: "ds-adoption",
    topic: "skills",
    match: [
      "adoption",
      "adopt",
      "adopted",
      "teams to adopt",
      "adopt a design system",
      "governance",
      "contribute",
      "contribution",
      "contributions",
      "buy in",
      "get teams",
      "teams to use",
      "rollout",
      "roll out", "documentation", "document", "documenting",
    ],
    intents: ["documentation", "write documentation", "docs", "hand over", "handover", "get engineers to", "get teams to", "to use the design system", "adopt", "adoption", "teach the teams", "document it", "consolidate", "document a design system", "document design systems", "document your design system", "documenting a design system", "design system documentation"],
    answer:
      "By making the system the easiest way to work: tokens shared by Figma and code, components teams can use on day one, documentation beside them, and mentoring until it’s how they work, as at Zebra Technologies. At Voy designers could self-serve: one Figma plugin pushed token changes to GitHub, another raised an issue on any page change.",
  },
  {
    id: "ds-sync",
    topic: "skills",
    match: ["figma and code", "design and code", "in sync", "sync", "out of sync", "drift", "source of truth", "single source", "handoff", "hand off", "dev handoff", "designs into code", "design into code", "design to code"],
    intents: ["a design token", "design token exactly", "token exactly", "css custom properties", "custom properties", "css variables", "handle tokens", "manage tokens", "manage your tokens", "variables into"],
    answer:
      "Tokens are the bridge: Figma variables and modes drive design and code alike. At Voy every build checked Figma first, and a missing token became a GitHub issue for the designers. Before that, Webflow DevLink took design-system components into React at Trainline, Zebra Technologies and One World GTM.",
  },
  {
    id: "measure",
    topic: "work",
    match: ["measure", "measured", "metrics", "metric", "results", "impact", "kpi", "kpis", "numbers", "success", "outcomes", "roi", "proof", "prove"],
    intents: ["measure the success", "measure success", "measurable", "impact"],
    answer:
      "Measured where I can: AI Code Components matched Figma with 100% accuracy, proved by visual regression, pixel-diff and token checks; samothraki.com has over 40,000 visitors a year; Deriv’s marketing site moved to Webflow in three months.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "ai-quality",
    topic: "skills",
    match: [
      "production ready",
      "production code",
      "production grade",
      "is it production",
      "quality",
      "tested",
      "how is it tested",
      "hallucinate",
      "hallucination",
      "hallucinations",
      "gets it wrong",
      "goes wrong",
      "mistakes",
      "reliable",
      "reliability",
      "trust", "ai hallucinate", "ai mistakes",
      "ai output", "ai slop", "slop",    "actually tested", "just generated", "make sure ai", "production ready code", "or just prototypes",
    ],
    intents: ["production ready", "production grade", "work in production", "actually work in production", "low quality", "ai generated code", "code quality", "tested code", "ship tested", "need a human", "still need a human", "human in the loop", "human review", "stop the ai", "inventing components", "invent components"],
    answer:
      "Yes: it shipped to production at Voy and became the method the firm built on. Every build is checked against Figma (visual regression, pixel-diff and token checks) and runs again until it passes; what needs a person goes to them for approval in Slack. Accessibility and performance rules are in every prompt.",
    links: [study("voy", "The case study: AI Code Components")],
  },
  {
    id: "site-ai",
    topic: "this site",
    match: ["did ai build", "ai build this", "built with ai", "made with ai", "claude build this", "who built this", "who made this", "who designed this", "made this site", "built this site", "ai to build", "who made you", "who built you", "who programmed you", "who coded this", "who coded you", "who wrote this", "did ai design", "ai design this", "designed by ai", "ai designed", "build this site", "this site yourself", "build it yourself"],
    intents: ["is this vibe", "is this just vibe", "vibe coding", "vibe coded", "is this ai generated", "built yourself", "something you built", "your own site", "or template", "build your own site", "who built this", "who built all this", "who made this", "who made this site", "who designed this", "who built this site", "build this terminal", "built this terminal", "made this terminal", "build the terminal", "built the terminal", "made the terminal", "terminal draggable", "make it draggable"],
    answer:
      "I did, the way I build everything now: I designed it, set the rules and directed Claude Code, which wrote the code, with tests checking contrast, keyboard use and layout on every change. The code is public: type github.",
    links: [study("tasos-portfolio", "The case study: this site")],
  },
  {
    id: "cv",
    topic: "roles",
    match: ["cv", "resume", "curriculum vitae", "your cv", "see your cv", "send your cv", "share your cv", "copy of", "a copy", "senior title", "most senior"],
    intents: ["pdf resume", "pdf cv", "a pdf", "pdf version"],
    answer: "Here’s my CV, newest role first. Type cv to read it here, with its PDF to download.",
    links: [cv],
  },
  {
    id: "links",
    topic: "this site",
    match: ["linkedin", "github", "social", "socials", "social media", "twitter", "instagram", "dribbble", "behance", "links", "profiles", "open source", "code public", "public repo"],
    intents: ["public code", "your github", "a github", "code samples", "source code", "repos"],
    answer: "LinkedIn, and this site’s code on GitHub. Type linkedin or github to open them.",
    links: [linkedin, ...(site.repoUrl ? [{ label: "This site’s code on GitHub", href: site.repoUrl }] : [])],
  },
  {
    id: "call",
    topic: "availability",
    match: ["book a call", "a call", "call", "phone call", "video call", "zoom", "google meet", "teams call", "meeting", "meet", "interview", "schedule", "calendly", "set up a call", "jump on a call", "phone you", "coffee chat", "grab a coffee", "virtual coffee", "quick chat", "a chat", "free for a", "free tomorrow", "free for an", "for an interview", "an interview"],
    intents: ["a quick chat", "quick chat", "a chat"],
    answer: "Happy to talk. Type message, say what it’s about and when suits you, and I’ll reply to set up a call.",
  },
  {
    id: "collaboration",
    topic: "process",
    match: [
      "collaborate",
      "collaboration",
      "how do you work with",
      "work with engineers",
      "work with developers",
      "work with designers",
      "engineers",
      "product managers",
      "product manager",
      "pm",
      "pms",
      "stakeholders",
      "feedback",
      "pushback",
      "push back",
      "cross functional",
      "teamwork", "code review", "code reviews", "pull request", "pull requests", "pair programming", "team player",    "remote team",
],
    intents: ["async", "asynchronously", "asynchronous", "distributed team", "distributed teams", "across time zones", "different time zones", "across timezones", "different timezones", "ways of working", "whatever the team uses", "work with them", "replace them", "already have designers", "work well with", "work alone", "prefer to work alone", "engineering teams"],
    answer:
      "Where the engineers work: in the code, on GitHub, so a design decision lands as a token or a component they use directly. At Voy, Linear and Slack were the queue and GitHub the memory, so product, design and engineering followed the same work.",
  },
  {
    id: "case-studies",
    topic: "work",
    match: ["case study", "case studies", "walk me through", "examples", "example of your work", "samples", "work samples", "code samples", "live sites", "live site", "see your work", "how many projects", "number of projects", "how many case studies", "one of the projects", "in the projects"],
    intents: ["presenting", "present case studies", "case studies would you"],
    answer:
      "Eight case studies, each on its own page: AI Code Components, the booking engine, samothraki.com, Eucalyptus, the design systems for Trainline and Zebra Technologies, alexandroupolis.com, and this site, tasos.outboxed.net. Type a name to open one, or work for the whole list.",
    links: [{ label: "The work", href: "/work/" }],
  },
  {
    id: "start",
    topic: "availability",
    match: ["notice period", "notice", "when can you start", "start date", "how soon", "earliest start", "available from", "when are you available", "when available", "can you start", "start within", "able to start", "start next", "how quickly can you start", "weeks notice", "week notice", "can start", "you can start", "end date"],
    intents: ["you could start", "start a contract", "weeks off", "for january", "in january", "notice period", "your notice", "could you start", "starting january", "starting february", "starting march", "starting april", "starting may", "starting june", "starting july", "starting august", "starting september", "starting october", "starting november", "starting december", "start in february", "start in march", "start in april", "start in may", "start in june", "start in september"],
    answer: "My role at Voy ran to December 2026. Type message with your dates, and I’ll confirm when I can start.",
  },
  {
    id: "personal",
    topic: "this site",
    match: [
      "hobbies",
      "hobby",
      "for fun",
      "what do you do for fun",
      "free time",
      "spare time",
      "married",
      "wife",
      "husband",
      "girlfriend",
      "boyfriend",
      "kids",
      "children",
      "family",
      "how old",
      "your age",
      "birthday",
      "religion",
      "religious",
      "politics",
      "political",
      "home address",
      "phone number",
      "your phone",
      "dating",
      // "star" alone is a slip for "start" (availability); a star sign is personal.
      "star sign",
      "starsign",
      "zodiac",
      "zodiac sign",
      "horoscope",
      "astrology",
      "your sign",
      "what sign are you", "football", "music", "favourite food", "favorite food", "food", "movies", "films", "favourite colour", "favorite color", "pets", "a dog", "a cat", "are you single",
      "disabilities", "disability", "health problems", "health issues", "medical condition", "illness", "smoke", "smoking", "drink", "drinking", "alcohol", "believe in god", "god", "date of birth", "dob", "born in", "when were you born"],
    intents: ["ethnic", "ethnicity", "ethnic background", "religion", "religious", "married", "girlfriend", "boyfriend", "wife", "husband", "home address", "phone number", "mobile number", "your age", "live exactly", "how old are you", "where exactly do you live", "your phone number", "your mobile", "do you have kids", "have kids", "kids", "children", "your partner", "which part of", "part of london", "where in london", "live in exactly", "sleep", "ever sleep", "cats or dogs", "brexit", "politics", "election"],
    answer: "I keep this terminal to my work, so that one’s for another time. Ask me about my projects, or type message.",
  },
  {
    id: "joke",
    topic: "this site",
    match: ["joke", "tell me a joke", "make me laugh", "something funny", "funny", "poem", "write a poem", "riddle", "bored", "i m bored", "entertain me", "css jokes", "any jokes", "know any jokes", "a joke", "knock knock"],
    answer: "The only jokes I know are about CSS, and they never centre properly. Ask me about my work instead.",
  },
  {
    id: "missed",
    topic: "this site",
    // The same for a complaint about the site, in a line of its own.
    line: new RegExp(`^${FAULTED}(?: [a-z]+){0,3}$`),
    match: [
      "not what i asked",
      "wrong answer",
      "not helpful",
      "unhelpful",
      "you didn t answer",
      "didn t answer",
      "doesn t answer",
      "answer the question",
      "just answer",
      "useless",
      "stupid",
      "dumb",
      "rubbish",
      "sucks",
      "wtf", "fuck", "fucking", "shit", "shut up", "screw you", "idiot", "piss off",    "stupid bot", "dumb bot", "useless bot", "boring", "lame", "cringe", "didn t get my", "didn t understand my", "didn t get the question", "not what i meant", "missed my question"],
    answer: "Sorry, that one missed: I only have answers written ahead of time. Type message and ask me directly, and I’ll reply myself.",
  },
  // The name the site shows, "Anastasios (Tasos) Koutsofavas" (src/content/site.ts): which one to use.
  {
    id: "name",
    topic: "roles",
    match: ["anastasios or tasos", "tasos or anastasios", "full name", "your full name", "short for", "real name", "anastasios"],
    answer: "My full name is Anastasios Koutsofavas; I go by Tasos, its short form.",
  },
  // A line in another language that no answer's phrases are clear about (src/lib/ask.ts): said plainly, with the way
  // to ask Tasos himself, who reads English and Greek (the languages answer).
  {
    id: "other-language",
    topic: "this site",
    match: ["ask in another language", "ask in other languages", "write in another language", "type in another language", "questions in another language", "ask in french", "ask in spanish", "ask in german", "ask in italian", "ask in portuguese", "ask in greek", "ask in dutch"],
    answer: "I read English here, and only a few words of other languages, like a hello or thanks. Ask me in English, or type message and write to me in English or Greek, and I’ll reply.",
  },
  // A line that follows on from the last one: the terminal keeps no thread between questions, so it says so.
  {
    id: "follow-up",
    topic: "this site",
    line: /^(?:(?:and|but|so|ok|okay|hmm) )?(?:why|why not|why so|how come|how so|how long|how long for|how long did it take(?: (?:him|you|tasos|them))?|which one|which ones|what about (?:it|that|this|them|him|the (?:first|second|third|last|other|next) ones?)|the (?:first|second|third|last|other|next) ones?|tell me more(?: about (?:it|that|this|them))?|more|more please|go on|and then|then what|what then|what next|elaborate|explain|explain that|explain more|like what|such as|before that|after that|and before|and after|since when|until when|when was that|where was that|what was that|really|seriously|are you sure|is that so|is that right|is that true)$|^(?:(?:ok|okay|cool|nice|great|right|interesting|hmm|and|but|so)(?: (?:and|but|so))? )?(?:what (?:was|were|is|s|about) )?the (?:outcome|outcomes|result|results|end result|hardest part|hard part|hardest bit|biggest challenge|main challenge|challenge|challenges|impact|lesson|lessons|learnings)$|^(?:ok |okay )?(?:and|but|so) why did you (?:leave|quit|go)$|^(?:ok|okay|cool|nice|great|and|so) (?:can|could|may) i see the code$/,
    match: [],
    intents: ["that team", "that one", "that project", "that role", "that job", "that company", "of those", "which of those", "any of those", "you listed", "you mentioned", "you just said", "you said", "i told you", "told you earlier", "i asked you", "a minute ago", "repeat that", "say that again", "another one", "one more", "the first one", "the second one", "the last one", "the third one", "was that", "you there for", "were you there", "which one was", "which one is the", "the output"],
    answer: "I don’t keep the thread between questions, so each one stands on its own. Ask me the whole question, for example: what did you do before Voy?",
  },
  {
    id: "what-can-i-ask",
    topic: "this site",
    line: /^(?:idk|i don t know|dunno|not sure|no idea|what now|now what|what do i do|where do i start|what is this|what s this|what is this place|what s this place|i m lost|lost)$/,
    match: ["what can i ask", "what should i ask", "what can you answer", "what do you know", "what can you tell me", "what questions", "how do i use", "what commands", "don t understand", "confused", "wtf is this", "what the hell is this", "what is this thing"],
    intents: ["what can i type", "can i type", "how do i print", "print a project", "not understand"],
    answer:
      "Anything about my work: my roles, my skills, the projects, how I work, or whether I’m available. Or type a project’s name to open it, and message to write to me.",
  },
  // "join", alone in the question log: someone who'd like to work together, told how to write.
  {
    id: "join",
    topic: "availability",
    match: ["join", "join us", "join you", "join your team", "join our team", "join the team", "work for us", "work with us", "work together", "days a week", "fractional", "next steps", "next step"],
    intents: ["work for us", "work with us", "join us", "join our team", "join the team", "join your team", "white label", "with agencies", "work with agencies"],
    answer:
      "Happy to talk about working together: I’m open to Staff Design Engineer roles, and to project or contract work through Outboxed. Type message, tell me about the role or the project, and I’ll reply.",
    links: [linkedin],
  },
  {
    id: "availability",
    topic: "availability",
    match: ["where do you live", "remotely", "work remote", "work from home", "wfh", "available", "availability", "open to work", "hiring", "hire", "contract", "freelance", "freelancing", "freelancer", "roles", "job", "staff", "full time", "remote", "hybrid", "start", "based", "location", "where are you based", "are you busy", "how busy are you", "looking for a design engineer", "looking for a designer", "looking for a developer", "you in london", "live in london", "based in london", "looking for work", "looking for a role", "job hunting", "the office", "in the office", "on site", "onsite", "are you free", "take on a project", "take on projects", "take on new", "capacity", "bandwidth", "willing to travel", "travel to", "travel for", "permanent", "permanent role", "perm", "looking for someone", "to our office", "come to the office", "actively looking", "are you looking", "you looking", "looking right now", "outside the uk", "abroad", "international clients", "clients outside"],
    intents: ["on site", "onsite", "the office", "our office", "an office", "office days", "in office", "into office", "london office", "permanent role", "going in house", "in house again", "in house role", "after voy", "next for you", "a mission", "mission of", "freelance mission", "long term role", "a long term role", "short gigs", "prefer short gigs", "long term or short"],
    answer:
      "Yes: open to Staff Design Engineer roles, and to project or contract work through Outboxed. UK based: on-site, hybrid or remote. Type message and I'll reply.",
    links: [linkedin],
  },
  {
    id: "rates",
    topic: "availability",
    match: ["rate", "rates", "day rate", "salary", "price", "pricing", "cost", "fee", "fees", "charge", "budget", "how much for", "how much would", "how much is", "quote", "a quote", "an estimate", "rough estimate", "cheaper to", "cheaper than", "cheapest", "website cost", "site cost", "would it cost", "lowest salary", "salary expectations", "expected salary"],
    intents: ["paid", "salary", "salaries", "day rate", "daily rate", "hourly rate", "charge", "charges", "cost", "costs", "price", "prices", "pricing", "fee", "fees", "expensive", "cheap", "cheaper", "cheapest", "affordable", "budget", "equity", "compensation", "per day", "per hour", "hourly", "how much for", "how much is it", "a quote", "an estimate", "how much would it", "how much would that", "how much will it", "how much will that", "how much is that", "how much you take", "how much do you take", "how much do you want", "how much do you ask", "roughly how much", "how much roughly", "how much to hire", "how much to build", "your rate", "your rates", "what rate", "what rates", "rate card", "rate per", "rate for", "rates for", "the rate", "market rate", "get a quote", "quote for", "pay you", "paid you", "pays you", "pay me", "the pay", "your pay", "pay rate", "pay range", "pay band", "pay expectations", "what pay", "how much pay", "earning", "earn", "discount", "discounts", "right range", "the right range", "per hr", "salary range", "thousand pounds", "few thousand", "a few thousand", "pay in euros", "paid in euros", "pay in dollars", "paid in dollars", "pay in pounds"],
    said: /[£$€]\s?\d|\b\d{2,3}\s?k\b(?!\s*(?:users|visitors|people|views|downloads|followers|lines|members|subscribers|customers|requests|rows|words|employees|staff))|\b\d+(?:[.,]\d+)?\s?(?:gbp|eur|euros?|usd|dollars?|pounds?|quid)\b/i,
    answer: "That depends on the work, so I'd rather talk about it directly. Type message, tell me about the project or the role, and I'll come back to you.",
    links: [linkedin],
  },
  // The owner, asked for these facts: "fix". So the window answers none of them itself: each says it's his to
  // answer and offers to send him the question as the message.
  {
    id: "right-to-work",
    topic: "availability",
    match: [
      "right to work", "work permit", "visa", "sponsorship", "sponsor", "eligible to work", "settled status", "work authorisation", "work authorization", "citizenship",
      // Asked as availability ("available to work without sponsorship?"), these outweigh its one word, so the
      // question is handed over rather than answered with availability's "Yes".
      "without sponsorship", "work without sponsorship", "sponsoring", "need sponsoring",
      "can you work in the uk", "allowed to work in the uk", "legally work", "work legally",
      "citizen", "uk citizen", "british citizen", "eu citizen", "passport", "uk passport", "british passport",
      "ilr", "indefinite leave", "leave to remain", "immigration", "nationality",
    ],
    answer: "That’s one I answer myself, not here. Send me the question, and I’ll reply.",
    handover: true,
  },
  {
    id: "ir35",
    topic: "availability",
    match: ["ir35", "ir 35", "inside ir35", "outside ir35", "limited company", "ltd company", "umbrella company"],
    answer: "That depends on the contract, so I answer it myself. Send me the question with the role’s details, and I’ll reply.",
    handover: true,
  },
  {
    id: "references",
    topic: "availability",
    match: ["references", "referees", "reference", "someone you worked with", "people you worked with", "someone you have worked with", "testimonials", "testimonial", "recommendations", "worked with you"],
    intents: ["references", "reference", "referees", "referee", "testimonials", "testimonial", "old manager", "former manager", "your manager"],
    answer: "That’s one I answer myself, not here. Send me the question, and I’ll reply.",
    handover: true,
  },
  // What only Tasos can answer, from why a role ended to a driving licence: each says so and offers to send him the
  // question, claiming nothing (after the right to work, IR35 and references).
  {
    id: "own-answer",
    topic: "availability",
    match: [
      "why did you leave", "why leave", "why are you leaving", "why did you quit", "short contracts", "gap in your cv", "career gap", "gaps",
      "weakness", "weaknesses", "biggest weakness", "biggest mistake", "hardest project", "hardest", "biggest challenge", "challenge", "challenges", "failed", "failure", "failures",
      "hosting", "host my site", "maintenance", "website maintenance", "nda", "non disclosure",
      "take home", "take home test", "technical test", "test task", "interviewing elsewhere", "other offers", "other interviews", "counter offer", "counteroffer",
      "security clearance", "clearance", "sc clearance", "dbs", "background check", "driving licence", "driving license", "drivers license",
      "see yourself", "in five years", "in 5 years", "why do you want to work", "why this role", "why this job", "why us", "why our company", "about our company", "you know about our", "weekends", "work weekends", "evenings", "overtime",
      "sued", "lawsuit", "legal dispute", "dispute", "disputes", "criminal", "criminal record", "conviction", "convictions", "convicted", "intellectual property", "who owns the ip", "owns the ip", "own the ip", "ip rights", "moral rights", "msa", "garden leave", "the clause", "a clause", "clause in", "this clause", "bank details", "bank account", "invoice", "invoices", "invoicing", "payment terms", "your contract", "signed contract", "any advice", "advice for", "any tips", "tips for", "starting out", "replace designers", "replace developers", "ai replace", "ic or manager", "individual contributor or",
      "reason you left", "why you left", "reason for leaving", "why leaving",
      "legal issues", "legal action",
"non technical", "slot into", "existing design team"],
    intents: ["non compete", "noncompete", "non competes", "liability", "liable", "indemnity", "intellectual property", "who owns", "owns the ip", "ip rights", "sow", "statement of work", "contract terms", "terms and conditions", "termination", "clause", "clauses", "payroll", "national insurance", "ni number", "vat", "invoice", "invoices", "invoicing", "bank details", "nda", "ndas", "non disclosure", "buy", "purchase", "license", "licence", "licensing", "job hopper", "job hopping", "stints", "disagree", "disagreement", "disagreements", "conflict", "conflicts", "relocate", "relocating", "relocation", "part time", "intern with", "internship with", "east coast", "us hours", "fork", "why do you want to work", "why did you leave", "why are you leaving", "why you left", "reason for leaving", "indemnity insurance", "liability insurance", "professional insurance", "insurance cover", "are you insured", "carry insurance", "share your profile", "short contracts", "gigs", "let go", "laid off", "made redundant", "fired", "contract end", "contract just end", "something small", "trial week", "paid trial", "trial", "probation", "fractional", "hq", "overlap", "eastern time", "pacific time", "interns", "take interns", "mentor me", "deposit", "upfront", "up front", "half upfront", "a gap", "gap between", "gap in", "employer of record", "independent contractor", "commercially", "commercial use", "can we buy", "buy it", "something similar", "did something similar", "copy your", "copy this", "steal your", "head of design role", "only 6 months", "only six months", "only a few months", "what happened between", "cv in italian", "cv in french", "cv in german", "cv in spanish", "cv in greek", "cv in portuguese", "cv in dutch", "cv in polish", "cv in another language", "cv translated", "translated cv", "an ic or", "stay an ic", "move into management", "into management", "use this site as", "use your site as", "use your code", "copy your site", "copy this site", "internship", "internships", "intern under", "internship under", "my portfolio like", "make my portfolio", "good career", "a good career", "career advice", "travel for workshops", "travel to our", "agency side roles", "agency side or", "only in house", "or only in house", "can you train", "could you train", "would you train", "train our designers", "train our team", "train our developers", "train our devs", "train our engineers", "teach our designers", "teach our team", "assigns all ip", "all ip", "ip clause", "intellectual property", "ip to us"],
    answer: "That’s one I’d rather answer myself than from a note written ahead of time. Send me the question, and I’ll reply.",
    handover: true,
  },
  {
    id: "recruiter",
    topic: "availability",
    match: ["recruiter", "a recruiter", "recruiting", "recruitment", "headhunter", "head hunter", "talent acquisition", "talent partner", "hiring manager", "we re hiring", "we are hiring", "role for you", "role you might", "a role for", "opportunity", "opportunities", "vacancy", "job description", "a job description", "jd", "send you a role", "send you the role"],
    intents: ["recruiter", "recruiters", "recruiting", "recruitment", "headhunter", "head hunter", "talent acquisition", "talent partner", "put you forward", "hiring for", "i m hiring", "we re hiring", "we are hiring", "screening candidates", "screening"],
    answer:
      "Good to meet you. I’m open to Staff Design Engineer roles, UK based: on-site, hybrid or remote. Type message with the role and the team, and I’ll reply; my CV is here too, with a PDF to download.",
    links: [cv, linkedin],
  },
  {
    id: "timeline",
    topic: "availability",
    match: ["how long would", "how long will", "how long does it take", "turnaround", "turn around", "timeline", "timelines", "timescale", "timescales", "time frame", "timeframe", "deadline", "deadlines", "how fast can you", "how quickly", "lead time", "delivery time", "how long does", "doable", "mvp", "realistic timeline", "by when"],
    intents: ["estimate", "how long to build", "how long to", "how long will", "how long would", "how long does it take", "how long for a", "how long for the", "page site", "page website"],
    answer:
      "It depends on the size: Deriv’s marketing site moved from custom code to Webflow in three months, on a token-based design system. Type message with the scope and your date, and I’ll tell you what’s realistic.",
  },
  {
    id: "education",
    topic: "roles",
    match: ["education", "degree", "university", "studied", "study", "lincoln", "montfort", "masters", "qualification", "certification", "certified", "webflow way", "the webflow way"],
    answer:
      "MA Art & Design (Typography), University of Lincoln, 2004. BA Graphic Design, De Montfort University, 2001. Webflow Expert and Professional Partner since 2017, and The Webflow Way, 2025.",
    links: [cv],
  },
  {
    id: "languages",
    topic: "roles",
    match: ["languages", "speak", "greek", "english", "bilingual"],
    answer: "English, at full professional level, and Greek, my first language. samothraki.com and alexandroupolis.com are both bilingual.",
  },
  {
    id: "from",
    topic: "roles",
    match: ["where are you from", "where r u from", "where you from", "where u from", "originally from", "are you greek", "grow up", "grew up", "hometown", "home town", "home country", "born", "based in greece", "live in greece", "living in greece", "are you in the uk", "based in the uk"],
    intents: ["which city", "what city", "in london or", "or in greece", "london or greece", "greece or london", "are you in greece", "live in greece", "based in greece"],
    answer: "Greek is my first language, and I worked in Greece from 2005 to 2014, in graphic, web and brand design, before founding Outboxed. Today I’m UK based.",
    links: [cv],
  },
  {
    id: "awards",
    topic: "roles",
    match: ["awards", "award", "awwwards", "recognition", "awarded", "most awarded", "award winning", "prize", "prizes", "accolades"],
    intents: ["win any", "awards"],
    answer: "An Awwwards Honorable Mention, and Site of the Day on CSS galleries, from the studio's earlier web work.",
    links: [cv],
  },
  // The site's details come before the site in general, so a tie goes to the detail asked about: "what font does
  // this site use?" is the type's answer.
  {
    id: "site-type",
    topic: "this site",
    match: ["what font", "which font", "font is this", "this font", "the font", "typeface", "what typeface", "jetbrains", "jetbrains mono", "same size", "font size", "one size", "monospace", "mono font", "favourite font", "favorite font"],
    answer: `JetBrains Mono, self-hosted, for every word on the pages, in one size: ${tokens.type.body.size}/${tokens.type.body.line}px, from the list to the CV. A page’s title is its double, ${tokens.type.display[0].size}/${tokens.type.display[0].line}px, as a terminal draws big letters, and headings are told apart by their prompt, weight and colour, never by size. This window keeps its own size, in SF Mono where Safari has it, as Terminal does.`,
    links: [styleGuide],
  },
  {
    id: "site-colour",
    topic: "this site",
    match: ["colour", "colours", "color", "colors", "palette", "colour palette", "color palette", "colour scheme", "color scheme", "cyan", "why cyan", "brand colours", "brand colors", "what colours", "what colors", "what colour", "what color", "the cyan", "cyan on white"],
    intents: ["colours pass", "colors pass", "colours pass", "colors pass", "colours actually pass", "colors actually pass", "colours pass contrast", "colors pass contrast"],
    answer:
      "Black and white, and one action colour, cyan. Highlighting is the colour of the letters, never a block, and each kind of work has one of Claude Code’s colours, always written out, so colour is never the only sign. Every text colour in the design tokens passes WCAG AA on its ground, in light and in dark.",
    links: [styleGuide],
  },
  {
    id: "dark-mode",
    topic: "this site",
    match: ["dark mode", "light mode", "night mode", "dark theme", "light theme", "darkmode", "dark", "moon", "the moon", "circle", "the circle", "half circle", "switch mode", "change mode", "light dark", "dark light", "light and dark", "dark toggle", "mode toggle"],
    intents: ["high contrast option", "contrast option", "high contrast mode", "contrast mode"],
    answer:
      "The site starts light. The moon in the title bar turns the whole site dark, the work included, and your choice is kept for your next visit. The circle in the Terminal’s bar turns only the Terminal: full, it agrees with the site; half, it takes the other mode.",
    links: [styleGuide],
  },
  {
    id: "lights",
    topic: "this site",
    match: ["traffic lights", "the lights", "lights", "red yellow and green", "dots", "red dot", "yellow dot", "green dot", "red button", "green button", "yellow button", "close this", "close the window", "close the terminal", "close window", "minimise", "minimize", "full screen", "fullscreen", "maximise", "maximize", "move the window", "resize", "make it bigger", "make it smaller", "window bigger", "terminal bigger", "window smaller", "terminal smaller", "terminal is too small", "window is too small", "terminal is too big", "window is too big", "too small on", "too big on", "too small to read", "drag", "drag this window", "drag the window", "move this window"],
    answer:
      "The Terminal’s lights work as a Mac’s do: red closes the window into a tab at the bottom of the screen, which opens it again; yellow folds it up to its title bar; green fills the screen, and green again, or Esc, puts it back. On a wider screen, drag its title bar to move it, and any edge or corner to resize it. The lights in the site’s own title bar are outlines: they close nothing.",
  },
  {
    id: "portrait",
    topic: "this site",
    match: ["portrait", "your portrait", "your face", "the picture", "picture", "made of words", "made of text", "ascii art", "ascii portrait", "word portrait", "your photo", "photo of you", "portrait made", "portrait drawn", "how many words", "words in it", "words in the portrait", "the face", "face with words", "what words", "which words", "letters change", "move my mouse"],
    intents: ["words change", "hover", "portrait ai", "my own words", "own words instead"],
    answer:
      "It’s drawn with words from my profile, my name and my headline among them. It decodes in, glitches quietly, and under the pointer lights the words around it in the site’s colours. The tool that draws it is a free skill for Claude: type word ascii.",
    links: [wordAscii],
  },
  {
    id: "privacy",
    topic: "this site",
    match: ["cookies", "cookie", "tracking", "track me", "tracking me", "analytics", "logged", "is this logged", "logging", "privacy", "gdpr", "my data", "personal data", "data protection", "do you store", "spying", "spy", "gdpr compliant", "use cookies", "do with my data"],
    intents: ["cookies", "cookie", "track me", "gdpr", "my data", "personal data", "data protection", "do you store", "remember what i", "remember me", "what people type", "who reads", "read my messages", "messages go", "my messages", "logged", "is this logged", "spying", "tracking me", "any tracking", "tracking cookies", "do you remember me", "remember my", "learn from me", "learn from what i", "learn from my", "learn from visitors", "learn from questions", "what i type", "saving what", "if i refresh", "my chat", "what data", "keep about me", "my questions", "sent somewhere", "i type", "my ip", "my location", "confidential", "safe to type", "read these", "reads these", "read what i", "reads what i", "learn from the", "learn from these", "learn from things", "things i write", "things i am writing", "what i write", "what i am writing", "which data", "which datas", "datas", "data about me", "keeping about", "data you keep", "collect my", "collect data", "collecting my", "collecting data", "my information", "my informations", "my info", "site safe", "site is safe", "is it safe", "safe to use"],
    answer:
      "This site sets no cookies of its own and runs no analytics. Your light and dark choices, the site’s and the Terminal’s, are kept in your own browser, and for your visit, so are the Terminal’s conversation and window. Questions are kept to improve the answers, never who asked.",
  },
  {
    id: "site-build",
    topic: "this site",
    match: ["when was this", "when was it built", "when was it made", "when did you build", "when did you make", "take to build this", "how long did this take", "how many tests", "test first", "test driven", "tdd", "take to make", "to make this site"],
    answer:
      "In December 2026, test-first: a test that fails, then the code that makes it pass. Over 900 tests run before every upload, and if one fails, nothing goes live.",
    links: [study("tasos-portfolio", "The case study: this site")],
  },
  {
    id: "site",
    topic: "this site",
    match: ["this site", "this website", "site built", "site made", "how was this made", "how was this built", "how was it made", "how was it built", "built this", "portfolio", "source code", "repo", "github", "terminal look", "readme", "it built with", "it made with", "site built with", "look like claude code", "looks like claude code", "look like a terminal", "looks like a terminal", "why does it look like", "inspired the terminal", "inspired this site", "terminal concept", "why a terminal", "why the terminal", "was it made in", "was it built in", "is it built in", "is it made in", "was this made in", "was this built in", "is this built in", "is this made in", "static site", "static", "like a terminal"],
    intents: ["is this next", "this next js", "like claude code", "looks exactly like", "this terminal made", "how was this terminal", "or framer", "framer for this", "webflow for this", "tasos outboxed net", "you outboxed net", "load so fast", "loads so fast", "loads fast", "framework did you use", "framework is this", "framework is this site"],
    answer:
      "This site is Next.js and TypeScript, exported as static pages. Every value comes from one tokens file, so the same design can feed other frameworks. Its look is a Terminal window with Claude Code inside, in light and dark, and its tests check contrast, keyboard use and layout on every build.",
    links: [{ label: "The design system", href: "/design-system/" }, study("tasos-portfolio", "The case study: this site")],
  },
  {
    id: "roles",
    topic: "roles",
    match: ["experience", "career", "worked", "companies", "clients", "background", "jobs", "employers", "who have you worked"],
    // A company the terminal has no answer for: the roles say where I have worked.
    otherwise: /\b(?:did|have|had) you (?:ever )?(?:work|worked|working)(?: (?:at|for|with|in|on)\b|$)/,
    answer:
      "Most recently Voy, Eucalyptus, Deriv and XBTO; before that design systems for Trainline and Zebra Technologies, and Webflow leads for Builder.ai and HeliosX. Since 2014 I have run my own studio, Outboxed, and since 2025 samothraki.com. Earlier, from 2002, web, brand and type design.",
    links: [cv],
  },
  {
    id: "services",
    topic: "work",
    match: ["website", "my website", "build my", "my project", "services", "what can you do", "help me", "redesign", "migrate", "migration", "off webflow", "my site", "build me", "my startup", "my business", "my company", "code for me", "write code", "project for you", "have a project", "for agencies", "agency work", "white label work", "subcontract", "subcontracting", "sub contract", "overflow", "overflow work"],
    intents: ["help us", "build us", "build our", "audit", "an audit", "audit it", "outgrow", "if we outgrow", "set up something", "something like", "for our team", "build something like", "kind of thing you", "you take on", "turn it into", "subcontract work", "take subcontract"],
    answer:
      "Through Outboxed I take on projects: websites and products designed and built AI-first, design systems from tokens to components, moves from Webflow to Astro or Next.js, and accessibility and performance audits. Type message and tell me about it.",
    links: [{ label: "outboxed.net", href: "https://outboxed.net/" }],
  },
  {
    id: "skills",
    topic: "skills",
    match: ["skills", "skill", "strengths", "what are you good at", "what you re good at", "best at", "expertise", "specialise", "specialize"],
    answer:
      "Design engineering (product and interface design, TypeScript, React, Next.js, Astro), design systems (Figma variables, tokens, atomic components, documentation), AI and agentic workflows (Claude, Claude Code, MCP, agent pipelines), and quality: accessibility, performance and tests. Ask about any of them.",
    links: [cv],
  },
  {
    id: "about",
    topic: "roles",
    match: ["who are you", "about you", "about yourself", "introduce", "tasos", "what do you do", "bio", "summary", "your name", "job title", "your title", "who is this", "who s this", "for a living"],
    intents: ["kind of work", "what work do you do", "what kind of work"],
    answer:
      "I'm Tasos, an AI-first Design Engineer: I design and write the code. Design systems for Trainline, Zebra Technologies and Eucalyptus; at Voy, AI Code Components, a pipeline from a Figma link to tested components; and samothraki.com, booking engine included.",
    links: [cv],
  },
  // Small talk last: on a tie the real question wins ("hi, are you available?" is about availability).
  // London's weather: the terminal answers it live on the site (src/lib/weather.ts). This answer is for when it can't.
  {
    id: "weather",
    topic: "this site",
    match: ["weather", "forecast", "is it raining", "raining", "rain", "will it rain", "umbrella", "the temperature", "temperature in london", "how cold", "how warm", "how hot is it", "sunny", "wttr", "the sky in", "sky in the title", "sky change"],
    answer: "I can’t see the London sky from here right now. Try again in a minute, or ask me about my work.",
  },
  // The time and the date: the terminal reads the UK's clock when it answers (src/lib/window-title.ts). This written
  // answer is for where it can't.
  {
    id: "time",
    topic: "this site",
    match: ["what time", "time is it", "what s the time", "what s the date", "date today", "today s date", "what date", "what day is it", "what timezone", "your timezone", "time zone", "local time", "london time", "uk time", "window show london", "why london", "timezone", "which timezone", "say london", "says london", "show london", "titlebar"],
    intents: ["say good evening", "says good evening", "say good morning", "says good morning", "say good afternoon", "says good afternoon", "it s morning", "it s evening", "where i am", "my time zone", "my timezone"],
    line: /^(?:date|time|now|clock|the time|the date|today|date time|timezone|time zone)$/,
    answer: "I keep UK time: ask me about my work while you’re here.",
  },
  {
    id: "how-are-you",
    topic: "this site",
    // "How are you" in Greek, alone ("τι κάνεις;").
    typed: /^(?:τι κανεις|τι κανετε|πως εισαι|πως εισαστε|πως πας)[\s!.;,·]*$/,
    match: ["how are you", "how r u", "how are u", "how is it going", "how s it going", "hows it going", "how are things", "what s up", "whats up", "sup", "what s new"],
    answer: "Very well, thanks for asking. What would you like to know about my work?",
  },
  {
    id: "doing",
    topic: "this site",
    match: ["what are you doing", "what are you up to", "what you doing", "what r u doing", "what are u doing", "wyd", "whatcha doing"],
    answer: "Right now, answering you. Otherwise, designing and building, AI-first: ask me about my latest role, or type work for the projects.",
  },
  // Replies to the nudge's "How's your day going?" (src/content/suggestions.ts), chosen or typed.
  {
    id: "day-good",
    topic: "this site",
    match: [],
    line: day(
      "(?:pretty |very |really |quite |all )?(?:good|great|fine|alright|not bad|not too bad)|(?:very|really|pretty|quite) well",
      "(?:pretty |quite )?(?:ok|okay)|well",
    ),
    answer: "Glad to hear it, and mine’s going well too. Let’s keep it that way: type work for the projects, or ask me anything about how I work.",
  },
  {
    id: "day-busy",
    topic: "this site",
    match: [],
    line: day(
      "(?:very |so |pretty |really |quite |super )?(?:busy|hectic|swamped|tired|stressed|manic)|(?:a )?(?:long|crazy|busy|hard|tough|rough|hectic) (?:day|one)",
    ),
    answer: "Then I’ll keep it short: work shows the projects, cv the CV, and message writes to me.",
  },
  {
    id: "day-browsing",
    topic: "this site",
    match: [],
    line: day("(?:just )?(?:looking|browsing|curious|visiting|having a look|looking around|passing through)"),
    answer: "Look around as long as you like: work shows the projects, and I’m here if a question comes up.",
  },
  {
    id: "day-bad",
    topic: "this site",
    match: [],
    line: day("(?:not (?:so |too |very )?(?:good|great)|bad|meh|awful|terrible|rubbish|could be better|been better|not my day|(?:pretty |so |really |very )?(?:rough|tough|exhausting|stressful)|(?:kinda |kind of |sort of |really |so )?(?:sucks|sucked))"),
    answer: "Sorry to hear that. Maybe a joke helps: the only ones I know are about CSS, and they never centre properly.",
  },
  // A nod, a laugh, a welcome typed back: whole lines, so the same words inside a question still ask it.
  {
    id: "nod",
    topic: "this site",
    match: [],
    line: /^(?:ok|okay|okey|okie|oki|k|kk|yes|yeah|yep|yup|yea|ya|y|no|nope|nah|n|sure|right|ok then|okay then|it s ok|its ok|i see|got it|gotcha|understood|noted|hm+|m{2,}|uh|um+|erm|test|testing|test test|testing testing|testing 1 2 3|testing 123|maybe|whatever|nothing|never mind|nevermind|nvm|fair enough)$/,
    answer: "Got it. Ask me anything about my work, or type work for the projects.",
  },
  {
    id: "laugh",
    topic: "this site",
    match: [],
    intents: ["that joke was", "joke was", "joke was terrible", "bad joke"],
    line: /^(?:lo+l|lol(?:ol)+|lmao+|lmfao|rofl|haha(?:ha)*|ha ha(?: ha)*|hah|hehe+|hihi|ahah(?:ah)*|jaja(?:ja)*|xd)$/,
    answer: "Glad something here’s funny. For more, type joke; for the serious part, type work.",
  },
  {
    // The window's welcomes (src/tokens/tokens.ts), typed back; "sudo make tea" and "hello, world" have their own.
    id: "welcome",
    topic: "this site",
    match: ["come on in", "pull up a chair", "glad you came", "it compiles", "mind the gap", "window title", "window s title", "greeting me", "greets me", "title greeting", "messages at the top", "message at the top"],
    answer: "That’s the window’s welcome, a new one every visit. Now you’re in: type work for the projects, or ask me anything about my work.",
  },
  {
    id: "compliment",
    topic: "this site",
    // The site, the work or the Terminal praised, in a line of its own: with a question after it, the question wins.
    line: new RegExp(`^${PRAISED}(?: [a-z]+){0,3}$`),
    match: [
      "nice site",
      "great site",
      "cool site",
      "love the site",
      "love this site",
      "love the terminal",
      "love this",
      "great work",
      "nice work",
      "great portfolio",
      "nice portfolio",
      "beautiful",
      "impressive",
      "well done",
      "love it", "amazing", "brilliant", "stunning", "awesome work", "amazing work", "great design", "nice design", "love the design", "wow",    "nice",
    ],
    intents: ["actually funny", "you re funny", "beautiful this site", "beautiful this website", "beautiful this page", "beautiful this portfolio", "site beautiful", "site very beautiful", "website beautiful", "page beautiful"],
    answer: "Thank you! It’s built the way I build everything: tokens first, tested on every change. Type github to see the code.",
  },
  {
    id: "thanks",
    topic: "this site",
    typed: /^ευχαριστω(?: πολυ)?[\s!.]*$/,
    match: ["thanks", "thank you", "thx", "ty", "cheers", "much appreciated", "cool", "great", "awesome", "perfect", "merci", "danke", "gracias", "grazie", "efharisto", "efcharisto", "thank u", "tysm"],
    answer: "You’re welcome. Anything else? Type message if you’d like to talk.",
  },
  {
    id: "bye",
    topic: "this site",
    // "See you" alone or with when, never in a sentence ("I see you worked at Trainline").
    line: /^(?:(?:ok|okay|alright|right|cool|great|thanks|thank you) )?see (?:you|ya)(?: (?:later|soon|around|tomorrow|then|next time|all))?(?: tasos)?$/,
    match: ["bye", "goodbye", "good bye", "see you later", "see you soon", "see you around", "see you tomorrow", "later", "ciao", "exit", "quit", "logout", "log out", "good night", "goodnight", "night night", "cya", "ttyl", "farewell", "gnight",
      // Courtesies that close one, as a goodbye does.
      "bye for now", "nice chatting", "nice talking", "good chatting", "talk soon", "talk later", "speak soon", "have a good day", "have a nice day", "have a great day", "have a lovely day", "have a good one", "have a good evening", "have a nice evening", "have a great evening", "have a lovely evening", "have a good weekend", "have a nice weekend", "have a great weekend", "have a lovely weekend", "enjoy your day", "enjoy your evening", "enjoy your weekend"],
    answer: "Bye for now. The window stays here: close it with the red light, or type message to keep in touch.",
  },
  {
    id: "off-topic",
    topic: "this site",
    match: ["capital of", "president", "prime minister", "recipe", "recipes", "translate", "translation", "to spanish", "to french", "homework", "quantum", "physics", "chemistry", "world cup", "the news", "news today", "bitcoin", "bitcoin price", "stock price", "share price", "lottery", "essay", "football score", "price right now", "price today", "crypto price", "python script that", "restaurant", "restaurants"],
    intents: ["stock price", "share price", "price right now", "price today", "crypto price", "bitcoin price", "price of bitcoin", "bitcoin worth", "score today", "pubs", "pub", "place to eat", "square root", "wifi", "population", "how do you say", "how far away", "difference between a design system", "design system and a component library", "design system vs component library", "design system vs a component library", "component library and a design system"],
    // The weather somewhere else ("weather in paris"), not the title bar's ("is the weather in the title bar real?"); or
    // the world's best of something, with nothing of him or this site in it ("what's the best programming language?").
    said: /\bweather (?:in|at|for) (?!london\b|the\b|this\b|my\b|your\b|our\b)[a-z]|^(?!.*\b(?:you|your|u|ur|tasos|his|he|him|site|terminal|portfolio)\b)(?:what(?:'|’)?s|what is|which is) the (?:best|worst|fastest|tallest|richest)\b/i,
    // Sums, a phrase to translate into a language, an amount to convert, an equation to solve: "translate my figma
    // designs into react" and "convert my figma file to code" are questions about the work.
    line: /^(?:(?:what s|what is|whats|calculate|solve) )?\d+(?: (?:plus|minus|times|x|by|divided by|over|and))? \d+$|^\d+$|^translate .+ (?:in|into|to) (?:english|french|spanish|german|italian|portuguese|japanese|chinese|mandarin|korean|arabic|russian|greek|dutch|turkish|hindi|polish|swedish|latin)(?: please)?$|^convert (?:\d+ )*\d+ ?[a-z]+ (?:in|into|to) [a-z]+$|^solve\b.*\d/,
    answer: "That’s outside what I wrote answers for: this terminal only knows my work. Ask me about my roles, my skills or the projects.",
  },
  // Greek, my first language: its hello, typed in Greek or in Latin letters, gets one back.
  {
    id: "hello-greek",
    topic: "this site",
    match: [],
    // A Greek hello, and "how are you" after it ("γεια σου, τι κάνεις;").
    typed: /^(?:(?:γεια|γεια σου|γεια σας|γεια χαρα|καλημερα|καλησπερα|χαιρετε|χαιρετω)(?: σου| σας)?(?: τασο)?(?:[\s!.,·]+(?:τι κανεις|τι κανετε|πως εισαι|πως εισαστε|πως πας))?)[\s!.;,·]*$/,
    // A Greek hello in Latin letters, and "how are you" after it or alone.
    line: /^(?:(?:(?:yia|gia|geia|yeia|ya) ?(?:sou|sas)|yassou|yasou|kalimera|kalispera)(?: taso| tasos)?(?: ti (?:kaneis|kanis|kanete|nea|ginetai))?|ti (?:kaneis|kanis|kanete|nea|ginetai))$/,
    answer: "Yia sou! Greek is my first language, but this terminal answers in English. Ask me anything about my work: my roles, my skills, the projects or how I work.",
  },
  {
    id: "hello",
    topic: "this site",
    match: ["hi", "hello", "hey", "hiya", "howdy", "yo", "good morning", "good afternoon", "good evening", "greetings", "hi there", "hello there", "hola", "bonjour", "hallo", "salut", "hej", "ola", "namaste", "hi tasos", "hey tasos", "hello tasos", "hiya tasos", "yo tasos", "morning tasos",
      // Courtesies that open a message, as a hello does.
      "nice to meet you", "pleased to meet you", "good to meet you", "nice meeting you", "hope you re having", "hope you are having", "hope you re well", "hope you are well", "hope all is well", "hope you re doing well", "hope you are doing well", "hope this finds you well", "greetings from"],
    answer:
      "Hello! Ask me anything about my work: my roles, my skills, the projects, how I work, or whether I’m available. Type a project’s name to open it, or message to write to me.",
  },
];

/**
 * The roles in the CV's order, latest first, by the names their answers know. "What did you do before Voy?" asks
 * about the role before Voy, Eucalyptus: each role's intents ask what came before the next role (BEFORE), so it
 * outranks the earlier roles' "did you do before", which is right only before Outboxed. A tool used before a role
 * ("did you use claude before voy?") is still a question about the tool.
 */
export const TIMELINE: [id: string, names: string[]][] = [
  ["role-voy", ["voy"]],
  ["role-eucalyptus", ["eucalyptus"]],
  ["work-samothraki", ["samothraki", "samothraki com"]],
  ["role-deriv", ["deriv"]],
  ["role-xbto", ["xbto"]],
  ["role-oneworld", ["one world", "one world gtm", "gtm"]],
  ["role-zebra", ["zebra", "zebra technologies"]],
  ["role-trainline", ["trainline"]],
  ["role-heliosx", ["heliosx", "medexpress", "dermatica"]],
  ["role-builder", ["builder", "builder ai"]],
  ["role-playfields", ["playfields", "play fields"]],
  ["role-outboxed", ["outboxed"]],
  ["role-earlier", []],
];
/** The words that ask what came before a role: "what did you do before", "your job before", "and before". */
const BEFORE = ["do", "did", "doing", "done", "job", "role", "position", "work", "worked", "working", "came", "were you", "you were", "was", "and", "right", "just"];
/** Other ways to say before one ("before of trainline", "prior to zebra", "before joining voy") and after one. */
const PRIOR = ["before of", "before at", "before in", "prior to", "previous to", "before joining", "before you joined", "before working at", "before going to"];
const NEXT = ["after leaving", "after you left", "after working at", "after your time at", "following"];
// And after one, the next role: "and after zebra?" is One World.
TIMELINE.forEach(([id], i) => {
  const entry = knowledge.find((e) => e.id === id);
  if (!entry) throw new Error(`no written answer ${id}`);
  const later = i ? TIMELINE[i - 1][1] : [];
  const earlier = TIMELINE[i + 1]?.[1] ?? [];
  entry.intents = [
    ...(entry.intents ?? []),
    ...later.flatMap((n) => [...BEFORE.map((w) => `${w} before ${n}`), `before ${n} what`, `before ${n} where`, ...PRIOR.map((w) => `${w} ${n}`)]),
    ...(i ? earlier.flatMap((n) => [...BEFORE.map((w) => `${w} after ${n}`), `after ${n} what`, `after ${n} where`, ...NEXT.map((w) => `${w} ${n}`)]) : []),
  ];
});
