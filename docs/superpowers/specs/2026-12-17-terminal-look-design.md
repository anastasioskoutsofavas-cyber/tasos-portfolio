# Terminal look: design (2026-12-17)

## Intent
The site should look like the owner's word-ASCII identity and like the tools he works in: a
terminal. The portfolio claims design engineering, and the look should show it. This is the
first of three pieces the owner ordered: the look, then the contact form, then one source of
components for every framework.

## Decided by the owner
- **JetBrains Mono for every word on every page.** Inter goes. This includes Euroglass's name,
  which the original site set in Trebuchet.
- **Prompt + cursor.** Section headings become prompt lines, with a block cursor after each
  page's headline.
- **Dark mode in the brand ink, following the device's setting.**
  - The surface is ink `#181428` and the text is paper `#f4f3f1`.
  - The blue work panel keeps its light text.
  - The portrait's letters are light on dark.
- **Accent on dark: a lighter brand blue, `#8e90ff` (6.5:1 on ink).** Links, the nav's current
  page and the outline pills use it. The brand blue is 2.0:1 on ink, too dark to read.
- **The "All projects" title goes** (done in df3c9c9). The home page has no visible section
  heading.

## Goals
- Every page reads as one mono, terminal-like system, in light and dark.
- Dark mode is complete. Every page, drawing and the portrait work in it, with every text pair
  at 4.5:1 or more (3:1 for large text and UI marks).
- Screen readers hear the same headings and names as before. The prompt and cursor are
  decoration.

## Non-goals
- No theme switch. The device's setting decides.
- No change to any wording. The PDF CV, which comes from the master CV, is untouched.
- No new motion beyond the cursor blink.

## Anti-goals
- A dark mode that only swaps two colours: blue text on ink, ink text on the blue panel, or a
  photo-negative portrait.
- Prompts that screen readers read out, or that change the headings' accessible names.
- Diagrams whose boxes no longer fit their words.

## Approaches considered
- **Dark accent.** A lighter brand blue (picked: blue keeps meaning "link" in both modes), or
  mint `#1cf1a5` (the most terminal-like, but it is the portrait's highlight and sits beside
  the green status dot, so links would stop standing apart).
- **Portrait on dark.** Flip the letter strengths inside the face, so it still reads as him
  (picked), or keep the strengths and get a photo negative, with glowing hair and shadows and
  a dark face.
- **Weights.** Collapse the ladder to the three JetBrains weights already served, 400, 700 and
  800 (picked: no new files, and the same ladder as the portrait), or serve the light, medium
  and semibold weights too, three more files for small differences in mono.

## The design
- **Type**
  - JetBrains Mono 400, 700 and 800, self-hosted as now, become the site's only font. The
    next/font Inter load goes.
  - Body text is 400. Names, headings and pills are 700. The display headline and nav are 800.
  - The display sizes stay. The display's -0.02em letter spacing goes: mono looks cramped
    tight.
  - The 700 stays preloaded, now on every page, because body text needs it too.
- **Prompt lines**
  - Each visible section heading (h2) gets a muted prompt before it, naming the page:
    `~/work/voy %`, `~/cv %`, `~/system %`.
  - The prompt is drawn by CSS from a data attribute or custom property, never text in the
    heading, so the accessible name is unchanged.
- **Cursor**
  - A block cursor after the last word of each page's h1, about one character wide and the
    text's height.
  - It blinks at a terminal's rate (on and off, about 530ms each), in `tokens.motion`, as the
    project's motion rule asks.
  - Under reduced motion it is solid and still. It is hidden from screen readers.
- **Dark mode**
  - `prefers-color-scheme: dark` redefines the colour roles, not the brand names.
  - Pages use roles: surface, text, muted text, accent, panel, text on the panel, rule lines.
    The brand colours stay in the tokens for the places that mean the brand itself.
  - The nav bar is the ink surface. The blue panel and the solid Contact pill are unchanged
    (paper on blue is 7.9:1).
  - The focus ring on dark is paper. Mint stays the on-blue ring.
- **Drawings and diagrams.** Dark versions from the same roles: raised-ink boxes, paper names,
  lighter muted lines, mint and blue accents checked for contrast. No literal colours, as now.
- **Portrait**
  - On dark, letters draw in light colours: ink letters become paper, and skills use the
    lighter blue.
  - Strengths are flipped inside the face, so it reads as a positive.
  - The engine rebuilds its glyph atlas when the colour scheme changes while the page is open.
  - Dark still images at 600, 800 and 1200 show before the canvas draws, chosen by
    `prefers-color-scheme`.
- **Diagrams in mono.** Every box is re-measured for JetBrains Mono, which has a fixed
  0.6em advance, and the diagrams re-laid out. The existing rule tests (no overlaps, fits the
  board) must stay green.
- **Style guide.** It documents the font, the weights, the prompt and cursor, and both colour
  sets with their contrast numbers.

## Constraints
- Next.js 16 static export, CSS Modules, tokens rendered as CSS custom properties. Read the
  Next docs in node_modules before using an API.
- The contrast test and the colour-literal tests cover the new pairs and files.
- Reduced motion stops every animation, as now.
- Nothing goes live without the owner's go-ahead. The work stays on the `terminal-look`
  branch until then.

## Left to the builder
- The exact dark roles for muted text, rules, tints and diagram fills, checked by the
  contrast test.
- How strengths are flipped inside the face: from the grid's mask, or as a separate dark
  grid.
- How the dark stills are made: rendered from the site's own engine in a headless browser.
- The nav's fit on the smallest phones in mono, and any size step it needs.
