# Portfolio rebuild: design (2026-12-16)

## Intent
Anastasios (Tasos) Koutsofavas's portfolio, rebuilt in code. It is for people hiring
Design Engineers and design-systems engineers. It has to show taste, design systems
and product work in under a minute. The code itself is public proof of production
React and TypeScript. It replaces the Webflow site at tasos-kapa.webflow.io.

## Decided by the owner
- **Stack:** Next.js (App Router), React, TypeScript, in a public GitHub repo.
- **Look:** the current site's look. Blue `#2529d8`, ink `#181428`, paper `#f4f3f1`.
  Heavy display headings, the blue work panel with 35 projects, and a screenshot on
  hover. The font is **Inter**, loaded properly (the Webflow site declared Inter but
  never loaded it).
- **Case studies, six, in this order:**
  1. Voy
  2. samothraki.com
  3. Eucalyptus
  4. Trainline
  5. Zebra
  6. alexandroupolis.com
- **Voy is written description only,** because the work belongs to Voy: no screens and
  no code. Diagrams drawn for the portfolio are fine. The others can show their real
  sites, live or from the owner's exports.
- **No motion for now.** Motion may be added to the whole site later, so components
  and tokens leave room for it.
- **Hosting:** shared hosting with a Plesk panel, as static files at **tasos.outboxed.net**.
  - The deploy is a dry run by default.
  - Only the owner runs the live upload.
- **Old client sites:** re-hosted publicly on outboxed.net later, from the owner's
  Webflow exports. Each upload, DNS change or redirect change gets its own approval.
- **Last phase, idea kept for the end:** an app that serves a different version of
  the site, depending on the technology and the look and feel the hiring company
  wants.

## Pages
- **`/` (home):**
  - Fixed nav.
  - Hero statement.
  - Case-study cards: Voy and samothraki.com first.
  - Blue work panel listing all 35 projects. A screenshot shows on hover and on
    keyboard focus.
  - Footer.
- **`/work/<slug>/`:** six case studies. Each covers:
  - the problem
  - what was done
  - the proof
  - where to see it
  - role and dates, worded exactly as on the CV
- **`/design-system/`:** this site's tokens and components, rendered from the token
  source.
- **`/cv/`:** built from a stripped export of the master CV. It never shows a phone
  number.
- **`404`.**

## Constraints
- **Static export:** `output: 'export'` and `trailingSlash: true`. No image
  optimisation server, so images are pre-sized at build time. No `cacheComponents` or
  `partialPrefetching`, which static export doesn't support.
- **Privacy:**
  - No phone number anywhere: in pages, the repo or its history.
  - No contact file from the private CV repo is ever read or copied.
  - A test fails the build if the phone number shows up in `out/`.
- **Claims:** every claim matches the CV and can be defended in an interview.
  - Allowed: "Matched Figma with 100% accuracy … proved by Playwright visual
    regression".
  - Not allowed: anything that doesn't appear on the CV.
- **Accessibility:**
  - Visible focus rings (mint `#1cf1a5`).
  - Hover previews also open on focus.
  - axe check on every page.
- **Old site's signature kept:** visited project links get a line-through. Browsers
  only let `:visited` change colours, so the line-through is always there and its
  colour turns from transparent to visible on `:visited`.

## Approaches considered (hosting)
- **A. Static files on the existing shared host (chosen).**
  - Pros: one host for the portfolio and the re-hosted client sites, no new accounts,
    and the same deploy pattern as samothraki.com.
  - Cost: no preview link for each change.
- **B. Vercel.**
  - Pros: a preview for each change and automatic deploys.
  - Costs: a new account, a DNS change, and hosting split across two companies.
- **Dropped: Astro.** It defeats the point, which is visible React and Next.js work.

## Tokens
- **Source:** `src/tokens/tokens.ts`, typed, the single source of truth.
- **Output:** a build step writes `src/app/tokens.css` (CSS custom properties).
- **Groups:**
  - colour
  - type: the display scale is 32/40, 40/48, 48/56, 56/64 and 72/80 at breakpoints
    ≤767, 768–1279, ≥1280, ≥1440 and ≥1920
  - space
  - radius
  - breakpoints
  - focus
  - motion: reserved and empty for now

## Left to the builder
Component breakdown, file layout, test tooling (Vitest plus Playwright with axe) and
image sizes.
