# The Claude Code look: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn every page into one Terminal window in Claude Code's look, in light and dark. Add:
- the ask-me line;
- Claude-style questions in the footer that send mail;
- every outboxed.net project, with several types, live links or case studies.

**Architecture:**
- Tokens are the only source of values, written out as CSS custom properties, with a dark block under
  `prefers-color-scheme`.
- Claude Code's parts are small components built on the tokens: the ● message, the ✶ status, the input between
  rules with ❯, the coloured status line, and the A/B/C question.
- The knowledge pool and the matcher are plain TypeScript with unit tests.
- Mail goes through a PHP handler on the same host.

**Tech Stack:** Next.js 16 static export, React 19, CSS Modules, Vitest, Playwright and axe, PHP 8 for `/api/contact.php`.

**Spec:** `docs/superpowers/specs/2026-12-17-claude-code-look-design.md`, and for the handler
`~/Desktop/portfolio-preview-2026-12-16/handoff/contact-form-design.md` (owner's doc, outside the repo).

## Global Constraints

- **Colours:**
  - Every colour comes from `src/tokens/tokens.ts`; no colour literals in components.
  - 4.5:1 for all text in both modes, tested from the tokens.
  - Highlighting is the colour of the letters, never a block.
  - The action colour is the brand blue: `#2529d8` light, `#8e90ff` dark.
  - Project types: AI pipeline purple, Product green, Design system yellow, Website cyan. A dark shade comes from
    Claude Code; the light shade is darkened to pass on white. Each is always written out.
- **Type:**
  - JetBrains Mono, 16/24 regular.
  - The hero is zoomed, in 500.
  - Self-hosted 400, 500, 700 and 800; only the 500 is preloaded.
- **Layout:**
  - Light mode is a white window with a `#181818` pane under the hero. Dark mode is a `#181818` window with a
    `#141414` pane.
  - Wide screens show the window on the desk; on phones the window is the screen.
- **Motion and access:** reduced motion stops the typing and blinking. Focus rings stay visible. Tap areas are
  44px.
- **Public repo:**
  - No contact details anywhere. `check-out.mjs` fails the build on any, so the mail recipient lives only in
    git-ignored config.
  - No Playwright in project text.
  - Employer work is shown in words and diagrams only.
- **Never commit:** `.diagram-design` or the `.gitignore` `.shipstudio/` line.
- **Ownership:** no deploy and no merge without the owner's ask.

## Review Focus

1. A question with no match, a typo, an empty Enter, or very long input in the ask-me line: a helpful reply, never
   a crash or layout break.
2. The footer flow driven by keyboard only and by a screen reader: every step is labelled, the focus moves to the
   new question, and Back works.
3. Dark mode on every page: no light-only image or colour left (stills, avatar, diagrams, previews).
4. Phones at 320–390px: the title bar, the hero, the list and the footer fit with no sideways scroll.
5. The handler: a post with no JavaScript, a spam trap, a fast post, a header-injection attempt; and mail never
   leaks the recipient into the page.

---

### Task 1: Lock the foundation

The window, title bar, tokens, dark mode, zoomed hero, list pane and command line built in the previews.

- [ ] Run the e2e suite. Every failure that describes the old look is replaced by a test of the new rule:
  - the window frame;
  - the title-bar path;
  - one size, with the hero zoomed;
  - text colours in both modes;
  - link letters in the action colour;
  - the pane's dark roles.

  Failures that are real bugs get fixed.
- [ ] Gates green: `npm run build`, `npx vitest run`, `npx playwright test`, `npm run lint`, `npx tsc --noEmit`.
- [ ] Commit by path.

### Task 2: Claude Code's parts, as tokens and components

- [ ] Tokens:
  - `claude.glyph`: `●`, `✶`, `❯`, `⎿`, `▸▸`, `✔`.
  - Status colours: `warning` yellow, `info` cyan, `success` green and `muted`, each with light and dark shades
    passing 4.5.
  - Spacing: one blank line (24px) between blocks, and a 2ch indent under a ●.
- [ ] Components:
  - `Message`: a ● line with an indented body.
  - `Status`: ✶ and a word in a colour, with a muted parenthesis.
  - `InputBox`: grey rules above and below, ❯ and a slot.
  - `StatusLine`: items in colours, separated by ` · `.
  - `Choice`: a question, A/B/C options, keyboard handling and an Other field.
- [ ] Unit-test the pure parts and e2e the keyboard behaviour.
- [ ] Commit.

### Task 3: The style guide shows the system

`/design-system/` shows:
- the tokens for both modes, side by side;
- the type (one size, the hero zoom);
- the colours with their contrast;
- every part from Task 2, live;
- the window and the title bar;
- the motion values.

It contains no Inter and no old blue panel. Test the page's sections and the contrast table. Commit.

### Task 4: The ask-me line

- [ ] `src/content/knowledge.ts`: typed entries `{ id, topic, patterns: string[], answer: string, links? }` drawn
  from `cv.json`, the case studies and LinkedIn's work facts. Topics:
  - roles and companies;
  - skills and tools;
  - each case study;
  - process;
  - availability;
  - the site itself.

  Nothing personal, no rates, no contact details. A test fails on any email address, phone number or "Playwright".
- [ ] `src/lib/ask.ts`: `answer(question): { entry | null, suggestions }`. It lowercases the question, strips
  punctuation, matches patterns and synonyms with a typo-tolerant word distance, and ranks. Unit tests cover:
  - known questions;
  - typos;
  - no match (the list of topics plus contact);
  - the commands work, cv, contact, ask and help;
  - empty input;
  - 500-character input.
- [ ] The hero's command line becomes Claude Code's input box with a status line: "written answers · type a
  question or a command". Answers print above it as ● messages, with a `⎿` link line. e2e covers typing a
  question, Enter, the answer shown, and the command run.
- [ ] Commit.

### Task 5: Projects: several types each, everything from outboxed.net

Uses `scratchpad/outboxed-inventory.json` from the research agent.

- [ ] `types: ProjectType[]` replaces `type`. Every project takes its types from outboxed.net's labels, mapped to the
  four types plus any new type outboxed.net needs (each new type gets a Claude Code colour, with contrast tested).
- [ ] Add the projects missing from the site, with names, tags and types.
- [ ] Each item links to its live site when one answers. If none does, it links to a case study (Task 6).
- [ ] Tests:
  - every item has at least one type;
  - every href is either a case study or a live URL from the inventory;
  - no dead links.
- [ ] Commit.

### Task 6: Case studies for projects without a live site, and every case study in the look

- [ ] Case-study pages are restyled:
  - headings as prompt lines;
  - meta as a status line;
  - notes as `⎿` lines;
  - no grey boxes, no rounded chips, no capitals;
  - one size.
- [ ] Every project without a live site gets a case study: its text in outboxed.net's words, rewritten to the site's
  style, and its images downloaded into `public/work/<slug>/` as webp with sizes.
- [ ] e2e: each new page has an h1, alt text and no axe violations in both modes.
- [ ] Commit.

### Task 7: The CV page in the look

The CV page is restyled in the same language, with a dark avatar in dark mode. Tests in both modes. Commit.

### Task 8: The footer's questions, and the handler

- [ ] `Footer` becomes the `Choice` flow:
  1. "What's it about?": A role, B project work, C a question, D Other.
  2. The message.
  3. Name.
  4. Email.
  5. Review, then Send.

  The footer's links become a status line.
- [ ] Without JavaScript, the same questions render as a plain form posting to `/api/contact.php`.
- [ ] `public/api/contact.php`, per `contact-form-design.md`:
  - POST only;
  - an Origin check;
  - a trap field, a 3-second check and a 5-an-hour hashed rate limit;
  - Reply-To only from a checked email;
  - the subject from a fixed list;
  - JSON or redirect.

  The recipient comes from `api/contact-config.php`, written by the deploy from git-ignored `contact.local.json`,
  and denied to the web by `.htaccess`.
- [ ] PHP tests through the PHP command line, if `php` exists; otherwise ledger it.
- [ ] e2e: keyboard-only completion, Back, validation summary, success state, no-JS form.
- [ ] Ask the owner to create `contact.local.json` themselves; it is never written by the agent into the repo.
- [ ] Commit.

### Task 9: Phones, dark mode everywhere, pixel pass

- [ ] Screenshots of every page at 375 and 1440 in light and dark, compared with Claude Code's spacing.
- [ ] Fix:
  - leftovers: blue panels, pills, Inter, rounded chips;
  - light-only images in dark: the stills, the avatar, the footer photo is gone;
  - overflow at 320px.
- [ ] Tests for each fix. Commit.

### Task 10: Wrap up

- [ ] All gates.
- [ ] A final whole-branch review by a fresh reviewer.
- [ ] One fix pass.
- [ ] Hand over with screenshots, the rulings and the deferred minors. No merge, no deploy.
