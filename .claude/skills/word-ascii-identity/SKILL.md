---
name: word-ascii-identity
description: Turn any image into Tasos Koutsofavas's word-ASCII identity style (pictures drawn with words from his profile, JetBrains Mono, brand palette). Use when he gives an image to convert to ASCII, a word portrait, a cover, banner, avatar or hero grid.
---

# Word-ASCII identity

Tasos Koutsofavas's visual identity draws pictures with words from his profile. The image sets how strong each letter is. The word, or the background gradient, sets its colour. The engine in `engine/` does all of this. Use it every time, and never hand-tune a one-off renderer, so every image stays one system.

Statement: **AI-first Design Engineer bridging the gap between design and development.** Every word stream opens with it.

## The standard (do not change without Tasos)

| | Rule |
|---|---|
| Typeface | **JetBrains Mono** (SIL OFL 1.1, bundled in `engine/fonts`). It is the brand mono everywhere: images, web hero, captions, UI code text. |
| Palette | paper `#f4f3f1` · ink `#181428` · ink-3 `#5f5b6b` · blue `#2529d8` · green `#34bf49` · mint `#1cf1a5` |
| Words | Only the lists in `engine/identity.json`, taken from his LinkedIn profile and his statement. Never invent, reword or add a client or skill. Clients appear as text only, never as logos. |
| Tone | CLAHE 3 + bilateral smoothing, normalised inside the subject mask. No edge boost by default. |
| Strength | `v = clip((darkness − 0.12) / 0.7) ^ 1.5`. Letters below **0.03** are hidden; faint "ghost" letters stay. |
| Grid | Cell width = 0.62 × line height. Everything is drawn at the avatar's letter size (28.4 px) and then scaled, so weight is the same at any output size. |
| Mint | Accent only. The mint "spark" between two subjects is **off**: Tasos removed it from the cover. Use mint only if he asks. |

### Two looks: pick by where the image will be seen

| | **Portrait / hero** (seen large) | **Cover / banner** (seen small, about 756 CSS px wide) |
|---|---|---|
| Weight preset | `light`: Regular, Bold > 0.35, ExtraBold > 0.55, + hairline > 0.75 | `crisp`: Regular, Medium > 0.5, SemiBold > 0.75. No Bold, no strokes. |
| Subject letters | Category colours (skills blue, clients green), mid-tones only; darks fall back to ink | **Monochrome ink** (`--mono`) |
| Background | Plain paper | Faint letters (`--bg 0.10,0.15`), **light blue→green gradient** (`--bg-gradient blue,green --wash 0.05`), one empty cell around the subject (`--halo 1`) |
| Letter size | 72 rows at 2048 px | 40 rows on a tight 4:1 crop (about 5 source px per row); `--font-scale 0.88` for air between letters |
| Type | None | At most one caption line: the statement, in JetBrains Mono Medium, ink (`--caption`) |

## What Tasos has decided so far (calibration; don't repeat these mistakes)

- **Too heavy** means Bold/ExtraBold letters clumping into black blocks. Fix it with lighter weights (`crisp`) and colour, not with less ink overall.
- **Too faint** on pale subjects means the subject melts into the paper. Fix it with `--floor 0.3–0.4` (a minimum strength inside the subject) and `--outline 0.6` (a one-letter contour).
- **Too detailed** means too many small letters, or a textured background. Use fewer rows and a flat background.
- **"Cannot read the letters"**: judge at real display size. The words in the subject must read there.
- He prefers the subject **zoomed in**, filling the frame, cropped tight around the focal point (for the Creation hands: the fingertips).
- He **loves the light gradient background**. Keep it subtle.
- The subject is **monochrome** on covers. No green pixel or spark in the gap.
- No typography on covers apart from the one statement caption he approved. It sits **under the gap**, clear of his avatar.

## Procedure

