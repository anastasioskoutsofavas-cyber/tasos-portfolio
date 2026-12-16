# Portfolio: UI fixes, AI Code Components visuals, booking engine page (2026-12-16)

## Intent
The portfolio is the first thing a hiring manager opens from an application. For a
Design Engineer, a broken layout on it costs more than anywhere else. This round fixes
what looks broken, gives the AI Code Components (Voy) case study real visuals instead of
rows of boxes, and adds the samothraki.com booking engine as its own case study, because
it is a product offered to other businesses, not just a feature of the island guide.

## Decided by the owner (2026-12-16)
- Fix the site's UI first; the job applications wait (the Figma form stays filled in,
  unsent).
- The two Figma plugins built at Voy belong in the AI Code Components case study:
  1. A plugin the design team uses that turns Figma token values into web values,
     writes them into the code's variables and pushes them to GitHub.
  2. A plugin that watches a Figma page: any change by anyone raises an issue, so the
     AI can check it and decide whether to build it.
- The booking engine gets its own case study, second on the home page, after AI Code
  Components. The owner offers it to other businesses as a white-label product.
- It is live on samothraki.com, where guests can book and pay through it.
- Keep the samothraki.com and alexandroupolis.com repos private. Show how things work,
  never the code.
- Link the samothraki.com style guide (https://www.samothraki.com/style-guide) from the
  samothraki.com case study.
- Still no motion.

## Goals
1. **Fix five visible problems** (seen 2026-12-16 at 1470px and 390px):
   - The "From Figma to tested code" diagram wraps: five boxes, an arrow pointing at
     nothing, box 6 alone on a second row. (Replaced by the new drawings, below.)
   - A large empty gap between "Next: …" and the footer on every case study.
   - The footer heading "Hiring a Design Engineer? Let's talk." runs into the rock image.
   - Case study text sits in a narrow column while the diagrams run wider, so the edges
     don't line up. Every block of a case study uses one measure.
   - On a phone the top bar is tight next to Contact: give it room.
2. **AI Code Components visuals,** drawn for this site:
   - The pipeline as one strip: a Figma frame with token swatches → the two plugins →
     code → a pass/fail visual check (Playwright, pixel-diff, token checks).
   - The agent loop drawn as a circle: Linear and Slack (task queue) → Claude (the brain,
     under global rules) → GitHub (the memory: issues and pull requests) → status back
     to Linear and Slack.
   - A drawn plugin panel: "Token values → web variables → Push to GitHub".
   - A drawn issue card: "Page changed → AI decides: build or skip".
   - The home card for AI Code Components uses a compact version of the pipeline strip
     instead of today's flat blue box with outlined labels.
3. **A booking engine case study** (slug `booking-engine`, title "Booking engine" unless
   the owner names the product), kind "Product", org "samothraki.com":
   - Screenshots of the guest booking steps and the host page.
   - A drawing of where a guest's money and nights go: the guest pays on Stripe; the
     host's share goes to the host's own Stripe account; samothraki.com keeps a commission set per stay;
     calendars stay in step with Airbnb and Booking.com; a night is never sold twice.
   - Why it was built: it replaced a booking system whose marketplace, card payments and
     pricing rules were paid add-ons, and no open-source option ran a marketplace of nights.
4. **samothraki.com case study refocused** on the guide, its design and its style guide,
   with a "See the style guide" link and a line linking to the booking engine page.

## Non-goals
- No change to the other case studies' content, the CV page or the design system page,
  beyond the shared layout fixes.
- No motion, no new fonts, no new colours.
- No public code from samothraki.com, alexandroupolis.com or Voy.
- The interviewer showcase repo is a later, separate piece of work.

## Anti-goals (a failure even if it builds)
- Anything that reads as Voy's product: no Voy name inside the drawings, no Voy screens,
  colours, copy or code. Drawings use made-up placeholder content.
- Any claim the CV doesn't make. The header of `src/content/case-studies.ts` says every
  claim is on the CV; that stays true.
- Overclaiming the booking engine. The page says it is live on samothraki.com, where
  guests can book and pay through it, and "offered to other businesses as a white-label
  product". It never says it has been sold or has clients.
- Security or vendor detail on a public page, and endpoint or file names.
- Real people's data in screenshots: no host's or guest's name, email or phone.

## Constraints
- The repo is public and the site is static (Next.js `output: export`), hosted at
  tasos.outboxed.net. Only the owner runs the live upload.
- Brand: blue `#2529d8`, ink `#181428`, paper `#f4f3f1`, Inter. Every text pair passes
  WCAG AA (the contrast test).
- Existing checks stay green: axe has no serious problems, no sideways scroll at 375px,
  one h1 per page, no phone number or email on any page.
- The Voy page keeps zero `<img>` in `main`: the drawings are inline SVG or HTML
  components, never image files.
- CV rules (jobhunter/cv): each bullet ≤ 220 characters, at most six bullets per role,
  each claim sourced in `cv/content/sources/`. Variants reorder Voy's six bullets, so
  Voy keeps exactly six.
- Screenshots of the booking engine come from samothraki.com running locally, with the
  project's own engine test stay. Never from production: that would mean signing in as
  a host or starting real Stripe sessions.

## Approaches considered
- **Fix the layout only, keep the box diagrams.** Cheapest, but the AI Code Components
  page would stay the weakest page on the site while being the strongest story.
- **Drawn illustrations as inline SVG/HTML components (chosen).** They look made rather
  than generated, scale crisply, keep the Voy page free of images, and reuse the site's
  tokens.
- **Mock-up screenshots made in Figma and exported as images.** Closer to real UI, but
  they would break the Voy "no images" rule and test, and read as Voy's screens.
- For the booking engine: **its own case study (chosen)** vs. a longer section inside
  samothraki.com. Its own page fits a product offered to other businesses, and gives
  product-engineer readers a page that is only about the hard parts.

## How the CV changes first (claims before copy)
1. Voy: rewrite the fifth bullet in place ("Extended self-serve…") to name the two
   plugins and keep "Scored 100 in every Lighthouse category" (≤ 220 characters).
   Voy stays at six bullets, so no variant's bullet order breaks.
2. samothraki.com: extend the booking engine bullet with what the repo shows (host
   payouts to the host's own Stripe account, a night never sold twice, iCal sync with
   Airbnb and Booking.com, applications become draft listings) and the white-label
   offer. Add those facts to `cv/content/sources/repo-2026-12-16.md` (id `samothraki`);
   the white-label offer is in `user-2026-12-16.md`.
3. Run the CV tests, rebuild the master and the variants (Figma's first; its
   application re-attaches the new CV), then `npm run cv:export` in the portfolio.
4. Only then write the portfolio copy.

## Tests that change on purpose
- "are the six chosen, Voy and samothraki.com first" → seven case studies, in this
  order: voy, booking-engine, samothraki, eucalyptus, trainline, zebra, alexandroupolis.
- The e2e "leads the case studies with…" test and "each page links on to the next case
  study" (Voy's next is now the booking engine).
- New: the booking engine page shows screens, links to samothraki.com, says it is
  offered as a white-label product, and contains neither "sold" nor "clients", nor a
  phone number or email.
- "word the role and dates exactly as the CV does": the booking engine uses
  `cvRole: "samothraki"`, so its role and dates are the samothraki.com role's
  ("AI-first Design Engineer", "Feb 2025 – Present"). (Builder's call, recorded here:
  no separate CV role for the engine.)

## Left to the builder
- The exact drawing style within the brand: line weight, corner radius, how much colour.
- Layout values for the shared measure, the footer and the "Next" block.
- Which screens of the booking flow to capture, within the rules above.
- The wording of the new copy, within the CV's claims.

## Settled after the builder check (builder's calls, marked for the owner to check)
- **Where claims live.** Every claim on a case study page is in the CV's evidence files
  (`cv/content/sources/`); the main ones are also CV bullets. The header comment in
  `case-studies.ts` is updated to say so.
- **Facts read from the samothraki.com code (2026-12-16)** and added to
  `repo-2026-12-16.md` (id `samothraki`) before the CV step: an application becomes a
  draft listing the owner approves; calendars import from Airbnb and Booking.com and
  alert on clashes; the engine itself never double-books a night; each stay has its own
  commission; the host's share is paid to the host's own Stripe account; the public
  style guide shows the design tokens, light and dark themes and contrast ratios.
- **Commission:** the page says "a commission set per stay", with no rate. The code sets
  it per stay, and a rate would read as a price to businesses considering the product.
- **Why it was built, public wording:** "It replaced a booking system whose marketplace,
  card payments and pricing rules were paid add-ons, and no open-source option ran a
  marketplace of nights." Source: the engine's design document of 2026-11-29. The old
  system isn't named.
- **"Never double-booked",** not "never sold twice", on the page and on the CV.
- **samothraki.com gets a sixth CV bullet** for the engine as a product (live on
  samothraki.com, offered as white-label, host payouts, calendar sync, no double
  bookings). The variants that set samothraki.com's bullet order (ashby, synthesia,
  tldraw) get it appended, after the bullets pinned together.
