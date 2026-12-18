#!/usr/bin/env bash
# Rebuild the site's JetBrains Mono files (public/fonts) from the word-ASCII skill's OFL fonts: Latin subsets in
# woff2, one per weight the site uses. Keep UNICODES in step with the unicode-range in src/app/globals.css.
#
#   scripts/subset-fonts.sh
#
# Needs uv (uvx runs fontTools without installing it). Fails if an output file lacks a glyph the site's text uses.
set -euo pipefail
cd "$(dirname "$0")/.."

SRC=.claude/skills/word-ascii-identity/engine/fonts
OUT=public/fonts
# Latin, the typographic punctuation, and the arrows and tick the case studies use (→ ↓ ✓).
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2514,U+25CF,U+2713,U+2717,U+2736,U+276F,U+FEFF,U+FFFD"
# Glyphs the site's text is known to need beyond plain Latin: each output must hold every one of them.
MUST="0x2192 0x2713 0x2019 0x00B7 0x2514 0x25CF 0x2717 0x2736 0x276F"

for pair in 300:Light 400:Regular 500:Medium 700:Bold 800:ExtraBold; do
  weight=${pair%%:*}
  style=${pair#*:}
  out="$OUT/jetbrains-mono-latin-$weight.woff2"
  uvx --quiet --from 'fonttools[woff]' pyftsubset "$SRC/JetBrainsMono-$style.ttf" \
    --unicodes="$UNICODES" --layout-features='*' --flavor=woff2 --output-file="$out"
  uvx --quiet --from 'fonttools[woff]' python -c '
import sys
from fontTools.ttLib import TTFont
path, need = sys.argv[1], [int(c, 16) for c in sys.argv[2:]]
cmap = TTFont(path).getBestCmap()
missing = [hex(c) for c in need if c not in cmap]
if missing:
    sys.exit(f"{path} lacks {missing}")
print(f"{path}: {len(cmap)} glyphs mapped, {len(need)} required present")
' "$out" $MUST
done
