# UI fixes, AI Code Components drawings, booking engine case study: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the portfolio's visible layout problems, replace the AI Code Components box rows with drawn figures (including the two Figma plugins), and add the booking engine as its own case study, with every claim first sourced and on the CV.

**Architecture:** Claims flow one way: evidence files → `master.json` (jobhunter/cv) → `cv.json` (portfolio, via `npm run cv:export`) → `case-studies.ts`. Drawings are inline SVG/HTML React components using the site's CSS custom properties only, so the Voy page keeps zero `<img>` and the drawings scale and stack on phones. Booking engine screenshots come from public samothraki.com pages and from samothraki.com's own local engine test run.

**Tech Stack:** Next.js (static export), React, TypeScript, CSS modules, Vitest, Playwright + axe; jobhunter/cv: Node ESM, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-16-ui-fixes-and-case-studies-design.md` (this repo).

## Global Constraints

- Brand only: blue `#2529d8`, ink `#181428`, paper `#f4f3f1`, Inter, through the existing CSS custom properties. No new colours, fonts or motion.
- Voy: no Voy name, screens, colours, copy or code inside the drawings; placeholder content only; zero `<img>` in `main` on `/work/voy/`.
- Booking engine page: says it is live on samothraki.com, where guests can book and pay through it, and "offered to other businesses as a white-label product". Never "sold" or "clients". No commission rate ("a commission set per stay"). No security or vendor details, and no endpoint or file names. The old system is not named.
- Public wording of why it was built: "It replaced a booking system whose marketplace, card payments and pricing rules were paid add-ons, and no open-source option ran a marketplace of nights."
- "Never double-booked", never "sold twice".
- Plugins only as far as the owner's words: the token plugin turns Figma token values into web values, adds them to the code's variables and pushes them to GitHub; the page watcher raises an issue on any change so AI can check it and decide whether to build it. No "pull request", "GitHub issue" or "Linear" about the plugins.
- Every case study claim is in `jobhunter/cv/content/sources/`; the main ones are CV bullets.
- CV: bullet ≤ 220 characters, ≤ 6 bullets per role, summary ≤ 70 words, every bullet sourced.
- Screenshots: no real host's or guest's name, email or phone. Never sign in or start a payment on production.
- Only the owner runs the live upload. Pushing either repo is asked first.

## Review Focus

1. Seven cards in the two-column home grid leave one card alone on the last row: the first card (AI Code Components) spans the full row, the other six pair up. Test in Task 4.
2. Drawings at 375px: steps stack in one column and nothing scrolls sideways. Test in Task 5.
3. Drawings read by a screen reader: each is a `<figure>` with a heading, and every step name is real text, not SVG paths. Test in Task 5.
4. Drawings drifting off-brand: their CSS uses no colour literals, only `var(--color-…)`. Test in Task 5.
5. A screenshot carrying personal data: each image is viewed before it is committed, and only the test host (`host@example.com`) and public pages are captured. Check in Task 2.

---

### Task 1: CV evidence and bullets (jobhunter/cv)

**Files:**
- Modify: `~/ShipStudio/jobhunter/cv/content/sources/repo-2026-12-16.md` (id `samothraki`)
- Modify: `~/ShipStudio/jobhunter/cv/content/master.json`
- Modify: `~/ShipStudio/jobhunter/cv/content/variants/{ashby,synthesia,tldraw}.json`
- Test: `~/ShipStudio/jobhunter/cv/test/validate.test.mjs` (add a `describe('master content')` block)

**Interfaces:**
- Produces: master bullets read by Task 3 through `cv.json`: samothraki bullet index 2 is the white-label bullet; Voy bullet index 4 names the plugins.

