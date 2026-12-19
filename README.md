# tasos.outboxed.net

The portfolio of Anastasios (Tasos) Koutsofavas, AI-first Design Engineer: **[tasos.outboxed.net](https://tasos.outboxed.net)**

![The site's terminal window over a portrait drawn in words](public/og.png)

The site works like a terminal. A portrait drawn in words from his profile sits behind a terminal window that answers
visitors' questions. The home page lists the work, `/work/` shows it as cards, and each case study draws its diagrams as
windows. The CV prints to a PDF, and `/design-system/` documents the tokens, the type and the diagram language with the
real components. The site starts light: the moon switches all of it, and the terminal's circle can follow the site or
take the other mode.

## The terminal

Its answers were written ahead of time. **No AI runs on the site.** Claude Code, which wrote the site's code, trained
the matching that finds the answer to a question, in rounds:

- Each round was scored once, on fresh questions written by separate Claude sessions. From the second round on, the
  questions were sealed by their hashes before the training began, and their labels, written blind, before the run.
- 2,074 questions must stay right: the 1,234 it was trained on, and round 2's exam, which it was trained on next. The
  fresh exams of rounds 3 and 4 are kept as tests that may only do better.
- On a recruiter's and a visitor's questions it had never seen, the last round got 69.7% right. That is under the bar
  fixed before the round, so the rounds stopped there. What it can't answer, it hands over.

The rounds ran on a working branch, so the exam files name its commits. Main has the same changes under other hashes:

| In the exam files | On main   |
| ----------------- | --------- |
| `0503f00`         | `79253bc` |
| `cadc298`         | `25bed2c` |
| `56ef43f`         | `d474cab` |
| `a60018e`         | `c735a57` |
| `ac22683`         | `b5a3710` |
| `b86d5dc`         | `cbc2996` |

Contact goes through the terminal too: the site shows no address.

## How it's built

- **Next.js (App Router), React and TypeScript**, exported as static files, with CSS Modules.
- **Design tokens** are typed in [`src/tokens/tokens.ts`](src/tokens/tokens.ts) and become CSS custom properties. The
  [design-system page](src/app/design-system/page.tsx) renders its documentation from the same object, so the two can't
  drift, and contrast for every text pair is checked by test.
- **Content is typed data** in [`src/content`](src/content): the work, the case studies and the CV, which is exported
  from a private master CV with contact details removed. A test checks each case study's role and dates against the CV.
- **The diagrams** are drawn by one component, [`Diagram.tsx`](src/components/drawings/Diagram.tsx), from a typed
  description of each: a board of lanes on a wide screen, one column of boxes on a narrow one.
- **The word portrait** is drawn by [`src/lib/ascii-portrait.ts`](src/lib/ascii-portrait.ts). The method that makes such
  pictures is a Claude Code skill in [`.claude/skills/word-ascii-identity`](.claude/skills/word-ascii-identity).
- **The build stops** if a contact detail reaches the exported files ([`scripts/check-out.mjs`](scripts/check-out.mjs)).

## Tests

Over 900 tests run before anything goes live:

- **Unit tests** (Vitest): the content against the CV, the tokens, the terminal's matching and every question it knows,
  and the small PHP handlers the site uses.
- **Browser tests** on the exported site, in Chromium, with the work's cards also in WebKit, Safari's engine:
  accessibility with axe, the layout on a phone, and behaviour.
- **GitHub runs them all** on every pull request, on a Mac, with lint, types and the build. Every upload runs them again
  first.

## Commands

```bash
npm run dev          # local preview
npm test             # unit tests
npm run lint         # ESLint
npm run build        # static export to out/, then fails if any contact detail reached it
npm run test:e2e     # browser tests on out/
npm run cv:pdf       # after a build: prints the CV page to its PDF
scripts/deploy.sh    # a dry run of the upload; --live uploads. Needs settings that aren't in the repo.
```

## How the work is done

Every change starts as an issue and is made on its own branch. Its pull request says what was tested and closes the
issue. Main takes changes only through pull requests, as merge commits, once the checks pass on a branch that's up to
date with it: nobody can push to it directly. Uploads are made from main, and from deploy 51 on, each is tagged
`deploy-NN` on the commit it uploaded.

Larger changes start as a short design in [`docs/superpowers/specs`](docs/superpowers/specs), become a plan in
[`docs/superpowers/plans`](docs/superpowers/plans), and are built test first. They are dated records, so the older ones
describe earlier looks of the site.

Tasos set the rules and directed [Claude Code](https://claude.com/claude-code) in Ship Studio, which wrote the code.