1. **Install once:** `pip install numpy opencv-python-headless pillow`. Add `rembg onnxruntime` if you need `--mask person` or `--mask object`.
2. **Choose the mask:**

   | Image | Mask |
   |---|---|
   | Photo of a person | `person` |
   | One object on a plain background | `object` |
   | Painting/fresco, skin against sky or coloured plaster | `skin` (saturation + warmth; the most reliable for the Creation hands) |
   | Pale subject on a pale, low-colour ground | `warm` |
   | PNG cut-out | `alpha` |
   | Fill the frame | `none` |

   Always overlay the mask on the image and look at it before rendering. Fill wrist highlights or plaster losses that punch holes in the mask.

3. **Crop:**
   - For covers, crop the source to exactly 4:1 (`--crop x0,y0,x1,y1`) around the focal point, so nothing is stretched.
   - If the source is too narrow, pad it: mirror the background (`cv2.BORDER_REFLECT`) and extend the mask straight (`cv2.BORDER_REPLICATE`), so arms run off the edge naturally.
4. **Render:**

   Portrait / avatar:
   ```
   python3 engine/wordascii.py photo.jpg avatar.png --mask person            # 2048², 72 rows, weight light
   ```
   LinkedIn cover (the live cover, reproducible byte-for-byte from `reference/cover-source/`):
   ```
   python3 engine/wordascii.py reference/cover-source/creation-hands-zoom.png cover@2x.png \
     --size 3168x792 --rows 40 --mask reference/cover-source/creation-hands-zoom-mask.png --erode 2 \
     --regions design,development --fit stretch --halo 1 \
     --bg 0.10,0.15 --bg-gradient blue,green --wash 0.05 --mono \
     --weight crisp --supersample 1.5 --floor 0.3 --outline 0.6 --font-scale 0.88 \
     --caption "BRIDGING THE GAP BETWEEN DESIGN AND DEVELOPMENT" --caption-size 40 --caption-avoid "0,0.42,0.335,1"
   ```
   - Two subjects: `--regions design,development` gives the left one design words and the right one development words.
   - Web hero grid: render with the avatar preset and ship `<out>.grid.txt` (116×72) with `ascii-portrait.js`.
   - The caption search shrinks the type (down to 60%) until the line fits clear space. It prints the size it used.
   - `--caption-avoid "0,0.42,0.335,1"` keeps the type off the desktop avatar, which covers the lower-left third of a LinkedIn cover.

5. **QA. Look at every output before delivering it:**
   - **Real display size:**
     - Resize a cover to 1512 px wide (LinkedIn desktop on a retina screen) and look at it.
     - The subject must read at a glance, and its words must be legible. Hands must not clog into black blocks.
     - Also check the phone width (about 390 CSS px).
   - **In context:** mock it up with his current avatar (a LinkedIn desktop and phone preview). The focal point and the caption must stay clear of the avatar.
   - **Weight:** for portraits, run `python3 engine/ink.py reference/benchmark-avatar.png out.png`. Expect about 60–75% of the benchmark with the coloured stream; above 80% is too heavy.
   - **Family resemblance:** compare with `reference/standard-portrait.png` and `reference/standard-cover.jpg`.

6. **Deliver:**
   - Covers: the 3168×792 PNG (the upload file; LinkedIn accepts it and it stays crisp on retina screens), a 1584×396 JPG at quality 95, and the previews.
   - Don't upload or publish anything on his behalf without his explicit yes. Show him first, and stop before LinkedIn's final Save.
   - Uploading via Chrome: LinkedIn opens a native file picker from script. Patch `HTMLInputElement.prototype.click` (and `showPicker`) so file inputs are attached to the page instead of opened. Then click "Upload single photo" and fill the input with the upload tool.

## Web use (ascii-portrait.js)

- Load JetBrains Mono 400/700/800 (self-host woff2 or `@fontsource/jetbrains-mono`, `font-display: swap`). Preload only the 700 file.
- The font stack is `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- The JS weight ladder mirrors `light`. CUT is 0.03.
- Colours come from CSS variables `--paper --ink --ink-3 --blue --green --mint`. Never hard-code hex values in components.

## Presets you may see

- `light`: the identity default for portraits and the hero.
- `crisp`: covers and anything seen small.
- `lighter`: gamma 1.0, flatter. Use only behind text.
- `avatar`: reproduces the first approved avatar (DejaVu Sans Mono, bold + strokes). Reference only. Needs DejaVu installed.
