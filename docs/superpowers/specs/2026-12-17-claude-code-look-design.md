# The site as a Claude Code terminal: design

Supersedes the colour, dark-mode, prompt and cursor parts of `2026-12-17-terminal-look-design.md`. The font work
from that design (JetBrains Mono everywhere, mono-sized diagrams) stands.

## Intent

The owner is an AI-first design engineer who works in a terminal with Claude Code. The site should look and
behave like that place: one terminal window, the way Claude Code draws itself in it, in light and dark. Every
page reads in that language, and every value comes from tokens, so the same system can feed other frameworks
(Astro, React) later.

## What the owner decided

- **One window.** The site sits in one macOS Terminal window: a white fill, a 1px outline and 10px corners, with the
  close, minimise and zoom lights. Its title is the page's path, `~/work — zsh`, centred. On wide screens a grey
  desk shows around it; on phones the window is the screen. The nav lives in the title bar.
- **Claude Code's look and feel in both modes** (the owner's screenshots of Claude Code in Ship Studio are the
  reference):
  - spacing and sizes;
  - message lines with `●`;
  - a status word with `✶`;
  - an input between two grey rules with a `❯` prompt;
  - a status line in coloured words.
- **Type.**
  - JetBrains Mono, one size (16/24) and the regular weight.
  - The hero is "zoomed", like Terminal's Bigger: 24px on phones up to 52px, in medium (500), because it sits on
    the portrait. Its words run the full width, with the window's fill behind each line for contrast.
- **Colour.**
  - Black and white.
  - Highlighting is the colour of the letters, never a block.
  - The action colour is the brand blue: `#2529d8` on light, `#8e90ff` on dark. Claude's orange was tried and turned
    down.
  - Project types take Claude Code's colours. The dark shade is the one the terminal shows; the light shade is the
    same hue darkened to pass 4.5:1 on white:

    | Type | Claude Code colour | Dark shade | Light shade |
    |---|---|---|---|
    | AI pipeline | purple | `rgb(175,135,255)` | darkened to pass |
    | Product | green | `#99d58f` | darkened to pass |
    | Design system | yellow | `#f9d949` | darkened to pass |
    | Website | cyan | `#61d4d5` | darkened to pass |

    A type is always written out beside its colour.
  - A project can have more than one type, as outboxed.net already shows.
- **Light and dark, by the system's setting.**
  - Light mode: a white hero over a dark pane, Cursor Dark High Contrast's `#181818`, which holds the work list. The
    owner liked that separation.
  - Dark mode: a `#181818` window with a `#141414` pane, text `#e4e4e4`, grey `#a8a8a8`.
- **The portrait.** The word-portrait stays in the hero and fills its height: 72/70 of the hero, starting 2/70
  above it. The hero is the window's height, up to 840px.
- **The ask-me command line.**
  - It sits under the headline. While idle it types its suggestions: view the work, open the cv, send me a request,
    ask a question.
  - Enter runs a command: work, cv, contact or ask.
  - Typed questions are answered from a pool of pre-written answers drawn from the CV, the case studies and
    LinkedIn. It covers roles and companies, skills and tools, the case studies and process, and availability. It
    never covers anything personal and never quotes rates. It is labelled honestly as written answers, not a live
    AI. The pool grows over time.
  - Without JavaScript, the commands are plain links.
- **Projects.**
  - Every project on outboxed.net is on the site, in the site's look.
  - Each project links to its live site where there is one. Where there isn't, it gets a case study with images and
    text.

## Constraints

- **Contrast:** 4.5:1 for all text in both modes, tested from the tokens.
- **Colour:** never the only signal.
- **Motion:** stops under reduced motion.
- **Focus:** a visible focus ring.
- **Tap areas:** 44px.
- **Public-repo rules (unchanged):**
  - no contact details anywhere, and none in the answers;
  - no hosting or security details;
  - work that belongs to an employer is shown in words and diagrams only.

## Approaches considered

- **The site as a code editor (Cursor).** Turned down: busier, and less "the person at the prompt".
- **Black and white only.** Turned down as too bare. The owner asked for colour in the letters.
- **The site as a Claude Code terminal. Chosen.**

## Left to the builder

- How the answers are matched: keywords and synonyms over a typed knowledge file, with a fallback that lists what
  it can answer and points to contact.
- Exact spacing values, taken from the Claude Code screenshots.

## The footer: ask the questions Claude asks (owner, 2026-12-17)

- **The footer replaces its buttons and photo** with a contact flow in the look of Claude Code asking the owner
  questions:
  - one question at a time;
  - options marked A, B, C, which the visitor picks by click, arrow keys and Enter, or the letter;
  - an "Other" option that takes their own words;
  - free text for the message, their name and their email;
  - a review step, then Send.
- **What it collects** is what the contact-form design asked for: name, email, what it's about, and the message.
- **Sending is unchanged from `contact-form-design.md`:**
  - `/api/contact.php` on the site's own host, using PHP's `mail()`;
  - the recipient comes from a git-ignored config that the deploy writes;
  - quiet spam checks: a trap field, a time check and a rate limit.

  The address never appears in the repo or the pages.
- **Without JavaScript,** the same questions are a plain form that posts to the same handler.
- **The footer's links** (LinkedIn, CV, style guide, this site's code) become a status line in Claude Code's manner.

## Knowledge for the ask-me line

- **Sources:** the CV (`cv.json`, exported from the master CV), the case studies and the owner's LinkedIn.
- **Conflicts:** where LinkedIn and the CV disagree, the CV wins. It carries the owner's corrections (no
  Playwright, no unchecked Lighthouse score for samothraki.com).
- **Topics:**
  - roles and companies;
  - skills and tools;
  - case studies and process;
  - availability: open to Staff Design Engineer roles and to project or contract work, in the UK, on-site, hybrid
    or remote.

  No rates, nothing personal, no contact details.
- **Without a match:** a question that matches nothing gets the list of what it can answer, and the way to get in
  touch.
