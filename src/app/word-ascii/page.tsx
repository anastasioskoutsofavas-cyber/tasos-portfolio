import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import s from "./page.module.css";

const lead =
  "Turn any photo into a picture drawn with your own words: your name, your headline, your skills and the companies you’ve worked with.";

export const metadata: Metadata = {
  title: "Word-ASCII, a skill for Claude",
  description: lead,
};

/** The skill itself, as people download it: the same zip that installs in Claude and Claude Code. */
const zip = { href: "/downloads/word-ascii.zip", size: "1.4 MB" };

type Example = { src: string; width: number; height: number; caption: string; alt: string; full?: string };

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

function Figure({ e, first }: { e: Example; first?: boolean }) {
  return (
    <figure className={s.figure}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized pictures */}
      <img
        src={e.src}
        width={e.width}
        height={e.height}
        alt={e.alt}
        loading={first ? "eager" : "lazy"}
        decoding="async"
      />
      <figcaption className={s.caption}>
        {e.caption}
        {e.full ? (
          <>
            {" · "}
            <a href={e.full}>full size, 3168 × 792 PNG</a>
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}

/** The word-ASCII skill, free to download: the README's words, the zip, and pictures made with it. */
export default function WordAsciiPage() {
  return (
    <>
      <main id="main" className={`${s.main} gutter`}>
        <header className={s.header}>
          <h1>Word-ASCII, a skill for Claude</h1>
          <p className={s.lead}>{lead}</p>
          <p className={s.note}>
            Created by Tasos Koutsofavas, <Link href="/cv/">AI-first Design Engineer</Link>.
          </p>
          <p>
            <a className={s.download} href={zip.href} download type="application/zip">
              <span className={s.label}>Download word-ascii.zip</span> <span className={s.size}>(ZIP, {zip.size})</span>
            </a>
          </p>
        </header>

        <section className={s.section} aria-labelledby="examples">
          <h2 id="examples">Examples</h2>
          <ul role="list" className={s.avatars}>
            {avatars.map((e, i) => (
              <li key={e.src}>
                <Figure e={e} first={i === 0} />
              </li>
            ))}
          </ul>
          <ul role="list" className={s.covers}>
            {covers.map((e) => (
              <li key={e.src}>
                <Figure e={e} />
              </li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="make">
          <h2 id="make">What you can make</h2>
          <ul role="list" className={s.list}>
            <li>Avatars and profile pictures</li>
            <li>LinkedIn covers, X headers and website heroes</li>
            <li>Posters, stories and slides</li>
          </ul>
        </section>

        <section className={s.section} aria-labelledby="install">
          <h2 id="install">Install</h2>
          <p className={s.measure}>
            <strong>Claude (web or desktop app):</strong> go to <strong>Plugins</strong>, choose <strong>Add</strong>, then{" "}
            <strong>Upload</strong>, pick <code>word-ascii.zip</code> and turn the skill on. Code execution needs to be on in
            your settings. Any plan works.
          </p>
          <p className={s.measure}>
            <strong>Claude Code:</strong> unzip into <code>~/.claude/skills/</code>, so you have{" "}
            <code>~/.claude/skills/word-ascii/SKILL.md</code>. It needs Python with <code>numpy</code>,{" "}
            <code>opencv-python-headless</code> and <code>pillow</code>. For the best cut-outs, also install <code>rembg</code>{" "}
            and <code>onnxruntime</code>.
          </p>
        </section>

        <section className={s.section} aria-labelledby="use">
          <h2 id="use">Use it</h2>
          <p className={s.measure}>Attach a photo and ask, for example:</p>
          <ul role="list" className={s.list}>
            <li>“Make me a word-ASCII avatar from this photo.” Claude then asks for your words.</li>
            <li>“Here’s my LinkedIn PDF. Make a LinkedIn cover from this photo in blue to green.”</li>
            <li>“Use these words: …, in one dark green, with high contrast.”</li>
          </ul>
          <p className={s.measure}>
            <strong>Your words.</strong> Send your LinkedIn profile as a PDF: on a computer, open your profile, click{" "}
            <strong>More</strong> (or <strong>Resources</strong>), then <strong>Save to PDF</strong>. Or paste your profile, or
            type your own list. Claude shows you the list before it draws anything.
          </p>
          <p className={s.measure}>
            <strong>Your style:</strong>
          </p>
          <ul role="list" className={s.list}>
            <li>
              <strong>Colours:</strong> one, or two that blend into a gradient
            </li>
            <li>
              <strong>Contrast</strong> and <strong>density:</strong> low, medium, high, or any value from 0 to 100
            </li>
            <li>
              <strong>Font:</strong> seven open-source monospace fonts, or your own
            </li>
            <li>
              <strong>Extras:</strong> faint background letters and one caption line
            </li>
          </ul>
          <p className={s.measure}>
            Claude saves your words and settings in <code>word-ascii-profile.json</code>. Attach it next time to get the same
            look.
          </p>
        </section>

        <section className={s.section} aria-labelledby="fonts">
          <h2 id="fonts">Fonts</h2>
          <p className={s.measure}>
            All bundled fonts are under the SIL Open Font License 1.1. The licences are in <code>fonts/</code>:
          </p>
          <ul role="list" className={s.list}>
            <li>JetBrains Mono</li>
            <li>Geist Mono</li>
            <li>IBM Plex Mono</li>
            <li>Fira Code</li>
            <li>Source Code Pro</li>
            <li>Space Mono</li>
            <li>Courier Prime</li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
