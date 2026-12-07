# Puzzle colours

The puzzles that ask you to tell pieces apart by colour all draw from one palette in
`js/colours.js`. This page records how it was chosen, every scheme considered, and how to
check a new one. A visual comparison of the main options is in the "Break It colour themes"
artifact (claude.ai).

## In use: Vivid (since 1.29.0, 2026-12-07)

The original palette made brighter, with its near-duplicates swapped for missing hues
(the extra oranges and second teal became pink, purple, sky blue and brown).

| # | Colour | Hex |
|---|---|---|
| 1 | red | `#f94144` |
| 2 | yellow | `#ffd43b` |
| 3 | teal | `#14a38b` |
| 4 | purple | `#8a4fd0` |
| 5 | sky | `#6fd6f2` |
| 6 | orange | `#ff8c1a` |
| 7 | blue | `#3a86ff` |
| 8 | green | `#7cc94a` |
| 9 | pink | `#f15bb5` |
| 10 | brown | `#9c5418` |

The order matters: small levels use the first few colours, so the first six are the set
that stays furthest apart (normal 15.3, colour-blind 10.7, see below).

| Game | Colours |
|---|---|
| Carter, Stop Hiding My Stuff! | first 7, then 8–10 on boards with more regions; similar colours are kept from touching |
| Colour Links | first 9 |
| Balance Priorities | first 7 |
| Cleaning Up, Folding Laundry | first 6 (`SORT_COLOURS`) |
| Kelsey Blocked Me In Again! | your car red; the rest yellow, green, blue, purple, sky (nothing reddish) |

Left as they were, because their colours mean something rather than telling pieces apart:
Babas Game and Gedos Game suits (red `#f94144`, blue `#577590`), No-Guess Mines numbers
(green to red by count) and hidden squares, and the water and flowers in Watering the Garden.

## How schemes are scored

Each score is the colour difference of the **closest pair**, checked across every pair (any two
regions or paths can meet), measured as distance in OKLab ×100:

- **15 or more**: clearly different. **Under 8**: hard to tell apart.
- **Normal**: unsimulated vision.
- **Colour blind**: the worse of protan and deutan (red-green colour blindness, about 1 in 12
  men), simulated with Machado, Oliveira & Fernandes (2009) at full severity. Milder colour
  blindness, which is more common, scores higher.

"First 6" is the score of the first six colours, which is what small levels and the
six-colour games see.

The scores come from the palette validator in Claude's data-visualisation skill
(`validate_palette.js`, run with `--pairs all`). Its lightness band and chroma checks are meant
for charts and are ignored here: in a puzzle, colours that differ in lightness are easier to
tell apart, not harder.

## Schemes made for Break It

| Scheme | Colours (in order) | Normal | Colour blind | First 6 | Notes |
|---|---|---|---|---|---|
| Original (to 1.28) | `#f94144 #f3722c #f8961e #f9844a #f9c74f #90be6d #43aa8b #4d908e #577590 #277da1` | 4.2 | 2.8 | 8 / 5 | Five reds, oranges and yellows; three greens and teals; two blues |
| **Vivid** (in use) | `#f94144 #ffd43b #14a38b #8a4fd0 #6fd6f2 #ff8c1a #3a86ff #7cc94a #f15bb5 #9c5418` | 14.6 | 3.7 | 15.3 / 10.7 | Closest to the original look |
| Sunny | `#e63946 #ff8800 #ffcc00 #ff70a6 #70c13f #0fa3a3 #1e6fd9 #b07cf0 #a8e6ff #8c5a2b` | 14.6 | 3.7 | 15 / 4 | Warmer and a little deeper |
| Punchy | `#ef233c #ff7b00 #ffd000 #ff8fb8 #80c940 #13a89e #2a7fd4 #7b4fd0 #8ee3f0 #a0522d` | 13.8 | 2.1 | 16 / 4 | Most saturated |
| Clear | `#fbbf24 #7e22ce #a16207 #f0abfc #0e7490 #f87171 #6ee7b7 #818cf8 #65a30d #be185d` | **18.1** | **8.5** | 20 / 12 | Light and dark shades mixed; the best choice for colour-blind players, but less like the original look |
| Bold | `#fde047 #a21caf #ea580c #60a5fa #67e8f9 #f59e0b #f472b6 #0f766e #8b5cf6 #b91c1c` | 14.8 | 10.7 | 15 / 12 | Vivid with deep shades; strongest for colour blindness |
| Bright | `#4ade80 #8b5cf6 #78716c #06b6d4 #f97316 #eab308 #818cf8 #fb7185 #ec4899 #2dd4bf` | 9.6 | 7.3 | 15 / 9 | All one brightness; green and teal stay close |
| Soft (pastel) | `#bef264 #a78bfa #f87171 #67e8f9 #fb923c #a5b4fc #2dd4bf #a8a29e #86efac #fbbf24` | 9.0 | 6.2 | 10 / 8 | Ten pastels can't be told apart well enough |

