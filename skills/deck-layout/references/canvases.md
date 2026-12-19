# Canvases, density and export

Read this when the brief names a canvas other than cinemascope or widescreen, when a deck moves from one canvas to another, or when it leaves HTML for a design tool, a slide tool or a PDF.
The two main grids are in method.md §4; this file adds the other presets, how to derive a grid, how large the type is where the deck is seen, and the export numbers.

## Presets

| | Cinemascope | Widescreen | Standard | Square |
|---|---|---|---|---|
| Canvas | 2576 × 1080 | 1920 × 1080 | 1440 × 1080 | 1080 × 1080 |
| Columns × rows | 24 × 12 | 24 × 12 | 18 × 12 | 12 × 12 |
| Margins, side / top and bottom | 96 / 64 | 104 / 64 | 80 / 64 | 68 / 64 |
| Column, column pitch | 84, 100 | 56, 72 | 56, 72 | 64, 80 |
| Column n starts at x | 96 + 100(n − 1) | 104 + 72(n − 1) | 80 + 72(n − 1) | 68 + 80(n − 1) |
| Live area | 2384 × 952 | 1712 × 952 | 1280 × 952 | 944 × 952 |
| PDF page, pt | 1932 × 810 | 1440 × 810 | 1080 × 810 | 810 × 810 |
| For | film, TV, music, advertising | investor, corporate, templates | 4:3 projectors, tablets | social tiles, carousels |

Gutters (16 / 8), rows (72 on an 80 pitch, row n at y = 64 + 80(n − 1)) and the type table are the same on all four. `scripts/grid.py presets` lists them; `scripts/grid.py skeleton --preset square` prints the CSS and `data-grid`.

**Frames on the two smaller presets** (each within 3% of its format; `scripts/grid.py frames 16:9 --preset standard` lists more).

| Format | Standard | Square |
|---|---|---|
| Scope | bleed top through r7, 1440 × 616 | bleed top through r5, 1080 × 456 |
| 16:9 | inset 18 × 9, 1280 × 712 | bleed top through r7, 1080 × 616 |
| 3:2 | inset 18 × 11, 1280 × 872 | inset 12 × 8, 944 × 632 |
| 4:3 | full bleed; inset 18 × 12, 1280 × 952 | inset 12 × 9, 944 × 712 |
| Square | bleed side through c14, 1072 × 1080 | full bleed; inset 12 × 12, 944 × 952 |
| 4:5 portrait | bleed side through c11, 856 × 1080 | bleed side through c10, 852 × 1080 |
| 2:3 one-sheet | bleed side through c9, 712 × 1080 | inset 8 × 12, 624 × 952 |

## Moving a construction to another canvas

- **Rows transfer unchanged** on any 1080-high canvas.
- **A text block keeps its pixel width:** Caption 380 to 590 px, Body 680 to 1000 px, Lead up to 1430 px. Columns = (width + 16) ÷ column pitch. From cinemascope to widescreen or standard multiply the column count by 1.4: 7 becomes 10, 8 becomes 11, 10 becomes 14. On square, Caption takes 5 to 7 columns and Body 9 to 12.
- **The picture takes what is left, and its ratio changes.** Pick its frame again from `frames.md`. On widescreen a side bleed is square or upright; a landscape still goes full bleed, or bleeds from the top through r8 or r9 with the text below it.
- **Columns of text drop in number before they drop in width:** three columns of 7 become two of 11.

## A grid for any other canvas

1. **Same shape as a preset** (ratio within 2%): build on the preset and scale the output. 3840 × 2160 is widescreen at 2; 1280 × 720 is widescreen at two-thirds; 4096 × 1716 is cinemascope at 1.59.
2. **Another shape:** run `scripts/grid.py fit 1920x1200 --cols 24 --unit 8`. It scales the 80 px row pitch by H ÷ 1080, rounds it to the 8 px unit and lists the column solutions that land on whole pixels. Take the one whose side margin is at least 4% of the width. For 1920 × 1200 it returns rows of 80 on an 88 pitch, margins 72 at the top and 80 at the foot, and the widescreen columns.
3. **Columns:** 24 down to about 1500 px of width, 18 down to about 1100, then 12. The column gutter stays 16.
4. **Type:** multiply every size by H ÷ 1080 and round to 4, leadings to 8; `scripts/grid.py type --height 1200` prints the table. On an upright canvas scale from the width.
5. **Declare it:** put the result in `data-grid` on every slide, and print the matching skeleton with the `skeleton` line that `fit` suggests.

## How large the type is where the deck is seen

