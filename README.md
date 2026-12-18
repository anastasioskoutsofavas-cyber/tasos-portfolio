# tasos.outboxed.net

The portfolio of Anastasios (Tasos) Koutsofavas, AI-first Design Engineer, London.

Next.js (App Router), React and TypeScript, exported as static files and served by Apache.
It rebuilds the earlier Webflow portfolio in code and keeps its look: the same colours, type scale,
gutters and blue project panel, now with Inter loaded properly.

## How it's built

- **Design tokens** live in [`src/tokens/tokens.ts`](src/tokens/tokens.ts), typed and in one place.
  `tokensToCss` turns them into CSS custom properties in the page head, and the
  [design-system page](src/app/design-system/page.tsx) renders its documentation from the same
  object, so the docs can't drift from the code. Contrast for every text pair is checked by test.
- **Content** is typed data: the 35 projects ([`projects.ts`](src/content/projects.ts)), six case
  studies ([`case-studies.ts`](src/content/case-studies.ts)) and the CV ([`cv.json`](src/content/cv.json),
  exported from a private, evidence-sourced master CV with contact details and source ids removed).
  A test checks each case study's role and dates against the CV.
- **No JavaScript needed for the interactions.** A project's screenshot shows on hover or keyboard
  focus with CSS alone. Visited projects are struck through, as on the original site.
- **No motion yet.** `tokens.motion` is reserved for it.

## Commands

```bash
npm run dev          # local preview
npm test             # unit tests (Vitest)
npm run build        # static export to out/, then fails if any contact detail reached it
npm run test:e2e     # browser tests on out/: axe, 375px layout, Inter, behaviour
npm run cv:pdf       # after a build: prints the CV page to its PDF in public/downloads/
scripts/deploy.sh    # dry run of the upload; --live uploads (FTPS, credentials in .env)
```

The CV's PDF is kept with the site, so the preview serves it too. When the CV changes, a browser test fails
until the PDF is made again: `npm run build`, `npm run cv:pdf`, then build once more so the link shows its size.

Images: `npm run images -- <export images folder>` converts the project previews;
`node scripts/screenshots.mjs` retakes the live-site screenshots.
