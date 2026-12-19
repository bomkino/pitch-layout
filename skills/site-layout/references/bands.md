# Bands
Read this when the band score is written and you are building: each band in method.md §2 has its markup, its measurements and what to watch here.
Nine bands are built in `assets/page.html` (B1, B3, B4, B5, B6, B7, B10, B11, B12): take their CSS from section 8 of its stylesheet. This file adds the CSS for the rest.

Every block here was rendered on top of the starter in Chrome 159 on 14 Dec 2026: no sideways scroll at 320, 390, 768, 1024, 1440, 1920 or 2560, at 844 × 390, at 200% text or under the text-spacing override; nothing clipped. Measurements are CSS px at 1440 unless a width is given. The starter's world (a fencing film: hall dark, strip steel, lamp red, a strip with five ticks) is one invented example; every block takes its colours, faces and constant from your device lines.

## What every band shares
`<section class="band">` › the constant (drawn by `.band::before`), then `<h2>` (the quiet title: Lead in the display weight, on the wide margin), then one construction.
- **Rows.** One line between the constant, the title and the construction; half a section gap above and below the band. At 1440: band padding 120, constant 12 tall, title cap-top 30 under it, construction 30 under the title.
- **An event band** (B3, a frame with a Display title) carries its event in place of the quiet title.
- **Grounds.** `.band.alt` is the second ground; `.action` the accent. A frame (`.scope`) sets `--on` to the light ink so focus rings show on the picture.
- **Rest or tension.** Decide it per band before placing anything. Rest: text column and picture share a top, and the empty field sits in one piece under the shorter of the two. Tension: the picture leaves the page (B5), a title treatment is cut by the viewport (B1), or a Hero title stands at the margin with one small figure far across the frame.

## B1 Scope frame
`.scope.full` › `.scope__frame` › the picture (`<img>`, `<picture>` or `.plate`), then `.scope__title`, then `.scope__copy`. Recipe, tiers and the pin: `page-grid.md` §6.
- **Measured.** 1440 × 604 (2.39:1). The Hero title is 240 px, one line, its baseline on the held line at 64.4% of the frame (y 389 of 604); the copy starts two lines under it: one Lead line on columns 1–9, the control on column 11. 1024: 1024 × 429, control on column 8 of 12. 390: 390 × 590, title 100 px, the control ends at y 672 of an 844 screen. 844 × 390: the title's baseline sits at y 372.
- **The ratio is a floor.** The two rows are `64.44fr 35.56fr`; when the copy needs more than its share, both grow and the held line stays put. Keep the copy to one Lead line and one control and the frame stays 2.39.
- **Tension, answered.** The title is the mass on the margin; the subject stands small on the same line, far across the frame. On a phone keep the subject narrower than the space the title leaves: the starter's figure is `min(36%, 24cqi)` tall.
- **Chapter opener.** The same markup with `<h2 class="scope__title display">`. A descender dips into the two lines under the held line; that space is for it.
- **Title treatment.** `<h1 class="scope__title"><svg class="treatment" role="img" aria-label="…" viewBox="…">`, with the viewBox cropped to cap top and baseline so the letters stand on the line.
```css
.treatment { inline-size: 100%; fill: currentColor }
.treatment--cut { inline-size: 112%; max-inline-size: none }   /* cut by the viewport: the frame clips it; the name stays whole for a screen reader */
```
Measured: at 112% the treatment is 1493 wide in a 1333 span and runs off the right edge; the page does not scroll sideways. Cut a treatment only; live text stays whole.

## B2 Screen frame
B1 with one more class: `<div class="scope scope--screen full">`. Use it when the still is 16:9 or taller and deserves the whole screen.
```css
.scope--screen > .scope__frame { min-block-size: min(100svh, 56.25cqi + 20rem) }
```
Measured: 1440 × 900 on a 1440 × 900 screen, title baseline at y 580; 390 × 590 on a phone. The title, the line and the action keep their places on and under the held line. Supply the 4:5 crop with `<picture>` and put `fetchpriority="high"` on it.

