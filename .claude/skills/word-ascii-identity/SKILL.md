---
name: word-ascii-identity
description: Turn any image into Tasos Koutsofavas's word-ASCII identity style (pictures drawn with words from his profile, JetBrains Mono, brand palette). Use when he gives an image to convert to ASCII, a word portrait, a cover, banner, avatar or hero grid.
---

# Word-ASCII identity

Tasos Koutsofavas's visual identity draws pictures with words from his profile. The image sets how strong each letter is. The word sets its colour. The engine in `engine/` does all of this. Use it every time, and never hand-tune a one-off renderer, so every image stays one system.

Statement: **AI-first Design Engineer bridging the gap between design and development.** Every word stream opens with it.

## The standard (do not change without Tasos)

| | Rule |
|---|---|
| Typeface | **JetBrains Mono** (SIL OFL 1.1, bundled in `engine/fonts`). It is the brand mono everywhere: images, web hero, UI code text. |
| Weight | Preset `light`: Regular, Bold above 0.35, ExtraBold above 0.55, ExtraBold with a 1px hairline above 0.75 (measured at a 28.4 px letter). Never use fake bold strokes beyond that. Never go heavier unless Tasos asks. |
| Tone | CLAHE 3 + bilateral smoothing, normalised inside the subject mask. No edge or outline boost by default. |
| Strength | `v = clip((darkness − 0.12) / 0.7) ^ 1.5`. Letters below **0.03** are hidden; faint "ghost" letters stay, which is part of the look. |
| Grid | Cell width = 0.62 × line height. The avatar uses 72 rows at 2048 px. All renders are drawn at that letter size and scaled, so weight is the same at any output size. |
| Palette | paper `#f4f3f1` · ink `#181428` · ink-3 `#5f5b6b` · blue `#2529d8` · green `#34bf49` · mint `#1cf1a5` |
| Colour | Statement, name and role in ink. Skills in blue. Clients in green. Separators ` · ` in ink-3. Colour appears only in the mid-tones; the darkest letters fall back to ink so the form holds. Letter colour = `paper + (colour − paper) × (0.03 + 0.97v)`. |
| Mint | Accent only: one spark (e.g. between the two hands) or the hover highlight on the web. Never as letter colour. |
| Words | Only the lists in `engine/identity.json`, taken from his LinkedIn profile and his statement. Never invent, reword or add a client or skill. Clients appear as text only, never as logos. |
| Covers | Full-bleed image, no extra typography. The words in the image are the only text. |

Streams in `identity.json`: `default` (statement, name, roles, skills, clients) for a single subject. Use `design` and `development` for two-subject compositions, left to right.

## Procedure

1. **Install once:** `pip install numpy opencv-python-headless pillow`. Add `rembg onnxruntime` if you need `--mask person` or `--mask object`.
2. **Choose the mask:**

   | Image | Mask |
   |---|---|
   | Photo of a person | `person` |
   | One object on a plain background | `object` |
   | PNG cut-out | `alpha` |
   | Pale subject on a pale ground (fresco, skin on cream) | `warm`, or a hand-made mask PNG passed as a path |
   | Fill the frame | `none` |

3. **Crop to the subject** with `--crop x0,y0,x1,y1` so the composition fills the output.
4. **Render with the preset for the job:**

   | Job | Command flags | Export |
   |---|---|---|
   | Avatar / favicon source | `--size 2048x2048 --rows 72` | 2048 PNG, plus a 400 JPG |
   | LinkedIn cover | `--size 3168x792 --rows 84` (`--fit stretch` if the crop is already 4:1) | 1584×396 JPG at quality 95, plus the @2x PNG |
   | Two subjects | add `--regions design,development --spark` | |
   | Pale subject losing its edge | add `--outline 0.32`–`0.45` (a soft one-letter contour) | |
   | Web hero grid | the avatar preset; ship `<out>.grid.txt` (116×72) with `ascii-portrait.js` | |

   The LinkedIn cover is 1584×396, JPG/PNG only, no animation. On desktop the avatar covers the lower left (about x 0–300 at 1×), so keep the focal point in the centre.

   Example: `python3 engine/wordascii.py in.jpg out.png --mask person` (defaults: 2048×2048, 72 rows, `--weight light`).

5. **QA. Look at every output before delivering it:**
   - At 1× (thumbnail), the subject must read at a glance. If the silhouette fades, add `--outline`. If it looks busy, raise `--cut` to 0.06–0.1.
   - Zoom to 100%: the words must be legible, and the statement must appear somewhere readable.
   - Weight: run `python3 engine/ink.py reference/benchmark-avatar.png out.png`. With the coloured `default` stream, portraits land at about **60–75%** of the benchmark (name-only, black ink: about 72%). Above 80% is too heavy, which Tasos has rejected twice.
   - Compare with `reference/standard-portrait.png` and `reference/standard-cover.jpg`. A new image should look like it belongs to the same family.
6. **Deliver** the image plus a preview in context (e.g. a LinkedIn mock-up) when it is for a profile. Don't upload or publish anything on his behalf without his explicit yes. Show him first.

## Web use (ascii-portrait.js)

- Load JetBrains Mono 400/700/800 (self-host woff2 or `@fontsource/jetbrains-mono`, `font-display: swap`). Preload only the 700 file.
- The font stack is `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- The JS weight ladder mirrors `light`. CUT is 0.03.
- Colours come from CSS variables `--paper --ink --ink-3 --blue --green --mint`. Never hard-code hex values in components.

## Presets you may see

- `light`: the identity default.
- `lighter`: gamma 1.0, about 10% lighter again and flatter. Use only behind text.
- `avatar`: reproduces the first approved avatar (DejaVu Sans Mono, bold + strokes). Reference only. Needs DejaVu installed.