Clear, Bold, Bright and Soft were found by searching the Tailwind CSS palette (shades 300–800)
for the ten colours whose closest pair is furthest apart. Vivid, Sunny and Punchy were picked by
hand from the original palette.

## Established palettes, for comparison

Published palettes from data visualisation, scored the same way. None of the standard
10-colour sets beats Vivid in normal vision, and the colour-blind-safe sets stop at 7–9 colours
(Colour Links needs 9, Carter's game up to 10).

| Palette | Colours | Normal | Colour blind | First 6 | Notes |
|---|---|---|---|---|---|
| Okabe–Ito | 8 | 11.8 | 1.9 | 16 / 11 | The best-known colour-blind-safe set. Its black swapped for grey `#999999` here (black vanishes on the Night theme); grey and pink are its weak pair |
| Paul Tol bright | 7 | 10.6 | 7.2 | 18 / 8 | Colour-blind safe |
| Paul Tol vibrant | 7 | 12.9 | 6.2 | 13 / 6 | Colour-blind safe |
| Paul Tol muted | 9 | 12.9 | 5.2 | 18 / 9 | Colour-blind safe, darker |
| Paul Tol light | 9 | 8.9 | 4.9 | 12 / 5 | Made for filling labelled cells |
| Trubetskoy "20 distinct colours" (first 10) | 10 | 8.5 | 1.5 | 17 / 6 | Yellow and lime too close |
| ColorBrewer Set1 | 9 | 13.0 | 3.1 | 17 / 3 | |
| D3 / Matplotlib Category10 | 10 | 11.3 | 0.7 | 14 / 1 | Orange and green merge for colour blindness |
| Tableau 10 (2016) | 10 | 6.5 | 0.8 | 13 / 1 | Soft, made for charts |
| IBM colour-blind safe | 5 | 11.4 | 8.4 | – | Too few colours |

General advice from these sources: colour alone can't be fully colour-blind safe, so pair it
with a second cue (shape, pattern, labels) where it matters. Folding Laundry already does
(each item has a shape as well as a colour).

Sources:
- [Paul Tol's colour schemes (khroma vignette)](https://ftp.fau.de/cran/web/packages/khroma/vignettes/tol.html)
- [Coloring in R's blind spot (R Journal, on Okabe–Ito as R's default)](https://journal.r-project.org/articles/RJ-2023-071/)
- [Data visualisation with flying colours (The Node)](https://thenode.biologists.com/data-visualization-with-flying-colors/research/)
- [Accessible colour palettes (data.europa.eu)](https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes)
- [Colour for categories (data.europa.eu)](https://data.europa.eu/apps/data-visualisation-guide/colour-for-categories)
- [List of 20 simple, distinct colors (Sasha Trubetskoy)](https://sashamaps.net/docs/resources/20-colors/)
- [How we designed the new color palettes in Tableau 10](https://www.tableau.com/blog/colors-upgrade-tableau-10-56782)
- [Tableau 10 hex codes (gist)](https://gist.github.com/leblancfg/b145a966108be05b4a387789c4f9f474)

## Changing the palette

1. Score the candidate with every pair compared, on black (Night) and white (Day):
   `node validate_palette.js "<hex,...>" --mode dark --surface "#000000" --pairs all`, then
   `--mode light --surface "#ffffff"`. Aim for a closest pair of 15 or more in normal vision.
2. Put the most different colours first, and check the first six on their own.
3. Change `VIVID` in `js/colours.js`; every game above picks it up. Kelsey's car colours are
   named picks from it in `games/blocks/board.js` (keep anything reddish out). Menu previews in
   `js/previews.js` take their colours from it too.
4. Bump `VERSION` in `sw.js` so phones fetch the change.