- **Voy's fifth bullet** names the two plugins and keeps "Lighthouse 100 in every
  category"; "from marketing (pages)" drops to fit 220 characters. The exact words wait
  on the plugin answers below, and the owner sees them before the CV is rebuilt.
- **"With its own public style guide"** joins the samothraki.com rebuild bullet if it
  fits in 220 characters; otherwise it stays in the evidence file only.
- **Screenshots:** the guest's steps from public stay pages on samothraki.com (no
  sign-in, stopping before payment); the host page from a local run with the engine test
  stay. If the local run can't show the host page, ask the owner before going further.
- **The pipeline drawing keeps** the Figma link as the way in, the corrective brief, and
  the four outputs (Webflow, React, Next.js, Astro); the plugins go where the owner's
  answers put them.

## Owner's answers (2026-12-16)
- The owner approved the calls above ("ok nice continue").
- The plugin details (same flow or a second way in; commit or pull request; GitHub
  issue or Linear ticket) were not given. So the drawings and copy go only as far as the
  owner's own words: the token plugin "translates Figma token values into web values,
  adds them to the variables of the code and pushes them to GitHub"; the page watcher
  "raises an issue on any change, so the AI can check it and decide whether to build
  it". Both are drawn as two ways in from Figma, beside the Figma link, feeding the same
  agent loop. Nothing says "pull request", "GitHub issue" or "Linear" about the plugins.
- No product name: the page is called "Booking engine".
