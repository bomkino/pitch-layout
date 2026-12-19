# Page grid
Read this when you place something the spans in method.md §3 do not cover, move the inner line or the held line, pin a frame, debug the grid, or bring a deck's grid into a page.
The grid itself (reset, tokens, tiers, band base) is sections 1 to 4 of the stylesheet in `assets/page.html`. This file explains it and adds to it; it repeats none of it.

Every figure below was measured on the starter in Chrome 159 on 14 Dec 2026 (CSS px, no scrollbar) unless it says derived.

## 1. Read the deck grid as proportions
The deck canvas is 2576 × 1080 on 24 × 12 with margins 96 / 64 and gutters 16 / 8.

| | Columns | Rows |
|---|---|---|
| Track, pitch | 84, 100 px | 72, 80 px |
| Share of frame width | margin 3.727%, gutter 0.621%, column 3.261% | margin 2.484%, gutter 0.311%, row 2.795% |
| A held line | a column line: the inner line | the foot of row 8, y 696: 64.44% down the frame |

- **Another deck grid:** redo this table (px ÷ frame width), then set `--gutter` to the gutter share and `--edge` to (margin − gutter) ÷ width. The outer margin is the edge track plus one gutter: 80 + 16 = 96.
- **Carry over:** the column count and its halving (24 → 12 → 6); margin : gutter : column; the held line as a share of the frame's height (`--held`); the edges things share; the voice and the grade.
- **Rebuild:** the 12 rows become the rhythm unit (`fluid-type.md` §4); pixel sizes become roles with `rem` floors (method.md §4); a fixed crop becomes a focal point plus a second crop.
- **A slide scaled with `vw`** puts a 24 px label at 13 px on a 1440 laptop, and it stays 13 px at 200% zoom (derived). Rebuild the slide as a band.

## 2. Named lines by tier
| Tier | From | `wide` | `content` | `aside` | `text` |
|---|---|---|---|---|---|
| 6 columns | 0 | 1–6 | 1–6 | none | 1–6 |
| 12 columns | 45em | 1–12 | 3–10 | none | 1–12, under the measure cap |
| 24 columns | 75em | 1–24 | 5–16 | 18–24; column 17 stays empty | 1–9; column 10 stays empty; the inner line is column 11 |

- **`col n`** is the start of column n at every tier; `col -1` is the start of the last column. `grid-column: col 11 / full-end` runs from column 11 off the page.
- **Inside a subgrid** the parent's names still work; plain line numbers count from the subgrid's own first line. In a `.wide` subgrid, line 11 is the inner line.
- **Spans do not rescale.** `span 9` is nine columns at every tier. Declare a span per tier, or place with names. Inside a subgrid an over-wide span is clamped to the subgrid.
- **Moving the inner line.** The starter's is column 11 (9 | 1 | 14). For 7 | 1 | 16 it is column 9: change `.band > .text` to `span 7`, the bleed to `col 9`, the axis and the figures to start on 9, and say so in the system line. One inner line per page.
- **Marginalia.** A `.note` written straight after its referent lands in the referent's row at the wide tier (x 1004, 382 wide) and directly under it below 75em: `bands.md`, B8.

## 3. What the base block measures
| Window | Columns | Outer margin | Column | Gutter | `content` | Inner line (column 11) |
|---|---|---|---|---|---|---|
| 2560 | 24, page held at 1920 and centred | 95.4 | 56.8 | 15.9 | 857 wide | 822 from the page's edge |
| 1920 | 24 | 71.5 | 62.6 | 11.9 | starts at 370, 882 wide | 817 |
| 1440 | 24 | 53.7 | 47.0 | 8.9 | starts at 277, 662 wide | 613 |
| 1024 | 12 | 39.8 | 71.4 | 8.0 | starts at 199, 627 wide | none: the bands stack |
| 390 | 6 | 20.1 | 51.6 | 8.0 | 350 wide | none |

No sideways scroll at 320, 390, 768, 1024, 1440, 1920, 2560. At 1440 the text column is 494 wide and a picture from the inner line is 774; a bleed from it reaches the viewport edge at 827.

