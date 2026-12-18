# Train the Terminal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Terminal answers, from words written ahead of time, nearly any question a visitor to this portfolio might type about Tasos's work or this site, with no AI on the site.

**Architecture:** Claude writes a labelled exam of visitors' questions: a training part, and a held-out part written separately by fresh agents who never see the matcher's phrases. A unit test runs the exam through `ask()`. Misses are fixed in three ways: new written answers grounded in the site's own words, more phrases, and a few general matcher rules. Topics only the owner can answer hand the question over. The answers then load when the visitor is about to type, not with every page.

**Tech Stack:** TypeScript, Vitest, Next.js 16 (static export), Playwright.

**Spec:** none written. The owner opted out of questions, so their request is the spec: "we need to train our terminal to answer to any possible answers in the context of a portfolio website and in the context of the website … because we do not want to use an ai or embed it … we need to use our ai here to train the terminal so it already has the answers … If yes do it." The bar, from the same night: the site goes to award juries, so "you must deliver the best job possible".

## Global Constraints

- No AI on the site: no model in the page, no network call to answer. Every answer is written ahead of time.
- A new answer restates only facts already on the site: the CV, the case studies, the style guide and the existing answers. What only Tasos can answer sets `handover: true`, claims nothing and offers to send him the question.
- No answer says anything personal, names a rate or gives contact details.
- Committed text never names the hosting company, server files or endpoints.
- Booking wording never says "sold" or "clients" and gives no commission.
- No answer claims Playwright.
- The answers the owner set keep their meaning: right to work, IR35 and references hand over; notice keeps its answer; rates stay unpriced.
- Visitors' logged questions never enter the repository; the exam is written fresh.
- Every existing unit and browser test keeps passing. Where this plan deliberately changes an answer an assertion pins, the change is ledgered.
- No page's first load grows: the answers load when the visitor is about to type.

## Review Focus

1. A question naming a known company, project or technology gets that one's answer, never a generic one: "did you work at Trainline?" stays `role-trainline` with the "worked at" rule in place.
2. Short everyday words don't set off a technology or any other answer by accident: "ok", "no", "go", "less", "spring", "express", "sketch", "notion", "excel".
3. A link out (LinkedIn, GitHub) typed the moment a page has loaded still opens in a new tab, and the reply still links it.
4. Greek, accented or emoji-only input returns a fitting answer or none, never an error.
5. A 500-character line or one of only punctuation returns quickly, with none rather than a wrong answer.

---

### Task 1: The exam and its baseline

**Files:**
- Create: `tests/unit/exam/questions.ts` (the training part)
- Create: `tests/unit/exam/held-out.ts` (written by fresh agents, labels reviewed)
- Create: `tests/unit/exam.test.ts`

**Interfaces:**
- Produces: `export type Expected = string`: an entry id, `cmd:<command>`, `show:<href>`, `go:<href>` or `none`, with alternatives joined by `|`. Also `export const TRAIN: [question: string, expected: Expected][]`, `export const HELD_OUT: [question: string, expected: Expected][]`, and `outcome(line: string): string` in the test (the mapping `tests/unit/ask.test.ts` calls `id`).

- [ ] **Step 1:** Write `TRAIN`: at least 500 questions. Cover who Tasos is; each role and company; skills and tools, listed and unlisted; the work and each project; process; availability and hiring; the owner-only topics; this site (type, colour, dark mode, portrait, privacy, how it was built); shell commands; small talk; off-topic questions; abuse. Use casual, formal, misspelt and non-native phrasings. Label each with the answer it should get as the answers will stand after Task 3; ids that don't exist yet are fine.
- [ ] **Step 2:** Dispatch two fresh agents with only what a visitor sees: the CV's roles and skills, the project names and the pages. They never see the answers or the match phrases. Each writes at least 200 *unlabelled* questions, with a note on what a good answer covers. One writes as recruiters, hiring managers and clients; the other as designers, developers, playful terminal users and trolls. Split each agent's questions by a fixed shuffle into a dev half, which may be tuned on, and a sealed half, scored once. Label both halves only after Task 3's answers exist, and label the sealed half before running it.
- [ ] **Step 3:** Write the test. `TRAIN` must score 100%, and on failure the test lists each miss as `question → got (expected)`. The held-out halves, `HELD_OUT_DEV` and `HELD_OUT_SEALED`, report right, wrong and none; their gate is set in Task 5.
- [ ] **Step 4:** Run `npx vitest run tests/unit/exam.test.ts`. Expected: FAIL, with the misses listed. Ledger the training part's baseline: right, wrong and none. The held-out baseline is measured in Task 5, on the code as it stood before Task 2.
- [ ] **Step 5:** Commit the exam and its test.

### Task 2: Matcher rules

**Files:**
- Modify: `src/lib/ask.ts`
- Test: `tests/unit/ask.test.ts`

**Interfaces:**
- Consumes: `ask(line: string): AskResult`, `normalise`, `same`, `place` as they stand.
- Produces: the same `ask()` signature and result kinds.

- [ ] **Step 1:** Write failing tests, one per rule, plus Review Focus 1, 2, 4 and 5:
  - a short word and its plural are the same word ("team"/"teams"; words of 3+ letters);
  - a file name opens or prints what its name does ("cat about.txt" → `show:/cv/`; "cat readme.md" → `site`);
  - "γεια σου", "καλημέρα" and "yia sou" → `hello-greek`, read from the raw line, since `normalise` drops Greek letters; any other Greek line → `none`;
  - with nothing scored, a question about one of the work's projects prints it ("what is metaltech?", "tell me about honda" → `show:/work/…/`), and never any other place: "what operating system do you use?" must not print the style guide;
  - with nothing scored, "did you work at google?" → `roles`, while "did you work at Trainline?" stays `role-trainline`;
  - "echo hello there" gets the fixed `echo` answer, never the visitor's words: the terminal says only what was written ahead of time.
