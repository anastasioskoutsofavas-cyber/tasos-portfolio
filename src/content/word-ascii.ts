import type { Rich } from "./rich";

/** A picture made with the skill, as its page shows it; `full`, its full-size file. */
export type Example = { src: string; width: number; height: number; caption: string; alt: string; full?: string };

const avatars: Example[] = [
  {
    src: "/images/word-ascii/avatar-blue-to-green.jpg",
    width: 1200,
    height: 1200,
    caption: "Avatar, blue to green",
    alt: "A portrait of Tasos drawn in words, shading from blue to green on off-white paper",
  },
  {
    src: "/images/word-ascii/avatar-dark-paper.jpg",
    width: 1200,
    height: 1200,
    caption: "Avatar, dark paper",
    alt: "The same portrait in light green words on dark paper",
  },
  {
    src: "/images/word-ascii/avatar-ibm-plex-mono-orange.jpg",
    width: 1200,
    height: 1200,
    caption: "Avatar, IBM Plex Mono in orange",
    alt: "The same portrait in orange words, set in IBM Plex Mono",
  },
  {
    src: "/images/word-ascii/avatar-ink.jpg",
    width: 1200,
    height: 1200,
    caption: "Avatar, ink",
    alt: "The same portrait in dark ink words on off-white paper",
  },
];

const covers: Example[] = [
  {
    src: "/images/word-ascii/linkedin-cover-creation-hands.jpg",
    width: 1584,
    height: 396,
    caption: "LinkedIn cover, Creation hands",
    alt: "A LinkedIn cover: two hands reaching for each other across the banner, drawn in blue and green words",
    full: "/images/word-ascii/linkedin-cover-creation-hands-3168.png",
  },
  {
    src: "/images/word-ascii/linkedin-cover-portrait.jpg",
    width: 1584,
    height: 396,
    caption: "LinkedIn cover, portrait",
    alt: "A LinkedIn cover: the portrait in green words on the right, with the caption AI-first Design Engineer",
    full: "/images/word-ascii/linkedin-cover-portrait-3168.png",
  },
];

/**
 * The Word-ASCII skill's page: the README's words, the zip, and pictures made with it. Its page
 * (src/app/word-ascii/page.tsx) shows them and the terminal prints them (src/lib/printouts.ts), so the two can't
 * disagree.
 */
export const wordAscii: {
  title: string;
  lead: string;
  note: Rich[];
  zip: { href: string; label: string; size: string };
  examples: { title: string; avatars: Example[]; covers: Example[]; fullLabel: string };
  make: { title: string; items: string[] };
  install: { title: string; paragraphs: Rich[][] };
  use: { title: string; intro: string; prompts: string[]; words: Rich[]; style: { intro: Rich[]; items: Rich[][] }; profile: Rich[] };
  fonts: { title: string; text: Rich[]; items: string[] };
} = {
  title: "Word-ASCII, a skill for Claude",
  lead: "Turn any photo into a picture drawn with your own words: your name, your headline, your skills and the companies you’ve worked with.",
  note: ["Created by Tasos Koutsofavas, ", { link: "AI-first Design Engineer", href: "/cv/" }, "."],
  /** The skill itself, as people download it: the same zip that installs in Claude and Claude Code. */
  zip: { href: "/downloads/word-ascii.zip", label: "Download word-ascii.zip", size: "1.4 MB" },
  examples: { title: "Examples", avatars, covers, fullLabel: "full size, 3168 × 792 PNG" },
  make: {
    title: "What you can make",
    items: ["Avatars and profile pictures", "LinkedIn covers, X headers and website heroes", "Posters, stories and slides"],
  },
  install: {
    title: "Install",
    paragraphs: [
      [
        { strong: "Claude (web or desktop app):" },
        " go to ",
        { strong: "Plugins" },
        ", choose ",
        { strong: "Add" },
        ", then ",
        { strong: "Upload" },
        ", pick ",
        { code: "word-ascii.zip" },
        " and turn the skill on. Code execution needs to be on in your settings. Any plan works.",
      ],
      [
        { strong: "Claude Code:" },
        " unzip into ",
        { code: "~/.claude/skills/" },
        ", so you have ",
        { code: "~/.claude/skills/word-ascii/SKILL.md" },
        ". It needs Python with ",
        { code: "numpy" },
        ", ",
        { code: "opencv-python-headless" },
        " and ",
        { code: "pillow" },
        ". For the best cut-outs, also install ",
        { code: "rembg" },
        " and ",
        { code: "onnxruntime" },
        ".",
      ],
    ],
  },
  use: {
    title: "Use it",
    intro: "Attach a photo and ask, for example:",
    prompts: [
      "“Make me a word-ASCII avatar from this photo.” Claude then asks for your words.",
      "“Here’s my LinkedIn PDF. Make a LinkedIn cover from this photo in blue to green.”",
      "“Use these words: …, in one dark green, with high contrast.”",
    ],
    words: [
      { strong: "Your words." },
      " Send your LinkedIn profile as a PDF: on a computer, open your profile, click ",
      { strong: "More" },
      " (or ",
      { strong: "Resources" },
      "), then ",
      { strong: "Save to PDF" },
      ". Or paste your profile, or type your own list. Claude shows you the list before it draws anything.",
    ],
    style: {
      intro: [{ strong: "Your style:" }],
      items: [
        [{ strong: "Colours:" }, " one, or two that blend into a gradient"],
        [{ strong: "Contrast" }, " and ", { strong: "density:" }, " low, medium, high, or any value from 0 to 100"],
        [{ strong: "Font:" }, " seven open-source monospace fonts, or your own"],
        [{ strong: "Extras:" }, " faint background letters and one caption line"],
      ],
    },
    profile: [
      "Claude saves your words and settings in ",
      { code: "word-ascii-profile.json" },
      ". Attach it next time to get the same look.",
    ],
  },
  fonts: {
    title: "Fonts",
    text: ["All bundled fonts are under the SIL Open Font License 1.1. The licences are in ", { code: "fonts/" }, ":"],
    items: ["JetBrains Mono", "Geist Mono", "IBM Plex Mono", "Fira Code", "Source Code Pro", "Space Mono", "Courier Prime"],
  },
};