## 4. Why it is built this way, and the traps
- **Two tokens, in `vi`, on `:root`.** One length for every nested grid, frame and padding. A classic 15 px scrollbar moves the edge by 0.5 px and the gutter by 0.1 px (derived).
- **The page stops at 120rem.** Type stops growing at 1440; past 1920 the columns would outgrow it, so `.page` is capped and centred on the body's ground. Lift the cap and the grid reaches the deck's own numbers at 2576: margin 96, gutter 16, column 84.
- **Trap: `%` tokens.** A `%` inside a custom property resolves against whichever box uses it. Written as `0.621%`, a two-column grid in the text column got an 8.0 px gap beside the page's 16.0. Keep the tokens in `vi`.
- **Trap: no margin reset.** A heading's own margin (0.67em on an `h1`: 100 px at Display) adds to every gap, and no measurement in these files holds. The starter zeroes every margin; all space is a gap in `--line`.
- **Margins are tracks.** A full bleed is `grid-column: full`. Use spans in place of negative margins, `100vw` boxes and wrappers that close and reopen.
- **Subgrid passes tracks, gaps and names down.** `.band > *` on `content` and `col 11 / full-end` both resolve against the page columns; so do a `dl` and its rows two subgrids deep (B7).
- **Columns place; a measure cap protects.** `content` is 882 px at 1920, about 110 characters of Body. Reading text keeps its `max-inline-size` (method.md §4).
- **Tiers are media queries in `em`**, so a reader with a larger default font drops a tier sooner. Measured with text at 200% in a 1440 window: the page is on 12 columns and the bands are stacked.
- **Trap: a query container cannot be a subgrid.** `container-type` on a `.band` set its `grid-template-columns` to `none`. Put the subgrid outside and the `.slot` inside. A frame (`.scope`) is a container, so it rebuilds the page's columns from the same two tokens.
- **Trap: a container cannot query itself.** A rule for `.x` inside `@container x (…)` is ignored while a rule for its child applies. Style the container from a media query, or query from an inner element.
- **Trap: a grid with no declared columns has one `auto` column.** At 200% text on a 390 phone, a one-word line at Display widened such a grid to 477 px. Every single-column grid that holds text declares `grid-template-columns: minmax(0, 1fr)`.
- **Auto-placement puts a picture beside its text** when the picture comes second in the HTML and starts on a later column (B5, B8): no `grid-row` needed, and the next child drops to a new row.
- **Fixed navigation stays outside query containers.** Chrome 159 positions a fixed child of an `inline-size` container against the viewport; older engines captured it.
- **A page inside a shell narrower than the viewport** (an app pane, a preview frame): register both tokens with `@property` as `<length>` (`inherits: true; initial-value: 12px` and `8px`), give the shell `container-type: inline-size`, and set them on `.shell > .page` with `cqi` in place of `vi`. Tier and band switches then become `@container` rules.

## 5. A row of equals, and a picture with a side caption
```css
/* Row of equals, for parallel content only: episodes, a cast. Picture, title and text rows line up across the row.
   <div class="cards wide"> › <article class="card"> › figure.still, h3, p */
.cards { display: grid; grid-template-columns: subgrid; row-gap: calc(var(--line) * 2) }
.card  { grid-column: span 6; grid-row: span 3; display: grid; grid-template-rows: subgrid; row-gap: calc(var(--line) / 2) }
@media (min-width: 75em) { .card { grid-column: span 8 } }       /* three across; leave span 6 for four */

/* Picture with a side caption on the aside line, its last baseline on the picture's foot.
   <figure class="pair wide" style="--ar: 2.39"> › img or .plate, figcaption */
.pair { display: grid; grid-template-columns: subgrid; row-gap: calc(var(--line) / 2); align-items: end }
.pair > * { grid-column: 1 / -1 }
.pair > :is(img, .plate) { inline-size: 100%; aspect-ratio: var(--ar, 16 / 9); object-fit: cover; object-position: var(--focal, 50% 50%) }
.pair > figcaption { font-size: var(--small); line-height: 1.4 }
@media (min-width: 75em) {
  .pair > :is(img, .plate) { grid-column: 1 / span 16 }
  .pair > figcaption { grid-column: 18 / -1; text-box: trim-end cap alphabetic }
}
```
- **Row of equals, measured:** three cards of 438 at 1440; one- and two-line titles shared one top, paragraphs shared one top, cards ended level. One across at 390, two at 1024. Equal is right only when the things are equal: periods, episodes, a cast. Anything ranked goes on a board (B6) with one lead tile. `look.mjs` lists a row like this as a suspect; say in the hand-over why it is parallel.
- **Pair, measured at 1440:** picture 885 wide (16 columns), caption 382 on columns 18–24, the caption's foot exactly on the picture's foot. Below 75em the caption sits under the picture.
- **Picture reset.** `block-size: auto` in the reset is what lets `aspect-ratio` win over the `height` attribute.

## 6. Scope frame (B1, B2, B12)
One frame recipe carries the page opener, a chapter opener, the screen frame and the trailer poster. Its CSS is in the starter under "B1 Scope frame"; this is how it works.
```html
<div class="scope full">
  <div class="scope__frame">
    <picture>
      <source media="(max-width: 44.99em)" srcset="hall-4x5.avif" width="1200" height="1500">
      <img src="hall-scope.avif" width="2576" height="1080" alt="The hall with the lights down" style="--focal: 70% 60%">
    </picture>
    <h1 class="scope__title hero">Feint</h1>
    <div class="scope__copy"><p class="lead">One line saying what this is.</p><a class="control" href="#contact">The action<svg class="arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M0 6h22M17 1l5 5-5 5"/></svg></a></div>
  </div>
</div>
```