- [ ] **Step 1: Branch.** In jobhunter: `git switch -c cv-booking-engine-plugins`.
- [ ] **Step 2: Add evidence** to `repo-2026-12-16.md` under `## id: samothraki`, read 2026-12-16 from the code: applications become a draft the owner approves (`eng_build_draft`); calendars import from Airbnb and Booking.com and alert on clashes; the engine never double-books a night; a commission per stay (owner's page); host's share paid to the host's own Stripe account; public style guide at /style-guide (tokens, light and dark, contrast ratios); why-built line from the engine design of 2026-11-29 in the public wording above.
- [ ] **Step 3: Write the failing tests**

```js
test('samothraki.com offers its booking engine as white-label, never as sold', () => {
  const r = master.experience.find((x) => x.id === 'samothraki');
  assert.equal(r.bullets.length, 6);
  assert.match(r.bullets[2].text, /white-label/);
  assert.ok(r.bullets[2].keepAfterPrevious);
  assert.doesNotMatch(r.bullets.map((b) => b.text).join(' '), /\bsold\b|\bclients?\b/);
});
test('Voy names the two Figma plugins and keeps six bullets', () => {
  const v = master.experience.find((x) => x.id === 'voy');
  assert.equal(v.bullets.length, 6);
  assert.match(v.bullets[4].text, /two Figma plugins/);
  assert.match(v.bullets[4].text, /Lighthouse/);
});
```

- [ ] **Step 4: Run** `npm test` → Expected: the two new tests FAIL, the rest pass.
- [ ] **Step 5: Edit `master.json`** with this exact copy:
  - Voy bullet 4 (replaces "Extended self-serve…"), `source: "user:confirmations"` (one source per bullet; the Lighthouse fact also stays in the LinkedIn evidence): "Gave designers self-serve with two Figma plugins: one pushes token values to GitHub as web variables in the code; one raises an issue on any page change for AI to decide what to build. 100 in every Lighthouse category."
  - samothraki bullet 1: "Wrote its PHP booking engine, live on samothraki.com: availability, pricing, Stripe checkout, cancellations, host accounts and iCal sync."
  - New samothraki bullet at index 2, `source: "repo:samothraki"`, `keepAfterPrevious: true`: "Offer the engine to other businesses as a white-label product: hosts paid to their own Stripe accounts, a commission per stay, calendars synced with Airbnb and Booking.com, never double-booked."
  - Former bullet 2 (now 3), keeps `keepAfterPrevious`: "Rebuilt it from Webflow in Astro, TypeScript and Tailwind, with a public style guide, tested with Vitest, Playwright, axe and PHP tests."
- [ ] **Step 6: Remap variant orders** for the inserted index 2: ashby and synthesia `samothraki: [0,1,2,3,4,5]`; tldraw `samothraki: [4,0,1,2,3,5]`.
- [ ] **Step 7: Run** `npm test` → Expected: all pass (58 + 2).
- [ ] **Step 8: Rebuild** master and every variant (`node build-variants.mjs` for each slug in `content/variants/`, Figma included); check each PDF is ≤ 3 pages with `pdfInfo`, and `node export-md.mjs content/master.json ~/career-ops/cv.md`.
- [ ] **Step 9: Commit** (check `git diff --cached | grep '^+'` for contact details first):
  `git commit -m "CV: booking engine as a white-label product; Voy's two Figma plugins"`.

### Task 2: Booking engine screenshots

**Files:**
- Create: `public/work/booking-engine/{stay,host}.webp` (+ `quote.webp` if the stay page's booking card is a separate view)
- Scratch only (not committed anywhere): a capture spec and config in the session scratchpad.

**Interfaces:**
- Produces: image paths used by Task 3: `/work/booking-engine/stay.webp`, `/work/booking-engine/host.webp`.

- [ ] **Step 1: Guest side, public page.** Capture a public samothraki.com stay page that shows the Book direct card with calendar and price, at 1440×900, no sign-in, no click on pay. Convert with sharp: width ≤ 1600, webp quality 72.
- [ ] **Step 2: Host side, local test run.** In `~/ShipStudio/samothraki.com`, without changing tracked files: build `dist`, then run a scratch Playwright config that reuses `playwright.engine.config.ts`'s `webServer` (`php -S 127.0.0.1:8787 -t dist scripts/engine-e2e-router.php`), its global setup, and `E2E_OFFLINE=1`. Sign in on `/en/host` as `host@example.com` with the code from `E2E_DIR/mails.txt` (as `tests/e2e-engine/host-closes-night.spec.ts` does), and capture the host page at 1440×900 (and 390×844 if it reads better on a phone).
- [ ] **Step 3: If the local run fails** (missing PHP extension, build error), stop and ask the owner; do not touch `.env` or any key.
- [ ] **Step 4: View every image** before saving it: only the test stay, `host@example.com`-level data, no real names, emails or phones. Expected: `git -C ~/ShipStudio/samothraki.com status --porcelain` is empty afterwards.

### Task 3: Content: seven case studies

**Files:**
- Modify: `src/content/case-studies.ts`, `src/content/cv.json` (via `npm run cv:export`)
- Test: `tests/unit/content.test.ts`, `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: Task 1's `cv.json`; Task 2's images.
- Produces: `CaseStudy.diagram?: "voy" | "booking"`; slug `booking-engine`; order `voy, booking-engine, samothraki, eucalyptus, trainline, zebra, alexandroupolis`.

- [ ] **Step 1: Branch.** In the portfolio: `git switch -c ui-fixes-case-studies`. Run `npm run cv:export`.
- [ ] **Step 2: Update the tests first:**
  - content: rename to "are the seven chosen: AI Code Components, the booking engine, then samothraki.com" with the order above.
  - content: new "the booking engine is offered as white-label, never sold": `kind === "Product"`, `cvRole === "samothraki"`, `diagram === "booking"`, images ≥ 2, the joined text matches `/white-label/` and does not match `/\bsold\b|\bclients?\b|\d+ ?%/`.
  - content: new "Voy names the two Figma plugins": `did` joined matches `/two Figma plugins/` and does not match `/pull request.*plugin|Linear.*plugin/i`.
  - e2e: add `/work/booking-engine/` to `pages`; "leads the case studies…" expects 7 cards, card 0 contains "Voy", card 1 contains "Booking engine"; "each page links on to the next" clicks `Next: Booking engine` from Voy; new "the booking engine shows its screens and links to samothraki.com".
- [ ] **Step 3: Run** `npm test` → Expected: the changed/new tests FAIL.
- [ ] **Step 4: Edit `case-studies.ts`:**
  - Header comment: every claim is in the CV's evidence files, the main ones on the CV.
  - Voy `did`: replace "Extended self-serve from marketing (pages) to designers (components)." with the plugins line in the owner's words.
  - New `booking-engine` entry, second: title "Booking engine", org "samothraki.com", kind "Product", role/dates from the samothraki CV role, summary naming it live on samothraki.com and offered to other businesses as a white-label product; `problem` = the why-built public wording; `did` from the CV bullets (availability and pricing, Stripe checkout with hosts paid to their own accounts and a commission set per stay, cancellations, host page in English and Greek on a phone, calendars synced with Airbnb and Booking.com, applications become draft listings the owner approves, never double-booked); `proof` = live on samothraki.com with guests booking and paying through it, tested with PHP and Playwright tests; `links` = "Visit samothraki.com"; `images` from Task 2; `diagram: "booking"`.
  - samothraki: drop the booking engine from `did`; add "Bookings run on its own engine" with an in-site link to `/work/booking-engine/` (as a `links` entry), and "See the style guide" → `https://www.samothraki.com/style-guide`.
- [ ] **Step 5: Run** `npm test && npm run build && npm run test:e2e` → Expected: content and order tests pass (drawing tests come in Task 5; the booking `diagram` renders nothing until then).
- [ ] **Step 6: Commit** `git commit -m "Case studies: the booking engine as its own product; Voy's two Figma plugins"`.

### Task 4: Layout fixes

**Files:**
- Modify: `src/app/work/[slug]/page.module.css`, `src/components/Footer.module.css`, `src/components/Nav.module.css`, `src/app/page.module.css`
- Test: `tests/e2e/site.spec.ts` (new `describe("layout")`)

- [ ] **Step 1: Write the failing tests** (at 1470×900 unless noted):
  - "case study blocks share one measure": on `/work/voy/`, the left edges of the header, every `section` and every `figure` in `main article` are equal (±1px), and their right edges are ≤ the header's.
  - "the next link sits close to the footer": `footer.top − nav[aria-label="Case studies"].bottom` ≤ 160.
  - "the footer heading clears the photo": the footer heading's right edge ≤ footer.left + 0.45 × footer.width.
  - "the first case card spans the row": on `/`, card 0 width ≥ 0.95 × the grid's width, cards 1–6 pair up (cards 1 and 2 share a top).
  - "the top bar fits a phone" (375×812): Contact's left − the last nav link's right ≥ 12.
- [ ] **Step 2: Run** `npx playwright test -g layout` → Expected: FAIL.
- [ ] **Step 3: Fix:** one article measure of `64rem` for header, sections and figures, with running text capped at `65ch` inside it; `.next` bottom padding to `var(--space-8)` and the footer's `min-height: 70vh` removed in favour of padding; footer heading `max-width` limited so it stays in the left 45% from 992px up, with the photo behind (`z-index`); nav gaps tightened under 400px; home grid first card `grid-column: 1 / -1`.
- [ ] **Step 4: Run** `npm run build && npm run test:e2e` → Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "Layout: one measure on case studies, no gap above the footer, heading clears the photo"`.

### Task 5: Drawings

**Files:**
- Create: `src/components/drawings/PipelineStrip.tsx`, `AgentLoop.tsx`, `PluginPanel.tsx`, `IssueCard.tsx`, `MoneyFlow.tsx`, `drawings.module.css`
- Modify: `src/app/work/[slug]/page.tsx`, `src/components/CaseCard.tsx`, `src/components/CaseCard.module.css`
- Delete: `src/components/VoyDiagram.tsx`, `VoyDiagram.module.css`
- Test: `tests/e2e/site.spec.ts`, `tests/unit/drawings.test.ts`

**Interfaces:**
- Produces: `PipelineStrip({ compact?: boolean })`, `AgentLoop()`, `PluginPanel()`, `IssueCard()`, `MoneyFlow()`, each returning a `<figure>` with an `h3` title (none when `compact`).

- [ ] **Step 1: Write the failing tests:**
  - unit "drawings use brand colours only": `drawings.module.css` has no `#hex`, `rgb(` or `hsl(` literals.
  - e2e "the Voy page draws the pipeline, the loop and the two plugins": headings "From Figma to tested code", "The agent loop", "The two Figma plugins" are visible; `main img` count 0; the text "Figma link", "Corrective brief", "Webflow", "React", "Next.js", "Astro" and "Push to GitHub" is present as text.
  - e2e at 375×812 "the pipeline stacks on a phone": the pipeline's step elements share one left edge.
  - e2e "the booking engine draws where money and nights go": heading "Where the money and the nights go" visible; text "Stripe", "Airbnb", "Booking.com", "never double-booked".
  - e2e "the AI Code Components card shows the drawing": card 0 contains an `svg` or the compact strip, and no `img`.
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Build the components.** Content, placeholder only:
  - `PipelineStrip`: Figma frame with token swatches and a "Figma link" → "Corrective brief" → tokens (Figma variables and modes) → components (atomic, slot-based) → one source, four outputs (Webflow, React, Next.js, Astro) → checks (Playwright visual regression, pixel-diff, token checks), as one row ≥ 992px, wrapping to two even rows 768–991px, one column below.
  - `AgentLoop`: Linear and Slack (the task queue) → Claude (the brain, under global rules) → GitHub (the memory: issues and pull requests) → status back to Linear and Slack, drawn as a circle.
  - `PluginPanel` (title "The two Figma plugins", holds `IssueCard` beside it): a drawn plugin panel "Token values → web variables → Push to GitHub"; `IssueCard`: "Page changed → AI decides: build or skip". Both drawn as ways in from Figma, beside the Figma link.
  - `MoneyFlow` ("Where the money and the nights go"): guest pays on Stripe → host's share to the host's own Stripe account; samothraki.com keeps a commission set per stay; calendars in step with Airbnb and Booking.com; never double-booked.
  - Case page renders `PipelineStrip`, `AgentLoop`, `PluginPanel` for `diagram === "voy"`, `MoneyFlow` for `"booking"`, under "How it works". `CaseCard` renders `<PipelineStrip compact />` when there is no cover.
- [ ] **Step 4: Run** `npm test && npm run build && npm run test:e2e` → Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "AI Code Components and booking engine drawn for the site"`.

### Task 6: Check, preview, hand over

- [ ] **Step 1:** `npm run lint && npm test && npm run build && npm run test:e2e` → Expected: all pass, `check-out` reports no phone or email in `out/`.
- [ ] **Step 2:** Screenshots of `/`, `/work/voy/`, `/work/booking-engine/`, `/work/samothraki/` at 1470 and 390 from the local build (`node scripts/serve-out.mjs`, or `scripts/screenshots.mjs` if it covers these), for the owner.
- [ ] **Step 3:** Deploy dry run (`scripts/deploy.sh` without `--live`) → Expected: lists the changed files, uploads nothing.
- [ ] **Step 4:** Ask the owner to look at the preview; the live upload and any push wait for them.