A slide is fitted to the width of its screen. On a 16:9 screen a cinemascope slide is scaled by 1920 ÷ 2576 = 0.745, with 137 px bars above and below: it shows 25% smaller than a widescreen slide set in the same pixel sizes. The floors in method.md already allow for that: Label at 24 on cinemascope reads as 18 does on widescreen.

| Role | Cinemascope on a full 16:9 screen | On a 1512-wide laptop: cinemascope / widescreen | In a 1280-wide call window: cinemascope / widescreen |
|---|---|---|---|
| Label 24 | 18 | 14 / 19 | 12 / 16 |
| Caption 28 | 21 | 16 / 22 | 14 / 19 |
| Body 36 | 27 | 21 / 28 | 18 / 24 |
| Lead 56 | 42 | 33 / 44 | 28 / 37 |
| Title 96 | 72 | 56 / 76 | 48 / 64 |

- **Presented on a call:** set every sentence in Body or larger. Caption shows at 14 px there, which carries a label or a credit and nothing longer.
- **Sent to be read on a laptop:** method.md §5 allows Body at 28 / 40. On cinemascope that shows at 16 px, so keep 36 wherever the copy allows.
- **Read on a phone:** a whole cinemascope slide fitted to an upright phone shows Body at 5 px. A deck that will be read on phones gets a square or upright edition of its own; a fitted slide proves nothing about reading.

## Export

| Tool | Slide size | Type size | Grid | Text boxes |
|---|---|---|---|---|
| Figma | frame of W × H px | px as written | layout grid: 24 columns, stretch, margin 96 (widescreen 104), gutter 16; 12 rows, stretch, margin 64, gutter 8. `scripts/grid.py export figma` prints it | fixed width = the span; line height in px; vertical trim to cap height |
| Keynote | custom, W × H pt: 1 px = 1 pt | as written, in pt | guides from `scripts/grid.py export guides` | text inset 0 |
| Google Slides | custom, W × H pt; if the size is refused, W × H px and type × 0.75 | as written, in pt | the same guides | padding 0; autofit off |
| PowerPoint | custom, 26.833 × 11.25 in for cinemascope, 20 × 11.25 in for widescreen | px × 0.75 pt: 18, 21, 27, 42; Title 60 to 84; Display 120 and up | the same guides ÷ 96, in inches; in code, EMU = px × 9525 | internal margins 0; autofit off; line spacing exact, leading × 0.75 pt |

- **PowerPoint in code:** slide 24 536 400 × 10 287 000 EMU for cinemascope, 18 288 000 × 10 287 000 for widescreen; every x, y, width and height × 9525.
- **Few guides, placed by number:** the side margins, the gutters after c9 and c15, the deck's held line, and y 64, 144, 304, 784 and 1016. For the whole lattice put the drawing from `scripts/grid.py export svg` on the master as a locked layer and remove it before export.
- **Line breaks are yours in a slide tool.** None of them balances lines: set every Lead, Title and Display break by hand, at the end of a phrase, and check them again after any font change.
- **A default text box has insets** (about 10 px a side in PowerPoint), which push the text off the column line. Zero them first.
- **Type stays type.** In every tool the words are live text in the named face. Only a title treatment is outlined, with its live copy kept on a hidden layer for the next edit.
- **Open what you exported.** After an export to a slide tool, open the file in that tool and look at two slides, the densest and the title card: faces, breaks, insets.

## PDF

- **Page size** comes from the skeleton's `@page { size: 2576px 1080px; margin: 0 }`, with one slide a page through `break-after: page`.
- **Chrome prints CSS px at 0.75 pt.** 2576 × 1080 px becomes 1932 × 810 pt, and 1920 × 1080 becomes 1440 × 810 pt. That is correct: the page is vector and fills any screen. Every preset prints 810 pt high.
- **Grounds:** the skeleton's `print-color-adjust: exact` on `.slide` makes background colours and plates print.
- **Make it:** `node scripts/look.mjs deck deck.html --out out --pdf` writes `out/deck.pdf` and checks its page count and size; or `chrome --headless --no-pdf-header-footer --print-to-pdf=deck.pdf deck.html`.
- **Check it:** `pdfinfo deck.pdf` shows the page size and a page count equal to the slide count; `pdffonts deck.pdf` shows the deck's faces and no fallback. Then look at every page once: lines can break differently in print.
- **A build exports as its last state.** Every page of the PDF reads alone.
- **The folio is the PDF page number,** so a note that cites a page finds the slide.
- **Slide tools import a PDF page as one flat picture.** Present from the browser or from the PDF itself.