| Window | Frame | Title on the held line | Copy under it |
|---|---|---|---|
| 1920 | 1920 × 805, ratio 2.39 | Hero 240, baseline at y 519 | line on columns 1–9, control on column 11 (x 817) |
| 1440 | 1440 × 604, ratio 2.39 | Hero 240, baseline at y 389 | line 494 wide from x 54, control at x 613 |
| 1024 | 1024 × 429, ratio 2.39 | Hero 185 | 12 columns: line on 1–7, control on column 8 (x 595) |
| 768 | 768 × 512, ratio 3:2 | Hero 150 | the same |
| 390 | 390 × 590: the 4:5 floor is 488 and the copy grew it | Hero 100 | line, then control, stacked on the margin |
| 844 × 390 | 844 × 404: the floor is 85% of the screen's height | Hero 160, baseline at y 372 of 390 | line and control side by side |

- **Two rows, split on the held line.** `grid-template-rows: 64.44fr 35.56fr` under a `min-block-size`. The title sits at the foot of the first row, the copy at the head of the second, and the picture covers both. Because both rows are `fr`, a tall copy grows the whole frame in proportion and the line stays 64.44% down: the ratio is a floor. Leave `aspect-ratio` off the frame.
- **Moving the held line.** Change `--held` and the two `fr` numbers together (58 and 42 for a line 58% down). Every plate and frame reads `--held`.
- **Columns are the page's.** The frame pads by the page margin and repeats 12 columns from 45rem and 24 from 75rem with the page's gutter, so the title, the line and the control land on page columns at every tier. The frame turns 2.39:1 at 60rem.
- **The picture is out of flow** so its natural height cannot set the rows. Crop the still so its horizon lies on the held line; the 4:5 source needs its own crop that does the same.
- **Two lines under the held line** before the copy: room for the picture's horizon and for a title's descenders.
- **The scrim** covers the frame below the held line only. A title on a busy still above the line needs the picture's calm side, or its own crop.
- **Text at 200%** in a 1440 window: the frame is on 12 columns, 776 tall, Hero 288; nothing clipped.

**One pinned title sequence.** Add `scope--pinned` to one frame. The frame sticks, letterboxed, while its picture pushes in; the title, the line and the action stay in view the whole time.
```css
@media (min-width: 62em) and (min-height: 40em) and (prefers-reduced-motion: no-preference) {
  .scope--pinned { block-size: 250svh }
  .scope--pinned > .scope__frame { position: sticky; inset-block-start: max(0px, (100svh - 41.9255cqi) / 2) }
  @supports (animation-timeline: view()) {
    .scope--pinned { view-timeline: --scene block }
    .scope--pinned > .scope__frame > :is(img, picture, .plate) { animation-timeline: --scene; animation-range: contain }
  }
}
```
- **Measured at 1440 × 900:** section 2250 tall, frame stuck at 148 px (a letterbox of the ground above and below), picture scale 1 → 1.036 → 1.08 at 0, 600 and 1350 px of scroll. `overflow: clip` on the frame keeps the scale from widening the page.
- **Off when it should be:** with reduced motion the section is a plain 604 px frame; at 200% zoom on that window (720 × 450) and with text at 200% the pin is off.
- **The block reuses the starter's `push` animation** and only gives it the section's timeline. It sits in a media query because `.scope` cannot query itself; 62em is the 60rem switch plus a scrollbar.

## 7. Deck element to web element
| In the deck | On the page |
|---|---|
| 24 columns, 96 margin, 16 gutter | the page grid; deck proportions at the wide end, `rem` floors at the narrow end |
| 12 rows | the rhythm unit; only the held line survives, as a share of each frame |
| The held line | `--held` in every frame and plate; the opening mark and title position in every band |
| Title card, full bleed with a title | B1 scope frame, or B2 screen frame |
| Intertitle | B3 statement |
| Half bleed, side bleed | B5 one-sided bleed; B4 when the picture stays on the page |
| Field with hero, moodboard | B6 board |
| Strip, storyboard | the snap strip, or the row of equals |
| Lowered columns, a text slide | B8 reading column |
| End credits, key figures | B7 axis list, B10 figures |
| End card | B11 action, built as B5 with the last frame |
| The cut from slide to slide | a change of span or ground between bands |

Sources: named-line breakouts after Ryan Mulligan (ryanmulligan.dev/blog/layout-breakouts); subgrid behaviour, web.dev/articles/css-subgrid; containers querying ancestors only, ishadeed.com/article/css-container-query-guide.
