import type { ProjectType } from "./projects";
/**
 * The seven case studies. Every claim here is in the CV's evidence files
 * (jobhunter/cv/content/sources), and the main ones are CV bullets (src/content/cv.json,
 * exported from the master CV); role and dates are checked against it by test.
 */

export type Img = { src: string; alt: string; caption?: string };

export type CaseStudy = {
  slug: string;
  title: string;
  org: string;
  kind: "AI pipeline" | "Product" | "Design system";
  /** Types it also is, after its kind's, which stays its colour. */
  also?: ProjectType[];
  /** The CV role this work belongs to. */
  cvRole: string;
  role: string;
  dates: string;
  summary: string;
  /** Shown above the story, e.g. why there are no screens. */
  note?: string;
  problem: string[];
  did: string[];
  proof: string[];
  links: { label: string; href: string }[];
  /** A project in the work list whose site (live or re-hosted) this links to. */
  project?: string;
  /** The project in the home page's work list that this study stands for; the list links it here. */
  listedAs?: string;
  /** For a study with no project in the list: its tags there, in the list's style. */
  tags?: string[];
  cover?: Img;
  images: Img[];
  diagram?: "voy" | "booking";
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "voy",
    tags: ["AI pipeline", "Figma to production code", "Claude", "Design tokens", "Webflow, React, Next.js & Astro", "MCP", "GitHub, Linear & Slack"],
    title: "AI Code Components",
    org: "Voy",
    kind: "AI pipeline",
    // The owner: it's more of a product.
    also: ["product"],
    cvRole: "voy",
    role: "AI-first Design Engineer",
    dates: "Apr 2026 – Dec 2026",
    summary:
      "An in-house product that turns a Figma link into tested, production front-end code. It became the method the firm built on.",
    note: "This work belongs to Voy, so it is shown here in words and diagrams only.",
    problem: [
      "The same designs had to ship to several platforms: Webflow for marketing pages, and React, Next.js and Astro components. Built by hand, each copy cost time and drifted from the design.",
    ],
    did: [
      "Created and led AI Code Components: give it a Figma link, and it returns tested, production front-end code.",
      "Designers and marketers ask in Slack. Every hour a routine turns each request into a Linear ticket and then into GitHub, so the process knows who did what, when, and what happens next.",
      "The work runs as skills. For each job the system writes the right prompt as it goes: a corrective, a token corrective, a build, a probe, an extraction and more. A designer runs one from the terminal with a Figma link. The skills learn from the flow and improve themselves.",
      "Set up the token foundations, Figma variables and modes, that drive both design and code; the method also fixes and completes the variable libraries in Figma and in the live builds.",
      "Made it framework-agnostic on an atomic, slot-based system: one source ships Webflow, React, Next.js and Astro components, with Webflow for the Webflow components and Ship Studio for Astro, Next.js and the rest. Everything is connected through MCP, in one repo.",
      "Before any build, it checks the Figma. If something is missing, like tokens, it raises an issue in GitHub telling the designers what Figma needs, and the build waits until Figma is right. When a check fails after the build, a skill finds out why against its own rules, Figma and the code, and writes a new corrective, until every level is 100% right.",
      "Before anything goes live, the person who asked approves it in Slack. Then the component ships with a how-to doc, as a library release for everyone to use.",
      "Ran it as an agentic workflow: Claude as the brain, GitHub as the memory, Linear and Slack as the task queue. Agents picked up tasks, opened issues and pull requests, and synced status under global rules.",
      "GitHub is the memory and the team's pool of knowledge. Every request and prompt is recorded there first, with who did what, so an old issue that keeps coming back can be traced to where it started. It now links repos to track fixes between teams. The more the team works in it, the more it knows.",
      "The agents follow instructions written as the ways a best-in-class builder and designer work: accessibility, performance, speed and more, so they don't miss. A self-learning method that organises, directs, consults and delivers the best outcome, as instructed.",
      "Extended self-serve from marketing (pages) to designers (components), with two Figma plugins the design team uses: one turns Figma token values into web values, adds them to the code's variables and pushes them to GitHub; the other raises an issue on any change to a Figma page, so the AI can check it and decide whether to build it. Both work through Linear and GitHub.",
    ],
    proof: [
      "Matched Figma with 100% accuracy, proved by visual regression, pixel-diff and token checks.",
      "Scored 100 in every Google PageSpeed / Lighthouse category.",
      "The method replaces front-end development and CMS development: designers and marketers build their own components.",
      "Design, development and project management run in step: one method, one tool, one team.",
      "It became the method the firm built on.",
    ],
    links: [],
    images: [],
    diagram: "voy",
  },
  {
    slug: "booking-engine",
    tags: ["Product", "PHP", "Stripe", "Availability & pricing", "Airbnb & Booking.com calendar sync", "Host accounts", "English & Greek"],
    title: "Booking engine",
    org: "samothraki.com",
    kind: "Product",
    cvRole: "samothraki",
    role: "AI-first Design Engineer",
    dates: "Feb 2025 – Present",
    summary:
      "samothraki.com's own booking engine. It is live: guests can book and pay through it on samothraki.com, and it is offered to other businesses as a white-label product.",
    problem: [
      "It replaced a booking system whose marketplace, card payments and pricing rules were paid add-ons, and no open-source option ran a marketplace of nights.",
      "Its pages looked nothing like the guide, and guests left the site to pay.",
    ],
    did: [
      "Wrote it in PHP: availability, pricing, Stripe checkout, cancellations and host accounts.",
      "Let guests book in place wherever a stay appears: its own page, lists, search, saved places, the 3D island map and the travel planner.",
      "Reserves the guest's card until the nights are booked, then pays the host's share into the host's own Stripe account, with a commission set per stay. Every payment is checked against Stripe each day.",
      "Gave hosts one page, in English and Greek and made for a phone, to run their stay: bookings, calendar and closed nights. They sign in with a one-time email link and code, never a password.",
      "Keeps calendars in step with Airbnb and Booking.com, and is never double-booked.",
      "Turns a host's application into a draft listing that the owner approves.",
      "Tested it with PHP tests, unit tests and browser runs against the real engine, on desktop and phone.",
    ],
    proof: [
      "Live on samothraki.com: guests can book and pay through it.",
      "Before any stay moved over, about 340 quotes were checked against the old system's, to the cent, with no differences.",
      "Two guests paid for the same nights at once in Stripe's test mode: the first was booked, the second refused with nothing taken.",
      "Every release passes 744 PHP tests, 571 unit tests and 414 end-to-end tests.",
      "Offered to other businesses as a white-label product.",
    ],
    links: [{ label: "Visit samothraki.com", href: "https://www.samothraki.com/en" }],
    cover: {
      src: "/work/booking-engine/book-direct.webp",
      alt: "The Book direct card: a calendar with nightly prices, and a quote for three nights with breakfast added",
    },
    images: [
      {
        src: "/work/booking-engine/book-direct.webp",
        alt: "The Book direct card: a calendar with nightly prices, and a quote for three nights with breakfast added",
        caption: "The Book direct card: its own calendar, then the quote. Sample prices on a test stay.",
      },
      {
        src: "/work/booking-engine/book-map.webp",
        alt: "The 3D island map with a stay open and its Book direct card in a dialog",
        caption: "Book direct opens in place, even on the 3D island map. Sample prices.",
      },
      {
        src: "/work/booking-engine/book-phone.webp",
        alt: "The Book direct card on a phone, with dates chosen and the total on the button",
        caption: "The same card on a phone. Sample prices.",
      },
      {
        src: "/work/booking-engine/confirmed.webp",
        alt: "The confirmation page: You are booked, with the stay, dates, guests, total and booking reference",
        caption: "The confirmation. A sample booking.",
      },
      {
        src: "/work/booking-engine/host-apply.webp",
        alt: "Join the booking system: step 1 of 11 of the host application, with what to have to hand",
        caption: "Hosts apply with a guided form, which becomes a draft for the owner to approve. Empty sample form.",
      },
      {
        src: "/work/booking-engine/host.webp",
        alt: "The host page: a test listing's calendar with four nights the host closed",
        caption: "The host page: tap a night to close it. A test stay.",
      },
      {
        src: "/work/booking-engine/host-bookings.webp",
        alt: "A booking on the host page: the guest shown as Maria P., with contact details coming 14 days before arrival",
        caption: "Hosts see a guest's first name and initial until 14 days before arrival. Demo data.",
      },
    ],
    diagram: "booking",
  },
  {
    slug: "samothraki",
    listedAs: "samothraki",
    title: "samothraki.com",
    org: "samothraki.com",
    kind: "Product",
    cvRole: "samothraki",
    role: "AI-first Design Engineer",
    dates: "Feb 2025 – Present",
    summary:
      "A bilingual island guide, designed, written and built end to end, with its own public style guide. Over 40,000 visitors a year.",
    problem: [
      "An island guide that works for visitors in English and Greek, and lets them book stays directly, with the hosts managing their own listings.",
    ],
    did: [
      "Designed, wrote and built the site: the content, the design and the code.",
      "Rebuilt it from Webflow in Astro, TypeScript and Tailwind.",
      "Published its style guide: the design tokens in light and dark, with their contrast ratios, and the components with real content.",
      "Tested it with Vitest, axe and PHP tests.",
      "Built it agentically, with Claude and Ship Studio.",
      "Bookings run on its own booking engine, shown as a case study of its own.",
    ],
    proof: ["Over 40,000 visitors a year."],
    links: [
      { label: "Visit samothraki.com", href: "https://www.samothraki.com/en" },
      { label: "See the style guide", href: "https://www.samothraki.com/style-guide" },
      { label: "See the booking engine", href: "/work/booking-engine/" },
    ],
    cover: { src: "/work/samothraki/home.webp", alt: "samothraki.com home page: the island guide in English" },
    images: [
      { src: "/work/samothraki/home.webp", alt: "samothraki.com home page: the island guide in English" },
      { src: "/work/samothraki/stay.webp", alt: "samothraki.com: places to stay, with direct booking" },
    ],
  },
  {
    slug: "eucalyptus",
    listedAs: "eucalyptus-design-system",
    title: "One design system, three brands",
    org: "Eucalyptus",
    kind: "Design system",
    cvRole: "eucalyptus",
    role: "Lead Design Systems Developer",
    dates: "Oct 2025 – Mar 2026",
    summary: "One design system serving three health brands: Juniper, Compound and Pilot.",
    problem: [
      "Three patient-facing health brands, each with its own look, built by Webflow developers and designers across the group's companies.",
    ],
    did: [
      "Led one design system serving Juniper, Compound and Pilot, with design tokens for typography, spacing, colour and components.",
      "Ran WCAG accessibility audits and performance reviews on patient-facing sites.",
      "Mentored Webflow developers and designers across portfolio companies.",
      "Introduced AI-assisted workflows to speed up builds.",
    ],
    proof: ["Three brands on one system, themed through design tokens.", "The system's documentation is online."],
    links: [{ label: "See the design system", href: "https://lambent-alfajores-d0bafc.netlify.app/" }],
    cover: {
      src: "/previews/eucalyptus-design-system.webp",
      alt: "Eucalyptus design system documentation: components and variables",
    },
    images: [
      {
        src: "/work/eucalyptus/docs.webp",
        alt: "The Eucalyptus design system's documentation site",
      },
    ],
  },
  {
    slug: "trainline",
    listedAs: "trainline-design-system",
    title: "Trainline's design system",
    org: "Trainline",
    kind: "Design system",
    cvRole: "trainline",
    role: "Lead Consultant, Design Systems Designer",
    dates: "Mar 2022 – Jan 2023",
    summary: "Designed and evolved Trainline's design system for consistency across teams.",
    problem: ["Many teams designing and building one product, and the design had to stay consistent between them."],
    did: [
      "Designed and evolved Trainline's design system for consistency across teams.",
      "Connected design-system components to React through Webflow DevLink.",
      "Prototyped in the browser for faster design iterations.",
    ],
    proof: ["Set the quality bar for the design team."],
    links: [],
    project: "trainline-design-system",
    cover: { src: "/previews/trainline-design-system.webp", alt: "Trainline design system site: components and guidelines" },
    images: [{ src: "/previews/trainline-design-system.webp", alt: "Trainline design system site: components and guidelines" }],
  },
  {
    slug: "zebra",
    listedAs: "zebra-design-system",
    title: "Zebra Technologies' design system",
    org: "Zebra Technologies",
    kind: "Design system",
    cvRole: "zebra",
    role: "Lead Consultant, Design Systems Designer",
    dates: "Jan 2023 – Apr 2023",
    summary:
      "Sole design systems designer for a global organisation: designed and built Zebra's design system, with a central hub for every team.",
    problem: ["A global organisation with many teams and no single place for its design system."],
    did: [
      "Designed and built Zebra's design system, with a central hub for every team.",
      "Delivered React components faster through Webflow DevLink and rapid in-browser prototyping.",
      "Mentored teams and made the design system part of how they work.",
    ],
    proof: ["Done as the only design systems designer, in four months.", "The hub is online."],
    links: [],
    project: "zebra-design-system",
    cover: { src: "/previews/zebra-design-system.webp", alt: "Zebra Technologies design system hub" },
    images: [{ src: "/work/zebra/hub.webp", alt: "The Zebra Technologies design system hub, home page" }],
  },
  {
    slug: "alexandroupolis",
    tags: ["Product design", "Two languages", "Search", "Maps", "Shareable trip planner", "Vitest", "Claude & Ship Studio"],
    title: "alexandroupolis.com",
    org: "alexandroupolis.com",
    kind: "Product",
    cvRole: "samothraki",
    role: "AI-first Design Engineer",
    dates: "Feb 2025 – Present",
    summary: "A bilingual travel guide with search, maps and a shareable trip planner.",
    problem: ["A city guide that helps visitors find places, see them on a map and plan a trip they can share."],
    did: [
      "Designed and built alexandroupolis.com in two languages.",
      "Search, maps and a trip planner you can share.",
      "Tested with Vitest.",
      "Built agentically, with Claude and Ship Studio.",
    ],
    proof: ["Shipped by CI with Lighthouse checks."],
    links: [{ label: "Visit alexandroupolis.com", href: "https://www.alexandroupolis.com/" }],
    cover: { src: "/work/alexandroupolis/home.webp", alt: "alexandroupolis.com home page: the travel guide" },
    images: [{ src: "/work/alexandroupolis/home.webp", alt: "alexandroupolis.com home page: the travel guide" }],
  },
];