## B3 Statement
`<section class="band">` › `<h2 class="display">One phrase.<br>One phrase.<br>One phrase.</h2>`, and nothing else.
- **Measured.** Three lines of 150 px at 1440, 384 tall, from the wide margin; five lines of 63 px at 390. Break by phrase with `<br>`; a phrase that does not fit a phone line wraps inside itself.
- **Rest.** The block is the mass; the field to its right is the emptiness, in one piece. One colour for the whole block.

## B4 Unequal split
`<div class="split wide">` with two children: `<div class="flow">`, then `<figure class="still">` with its caption. `style="--t: 7; --m: 16"` gives 7 | 1 | 16; add `split--flip` to put the second child on the margin side.
- **Measured.** Text 494 wide on columns 1–9, picture 774 on 11–24, tops level to the pixel (the first line is trimmed to its capitals); caption 15 under the picture on the picture's left edge. Flipped with 7 and 16: picture 885 from the margin, text 382 on the aside line (column 18). Below 75em: text, then picture, in HTML order.
- **Weight.** A Lead first paragraph and a 16:9 still balance: 277 of text beside 435 of picture. A short paragraph beside a tall still is lopsided: take a wider ratio or grow the text to a standfirst.
- **Also the bar.** The same two children carry a line and a control (the starter's end card).

## B5 One-sided bleed
`<section class="band bleed">` › `<h2>`, `<div class="text flow">`, `<figure class="still">`.
- **Measured.** Text on columns 1–9; picture from column 11 (x 613) to the viewport edge, 827 wide at 2.39. At 1024 and 768 it runs from `content-start` off the page; at 390 from the margin off the page (370 wide in a 390 window).
- **Tension.** The picture is the mass driven off the page; the caption under its left edge is the small answer. Keep the text to two short paragraphs.

## B6 Board
`<div class="board wide">` › `.board__grid` › tiles in reading order: `<div class="text" style="--c:5; --r:2">`, `<figure class="still" style="--c:7; --r:4; --ar:16/9; --cn:2">`, supports, `<div class="empty" style="--c:2; --r:2">`.
- **Measured.** Module 102.9 square, gap one gutter, so every tile edge is a page column edge: the lead tile is 774 × 438 from column 11; supports 327 × 215, 550 × 215, 438 × 215; the empty module 215 × 215. A text tile grows its rows; pictures are out of flow so they cannot.
- **At 390:** two columns. `--cn: 2` tiles span both at their own `--ar`; keep single tiles in pairs of one ratio (the starter's last two are 171 square).
- **Compose it.** Text tile first in the HTML, lead from the inner line, one empty module on purpose. Picture tiles hold pictures only; a caption is a text tile.

## B7 Axis list
`<dl class="axis wide">` › one `<div>` per row holding `<dt>` (role) and `<dd>` (name).
- **Measured.** Roles in Small capitals, right-aligned, ending 25 before column 11; names in Body starting on column 11 (x 613); one baseline a row; rows one line apart. 768 and 1024: roles on columns 1–4 of 12, names from column 5. Under 45em: role above name, flush left.
- **Two-dimensional data** is a `<table>` inside `<div role="region" aria-label="…" tabindex="0" style="overflow-x: auto">`.

## B8 Reading column
`<section class="band reading">` › `<h2>`, then `<p>`, `<h3>` and each `<p class="note">` straight after the paragraph it belongs to.
```css
.reading { align-items: baseline }
.reading > :not(h2, .note) { max-inline-size: var(--measure) }
.reading > h3 { margin-block: var(--line) calc(var(--line) / -2) }           /* two lines before a subhead, half a line after */
.reading > .note { font-size: var(--small); line-height: 1.4 }
@media (min-width: 75em) { .reading > .note { grid-column: aside } }
```
Measured: the title on the wide margin, text 560 wide from `content-start` (x 277), each note on columns 18–24 (x 1004) with its first baseline on its paragraph’s first baseline. Below 75em each note follows its paragraph. Keep a note shorter than its paragraph or the row opens a gap.

## B9 Pull quote
`<blockquote class="quote title">“…”<cite>Name, role</cite></blockquote>` as a child of the band. Use real quotation marks.
```css
.band > .quote { grid-column: content-start / wide-end; max-inline-size: 18em; font-family: var(--display-face); font-weight: var(--display-weight) }
.quote cite { display: block; margin-block-start: var(--line); font: 400 var(--small) / 1.4 var(--text-face) }
@media (min-width: 45em) {
  .quote { hanging-punctuation: first allow-end last }
  @supports not (hanging-punctuation: first) { .quote { text-indent: -0.45em }  .quote cite { text-indent: 0 } }
}
```
Measured: the text starts on `content-start` (x 277) and the opening mark hangs 38 into the column before it, never into the page margin; on a phone the mark stays in the measure. Tune the indent per face. A quote that repeats body text is `aria-hidden`; new words stay a real `blockquote`. For a quieter voice swap `title` for `lead`.

## B10 Figures
`<div class="figures wide">` › two to four `<p class="figure"><b>96</b><span>minutes</span></p>`, then `<div class="text flow">` with one sentence.
- **Measured.** Numbers in Title (84) on one baseline, starting on the margin, column 11 and column 18; a Small label under each; the sentence on columns 1–9. 768 and 1024: three equal columns of four. Under 45em: a stack.
- **Two or four figures:** change the three `grid-column` lines in the starter; keep every start on the margin, the inner line or the aside line. Keep units out of the number when they would wrap it (`96` and "minutes").
- **Evidence.** The label under a number says what was counted, out of what, and when, and a result from a pilot or one territory says so there. Keep that label inside the same `.figure`, so the number never reflows away from its scope. A target or an estimate takes an outline or the 3:1 tone, and the word. Rules: `type-detail.md`, under Figures as evidence.
- **A chart** is a still: it takes the band's picture frame, its zero on the held line, labels on the marks, and the accent on one mark.

## B11 Action
`<section class="band action bleed">` › `<h2>`, `<div class="text flow">` with one Lead line, one `a.control` and the contact in plain text, then the last frame.
- **Measured.** Accent ground, dark ink (5.8:1); the control inverts (dark on the ground's own colour) and is 44 tall; tabbing reached every control top to bottom with a visible ring on each ground.
- **The end card** closes the film: the opener's line and control again, with one last picture. Without a picture, use `<div class="split wide">` with the line and the control.

## B12 Trailer
`<figure class="scope full trailer" data-src="film.mp4">` › `.scope__frame` › the poster picture, then `.scope__copy` › `<button class="play">`.
- **Measured.** A 1440 × 604 poster frame; the play control 44 tall on the margin, two lines under the held line. On the click the script swaps the frame for `<video controls autoplay playsinline>` at `--ar` (1440 × 603) and moves focus to it.
- **An embed:** build the `<iframe>` in the same handler, with `allow="autoplay; fullscreen"` and a `title`. Nothing loads from the video host before the click.
- **A silent loop** as a frame's picture is `autoplay muted playsinline loop` with a `poster`, paused under reduced motion.

## More bands
```css
/* Snap strip: stills in a row; a swipeable row on phones.
   <div class="strip full" role="region" aria-label="Stills" tabindex="0"><ul><li><figure class="still" style="--ar: 3 / 2">…</figure></li>…</ul></div> */
.strip { overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; scroll-padding-inline: calc(var(--edge) + var(--gutter)) }
.strip > ul { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: var(--gutter); padding: 0 calc(var(--edge) + var(--gutter)); list-style: none }
.strip li { scroll-snap-align: start }
@media (max-width: 44.99em) { .strip > ul { grid-auto-columns: 78% } }

/* Frieze: a cast standing on one line that stays put while they scroll.
   <div class="frieze full" role="region" aria-label="Cast" tabindex="0"><figure><img …><figcaption>…</figcaption></figure>…</div> */
.frieze { --h: calc(var(--line) * 9); display: grid; grid-auto-flow: column; grid-auto-columns: max-content; justify-content: space-between; column-gap: calc(var(--line) * 2);
  padding: 0 calc(var(--edge) + var(--gutter)) var(--line); overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: calc(var(--edge) + var(--gutter));
  background: linear-gradient(currentColor 0 0) 0 var(--h) / 100% 1px no-repeat }
.frieze > figure { display: grid; grid-template-rows: var(--h) auto; row-gap: calc(var(--line) / 2); scroll-snap-align: start }
.frieze img { block-size: 100%; inline-size: auto; max-inline-size: none; align-self: end }
.frieze figcaption { font-size: var(--small); line-height: 1.4; inline-size: 0; min-inline-size: 100% }   /* wraps to the picture's width */

/* Panel: a flat colour panel that bleeds off the start edge and stops one column short of the end. It can hold the action.
   <div class="panel"><h3 class="title">…</h3><p><a class="control" …>…</a></p></div> as a child of the band */
.band > .panel { --on: var(--on-accent); grid-column: full-start / col -1; display: grid; grid-template-columns: subgrid; row-gap: var(--line);
  padding-block: calc(var(--line) * 2); background: var(--accent); color: var(--on) }
.panel > * { grid-column: col 1 / -1; padding-inline-end: var(--line) }
.panel .control { background: var(--on-accent); color: var(--accent) }
```
- **Strip, measured:** four across at 1440 (326 each); at 390 each still is 273 with the next one showing, and the page itself does not scroll sideways. The role, label and `tabindex` sit on the wrapper, so the list stays a list and arrow keys scroll it.
- **Frieze, measured:** pictures 270 tall (nine lines) standing on a hairline, captions hanging half a line under it at each picture's width. Only pictures sit in the fixed-height row.
- **Panel, measured:** ends at x 1330 of 1440 and x 310 of 390, the start of the last column. A series changes only its colour.

## Which query, when
| Mechanism | Use it when | Here |
|---|---|---|
| Subgrid | children must sit on the page columns | `.band`, B4, B5, B7, B10, `.cards`, `.pair` |
| Intrinsic wrap | peers, and any number per row is fine | `grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr))` for logos and tags |
| All-or-nothing row | peers that must be one row or one stack; a lone third in a 2 + 1 wrap reads as featured | B10, the row of equals in `page-grid.md` §5 |
| Container query | a component changes its own arrangement, or sits in slots of different widths | B1, B6, anything in a `.slot` |
| Media query | page tiers, and anything about the viewport or the reader: height, motion, hover, contrast | the tiers, B4, B5, B7, the pin, `<picture>` sources |
| Style query | a parent declares a context its children adapt to | `.over-picture { --tone: dark }` then `@container style(--tone: dark) { .caption { color: var(--ink) } }`; fall back to a modifier class |

## Page pacing
The score rules live in method.md §2. These are the moves they leave open.
- **A band is a spread; one screen height is one beat.** Dense, then quiet: follow a board or a reading column with a statement or a frame.
- **The navigation is the page's own constant:** one row, the same on every page, to the pixel.
- **Text may run past the foot of its picture.** Equal heights are not a goal: share the top (`start`) or the foot (`end`).
- **One insert per page at most:** an artefact from the subject's world shown whole, on its own grid.
- **Check 844 × 390 as well:** a phone held sideways is where a frame pushes its own title off the screen.

## Motion
- **Build the page still.** The starter moves one thing: the opening frame's picture scales from 1 to 1.08 as the frame leaves the screen.
- **Guard twice:** `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`. Measured with motion reduced: no animation runs and nothing is pinned.
- **Scroll-driven effects change only `scale`, `translate`, `opacity` or `clip-path`,** on a picture inside a frame with `overflow: clip`. A screenshot taken without scrolling must show the finished page: start every effect from the resting state.
- **Snap is `proximity` at most.** `mandatory` traps a reader whenever a section is taller than the screen, which is every section at 200%.
- **A pin switches off** under 62em of width or 40em of height, and nothing a reader needs is hidden while it runs.
- **Intro animation waits for `document.fonts.ready`**, or the title moves in its fallback and swaps mid-move.