- [ ] **Step 2:** Run `npx vitest run tests/unit/ask.test.ts`. Expected: the new tests FAIL; the rest pass.
- [ ] **Step 3:** Implement each rule in `src/lib/ask.ts`. The last-resort place rule looks only at the work's project names (`WORK`) and returns their printouts, never a link out.
- [ ] **Step 4:** Run `npx vitest run tests/unit/ask.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit.

### Task 3: Written answers and phrases

**Files:**
- Create: `src/content/tech.ts`, the technologies not on the CV
- Modify: `src/content/knowledge.ts`
- Test: `tests/unit/exam.test.ts`, `tests/unit/knowledge.test.ts` (create if absent)

**Interfaces:**
- Produces: `export const UNLISTED: { name: string; words: string[] }[]` in `src/content/tech.ts`. Each item becomes an entry `unlisted-<slug>` with `handover: true`, placed before the general answers so a tie goes to it. New entry ids, as the exam labels them: `from`, `tools`, `backend`, `mobile`, `challenge`, `own-answer`, `timeline`, `recruiter`, `site-type`, `site-colour`, `dark-mode`, `portrait`, `privacy`, `site-build`, `motion`, `python`, `tea`, `nod`, `echo`, `ping`, `top`, `editor`, `npm`, `meaning`, `laugh`, `hello-greek`, `off-topic`, `doing`.

- [ ] **Step 1:** Write the failing knowledge test. No answer may hold an email address, a phone number, `£`/`$` with a number, or "sold"/"clients" in a booking answer. Every `handover` answer offers to send the question. Every `unlisted-*` word is one of its own technology's names, and none is an everyday English word.
- [ ] **Step 2:** Run it, and the exam. Expected: FAIL.
- [ ] **Step 3:** Write the entries and phrases until `TRAIN` passes. Unlisted technologies leave out place names and everyday words (no "go", "less", "spring", "express", "sketch", "notion", "excel", "drupal", "maya"). Python gets its own answer: the Word-ASCII skill runs on it. Copy rules: `from` reuses "UK based" and "Greek, my first language" exactly and names no city; `privacy` reuses "Questions are kept to improve the answers, never who asked" word for word, says nothing of how the server limits floods and never claims nothing is stored; `challenge` and any other story or opinion are written only from what a case study states, or hand over. Phrases stay short and general: never a whole exam sentence. The "Not a live AI" answer and the site study's "Wrote the Terminal's answers myself" stay as they are; a more exact wording is offered to the owner in the report.
- [ ] **Step 4:** Run `npx vitest run`. Expected: all unit tests PASS, the exam's training part at 100%.
- [ ] **Step 5:** Commit.

### Task 4: Grounding review

- [ ] **Step 1:** Dispatch a fresh agent with the new and changed answers and the source files (`src/content/cv.json`, `case-studies.ts`, `design-system.ts`, `word-ascii.ts`). It checks every claim against them and returns the ungrounded ones.
- [ ] **Step 2:** Fix each finding by narrowing the claim to what the sources say, or by handing the question over. Run `npx vitest run`. Expected: PASS. Commit.

### Task 5: Held-out measurement and gate

- [ ] **Step 1:** Ledger the held-out baseline: both halves, run once on the code as it stood before Task 2 (a worktree at that commit).
- [ ] **Step 2:** Run the dev half on the trained terminal. Fix whole classes of misses, never single questions, with rules or short phrases, and say which.
- [ ] **Step 3:** Run the sealed half once. Ledger its score as the reported number, untouched by tuning.
- [ ] **Step 4:** Set each half's gate just under its measured score (at least 85% right, at most 3% wrong) and commit. Expected: PASS.

### Task 6: Load the answers when the visitor is about to type (its own deploy, after Task 7)

**Files:**
- Modify: `src/components/hero/CommandLine.tsx`
- Test: `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: `ask()` from `@/lib/ask`, now through `import()`. Only types are imported statically.

- [ ] **Step 1:** Write failing browser tests:
  - a page's first load doesn't fetch the answers' script; it comes once the prompt is focused or the page is idle;
  - a question typed and sent the instant the page loads is answered;
  - "linkedin" typed at once opens a new tab and the reply links it.
- [ ] **Step 2:** Run them. Expected: the first FAILs.
- [ ] **Step 3:** Split the matcher in two. A first stage stays in the page and answers synchronously: commands, printouts, the contact line and places, LinkedIn and GitHub included, so `window.open` never waits on a load. A second stage holds the written answers and their scoring, and is loaded with `import()`: kept once loaded, tried again after a failure, and started on the page's idle time and on the prompt's focus. A question that reaches the second stage before it has loaded waits for it inside the 2-second thinking pause the terminal already takes.
- [ ] **Step 4:** Build, then run the whole browser suite. Expected: PASS. Ledger the first-load script bytes before and after. Commit.

### Task 7: Ship the training (deploy 37); Task 6 ships after it (deploy 38)

- [ ] **Step 1:** Run `npm run build`, `npx vitest run`, `npx tsc --noEmit`, `npx eslint src tests scripts` and `npx playwright test`. Expected: all PASS.
- [ ] **Step 2:** Merge into the owner's checkout and deploy by the deploy-from-main procedure: dry run first, then live.
- [ ] **Step 3:** Run the live checks in both engines, adding ten exam questions answered live. Then push, and update memory.
