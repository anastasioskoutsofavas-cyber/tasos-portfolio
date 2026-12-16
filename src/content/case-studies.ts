/**
 * The six case studies. Every claim here is on the CV (src/content/cv.json, exported
 * from the evidence-sourced master CV); role and dates are checked against it by test.
 */

export type Img = { src: string; alt: string; caption?: string };

export type CaseStudy = {
  slug: string;
  title: string;
  org: string;
  kind: "AI pipeline" | "Product" | "Design system";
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
  cover?: Img;
  images: Img[];
  diagram?: "voy";
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "voy",
    title: "AI Code Components",
    org: "Voy",
    kind: "AI pipeline",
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
      "Set up the token foundations, Figma variables and modes, that drive both design and code.",
      "Built on an atomic, slot-based component system, and made Webflow headless: one source ships Webflow, React, Next.js and Astro components.",
      "Automated corrective briefs, so designs were right before each build.",
      "Ran it as an agentic workflow: Claude as the brain, GitHub as the memory, Linear and Slack as the task queue. Agents picked up tasks, opened issues and pull requests, and synced status under global rules.",
      "Extended self-serve from marketing (pages) to designers (components).",
    ],
    proof: [
      "Matched Figma with 100% accuracy, proved by Playwright visual regression, pixel-diff and token checks.",
      "Scored 100 in every Google PageSpeed / Lighthouse category.",
      "It became the method the firm built on.",
    ],
    links: [],
    images: [],
    diagram: "voy",
  },
  {
    slug: "samothraki",
    title: "samothraki.com",
    org: "samothraki.com",
    kind: "Product",
    cvRole: "samothraki",
    role: "AI-first Design Engineer",
    dates: "Feb 2025 – Present",
    summary:
      "A bilingual island guide with its own booking engine, designed, written and built end to end. About 42,000 visitors a year.",
    problem: [
      "An island guide that works for visitors in English and Greek, and lets them book stays directly, with the hosts managing their own listings.",
    ],
    did: [
      "Designed, wrote and built the site: the content, the design and the code.",
      "Wrote its PHP booking engine: availability, pricing, Stripe checkout, cancellations, host accounts and iCal sync.",
      "Rebuilt it from Webflow in Astro, TypeScript and Tailwind.",
      "Tested it with Vitest, Playwright, axe and PHP tests.",
      "Built it agentically, with Claude and Ship Studio.",
    ],
    proof: ["About 42,000 visitors a year.", "100 in every Lighthouse category."],
    links: [{ label: "Visit samothraki.com", href: "https://www.samothraki.com/en" }],
    cover: { src: "/work/samothraki/home.webp", alt: "samothraki.com home page: the island guide in English" },
    images: [
      { src: "/work/samothraki/home.webp", alt: "samothraki.com home page: the island guide in English" },
      { src: "/work/samothraki/stay.webp", alt: "samothraki.com: places to stay, with direct booking" },
    ],
  },
  {
    slug: "eucalyptus",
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
      "Tested with Vitest and Playwright.",
      "Built agentically, with Claude and Ship Studio.",
    ],
    proof: ["Shipped by CI with Lighthouse checks."],
    links: [{ label: "Visit alexandroupolis.com", href: "https://www.alexandroupolis.com/" }],
    cover: { src: "/work/alexandroupolis/home.webp", alt: "alexandroupolis.com home page: the travel guide" },
    images: [{ src: "/work/alexandroupolis/home.webp", alt: "alexandroupolis.com home page: the travel guide" }],
  },
];
