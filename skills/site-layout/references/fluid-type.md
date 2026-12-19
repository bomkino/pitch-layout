# Fluid type and rhythm
Read this when you need a size the type table in method.md §4 lacks, must judge a `clamp()` against zoom, or are setting vertical space, trimming, measure or wrapping.
The six roles and their limits live in method.md §4, and their tokens in section 2 of the stylesheet in `assets/page.html`; tracking, case, emphasis and rag in `type-detail.md`. This file is the mechanics.

Measured values: Chrome 159, 14 Dec 2026. Derived values are arithmetic from the formulas here.

## 1. Build a scale
Pick a body size and a ratio at a narrow width, another pair at a wide width, and interpolate each step.
```
slope     = (max − min) ÷ (Wmax − Wmin)          all in px
intercept = min − slope × Wmin
font-size: clamp(min ÷ 16 rem, intercept ÷ 16 rem + slope × 100 vi, max ÷ 16 rem)
```
Worked: 360 → 1440 px, body 17 → 20 px, ratio 1.2 → 1.333. `python3 scripts/fluid.py scale --min-width 360 --max-width 1440 --body 17,20 --ratio 1.2,1.333` prints it; `fluid.py check "clamp(…)"` tests one expression; `fluid.py clamp 96 240` builds one between two pixel sizes.

| Step | px at 360 → 1440 | max ÷ min | `font-size` | On-screen gain at 200% zoom, 1440 window |
|---|---|---|---|---|
| −1 | 14.2 → 15.0 | 1.06 | `clamp(0.8854rem, 0.868rem + 0.0775vi, 0.9377rem)` | 1.93× |
| 0 | 17 → 20 | 1.18 | Body, `--body` | 1.80× |
| 1 | 20.4 → 26.7 | 1.31 | `clamp(1.275rem, 1.1446rem + 0.5796vi, 1.6663rem)` | 1.69× |
| 2 | 24.5 → 35.5 | 1.45 | Lead, `--lead` | 1.59× |
| 3 | 29.4 → 47.4 | 1.61 | `clamp(1.836rem, 1.4611rem + 1.6663vi, 2.9607rem)` | 1.49× |
| 4 | 35.3 → 63.1 | 1.79 | `clamp(2.2032rem, 1.622rem + 2.5829vi, 3.9467rem)` | 1.41× |
| 5 | 42.3 → 84.2 | 1.99 | Title, `--title` | 1.34× |
| 6 | 50.8 → 112.2 | 2.21 | `clamp(3.1726rem, 1.8925rem + 5.6892vi, 7.0128rem)` | 1.27× |
| 7 | 60.9 → 149.6 | 2.46 | Display, `--display` | 1.21× |
| off the scale | 96 → 240 | 2.50 | Hero, `--hero`: `clamp(6rem, 3rem + 13.3333vi, 15rem)` | 1.20× |

Step 8 of the scale (73 → 199 px) has a ratio of 2.73 and breaks the 2.5 limit, so Hero is built on its own: the largest pair that keeps the ratio at 2.5. The roles skip steps on purpose: sizes far apart read as decisions, and a title sized between Lead and Title reads as a template. Small is a flat `0.875rem`.

- **Measured.** Body 17.1 px at 390, 18.8 at 1024, 20 from 1440. `--line` 26 px to 390, 28 at 768 and 1024, 30 from 1440. Lead 25 and 36; Title 43 and 84; Display 63 and 150; Hero 100 and 240 (150 at 768, 185 at 1024).
- **Type stops growing at 1440.** The page stops at 120rem (`page-grid.md` §4), so on a 2560 monitor Hero is an eighth of the page and Body is still 20 px. To grow type further, rebuild every role with `--max-width 1920` and check each ratio again.
- **The tokens use `vi`.** In a `full` band the container is the page, so they hold. In a component that sits in a narrower slot, build its clamp for that slot with `cqi` in place of `vi`: a `vi` token there gives page-sized type in a small box. A `cqi` size with no container above it silently measures the viewport: declare the `.slot` first.
- **A slot heading keeps its lead.** At the slot's widest, the heading is about twice the size of the line beside it. A flat `rem` heading doubles perfectly under zoom and can still lose the lead in a wide slot: zoom gain and first landing are two checks.
- **`overflow-wrap: break-word`** in the reset keeps a one-word Display line inside a phone column at 200% text. It breaks the word; nothing clips.

## 2. One voice in CSS
```css
:root { --text-face: "Family", "Fallback", serif; --display-face: var(--text-face); --display-weight: 600 }
h1, h2, h3, .title, .display, .hero, .figure b, .control, .play { font-family: var(--display-face); font-weight: var(--display-weight) }
```
One rule names everything that speaks in the display setting, so a second weight or family cannot slip in band by band. A companion display family changes `--display-face` only. `look.mjs` prints the settings it finds at Title size and up as its Voice line: it should say one.

## 3. Zoom
Browser zoom Z shrinks the CSS viewport to W ÷ Z and draws each CSS px Z times larger. The `rem` terms scale with zoom; the `vi` term stands still.
```js
// on-screen px at zoom Z in a window W px wide; min, a, max in rem; b in vi
const fluid = ({ min, a, b, max }) => (W, Z = 1, root = 16) =>
  Z * Math.min(Math.max(min * root, a * root + b * (W / Z) / 100), max * root);
```
The wider a clamp's range, the less each zoom step does. For a 360 → 1440 range on a 1440 window (derived; gain at 200% is ⅔ × (1 + 2 ÷ ratio), at 500% it is 5 ÷ ratio):

| max ÷ min | 1.00 | 1.18 | 1.25 | 1.5 | 2.0 | 2.5 | 3.0 | 3.6 |
|---|---|---|---|---|---|---|---|---|
| Gain at 200% | 2.00× | 1.80× | 1.73× | 1.56× | 1.33× | 1.20× | 1.11× | 1.04× |
| Gain at 500% | 5.00× | 4.24× | 4.00× | 3.33× | 2.50× | 2.00× | 1.67× | 1.39× |

- **Pass lines.** Small and Body at least 1.75× at 200%. Title at least 2× by 400% (it reaches 2.01×). Display and Hero at least 2× by 500% (2.04× and 2.00×). No role smaller on screen than at 100%. A reading size at a 1.25 ratio would gain only 1.73×, so the limit for Body and Small is 1.2; Body sits at 1.18. Sizes stepped with media queries obey the same limits, largest ÷ smallest.
- **The rule in one line:** the minimum and maximum are in `rem`, and the middle term has a `rem` part beside its `vi` part. `1rem + 0.2778vi` passes; `4.66cqi` alone fails with `rem` ends, because the middle term never moves.
- **Doubling the root font size equals zooming to 200%** for the size of `rem + vi` text: Hero measured 288 px both ways on a 1440 window. Layout differs: zoom re-tiers through every media query; a larger browser default font moves `em` media queries and `rem` container queries.
- **A size in `vi` or `cqi` alone** gains exactly 1.00× at any zoom.

**A title that wants more than Hero allows.** Choose one and say which in the hand-over:
1. Let it wrap on phones: break it by phrase, or let a long word take Display.
2. Make it a title treatment: an inline SVG with `role="img"` and an `aria-label`, sized to its span or cut by the viewport (`bands.md`, B1). Every other word stays live text.
3. Keep a larger ratio as a logged deviation, with proof that it never shrinks on screen at any zoom step and all other text still doubles.

**Where fluid type breaks.**
- **Fixed-height boxes.** `block-size` or `aspect-ratio` with `overflow: hidden` on a box of text clips at zoom. Frames take `min-block-size` with `fr` or `minmax(x, auto)` rows; a box with `aspect-ratio` and `overflow: clip` still grows with its text.
- **Long words at the floor.** In a 280 px column (a 320 phone) Hero at 96 px fits five or six letters a line ("Feint" is 236 px wide in the starter's face), Display about nine, Title about thirteen (derived at 0.5em a letter). Test the longest real title at 320.
- **A fluid root.** `html { font-size: … }` compounds with every `rem` clamp. Put the body size on `body`.

## 4. Space and rhythm
All vertical space is `--line` or a multiple, and each multiple has one job on the whole page:

| Gap | Where |
|---|---|
| half a line | a picture to its caption; a subhead to its text |
| one line | between paragraphs; the constant to the title; the title to its content; between credit rows |
| two lines | under a held line, before the small type; before a subhead |
| `--section` (three lines at 360, eight at 1440) | between bands: half of it is each band's own padding |

Gutters and margins come from the grid tokens. Gaps may be as fluid as you like; no zoom rule limits a gap.
- **A heading sits closer to what it introduces** than to what came before it. Equal things get equal gaps in every band: `look.mjs` prints the gaps it finds between like blocks, steady or drifting.
- **Why a token and not `rlh`.** `1rlh` is the root's line, 24 px at defaults. Body is fluid and set on `body`, so its real line is 25.5–30 px. `--line` follows the body.
- **Explicit `line-height` wherever `lh` is used** (with `normal`, `1lh` follows the font's own metrics and jumps when a fallback swaps in), and unitless in prose: a length inherits as a fixed distance and cramps larger descendants.
- **Overlay for checking:** `background: linear-gradient(to bottom, transparent calc(100% - 1px), rgb(255 0 0 / .3) 0) 0 0 / 100% var(--line)` on a positioned pseudo-element.
- **A strict baseline grid across the page is skipped on purpose.** No engine can pad a block to a multiple of the line, and whole-line leadings wreck headings. One unit, trimmed edges and snapped parallel columns give the visible part of it.

**Trim where type meets an edge.** Trimming removes the space above the capitals and below the baseline, so a gap becomes the true optical distance and a title can stand exactly on the held line.
```css
.title, .display, .hero { text-box: trim-both cap alphabetic }                 /* in the starter's roles */
.split > .flow > :first-child { text-box: trim-start cap alphabetic }          /* cap top level with the picture's top */
@supports not (text-box: trim-both cap alphabetic) {
  .split > .flow > :first-child { margin-block-start: calc((1cap - 1lh) / 2) } /* same pull, older browsers */
}
```
- **Measured in the starter:** the Hero title's box ends on the held line to the pixel, and a text column's first capitals sit level with the top of the picture beside it.
- **The fallback, measured** at 64 px, line-height 1.1 (real trim, fallback): Georgia 12.7, 13.0; Helvetica Neue 12.3, 12.3; Times New Roman 13.6, 14.0; system-ui 13.9, 12.6; Futura 10.3, 10.8. Within 1.3 px. Write it on the text element itself: `lh` and `cap` read that element's font.
- **Trim composition edges only:** titles, statements, the first line beside a picture, captions against a picture's foot. Paragraphs in a text flow stay untrimmed, and so does a figure with a label under it: old-style numerals descend into the label.
- **Trimming does not clip:** accents and descenders still paint outside the box, so leave two lines under a title that stands on a line. **`cap` is a Latin metric:** for a heading in Arabic, Thai, Devanagari, Hebrew or a CJK script leave the trim off and look.

**Snap only parallel columns** (two-column text, text beside a caption or note), where mismatched baselines read as a mistake.
```css
.parallel { --half: calc(var(--line) / 2); line-height: var(--line) }
.parallel h3 { line-height: round(up, 1.1em, var(--half)); margin-block: var(--line) var(--half) }
.parallel .media { container-type: inline-size }
.parallel .media img { inline-size: 100%; object-fit: cover;
  block-size: round(nearest, calc(100cqi / var(--ar)), var(--line)) }          /* style="--ar: 1.5" on .media */
```
Measured at 1440: line 30; a 35.5 px heading took a 45 px line-height (three half-lines); a 1333 px wide 3:2 picture came out 900 px tall (30 lines) instead of 889, the crop absorbing 11 px. Leave diagrams and logos unsnapped. In a grid, try `align-items: baseline` or `last baseline` first.

## 5. Measure
`1ch` is the width of the digit zero, wider than the average letter. Characters per line for one English passage at 18 px:

| Face | `66ch` | `50ch` | `30em` | `33em` | Zero width |
|---|---|---|---|---|---|
| Georgia | 91 | 69 | 67 | 74 | 0.61em |
| Helvetica Neue | 81 | 62 | 66 | 73 | 0.56em |
| Times New Roman | 81 | 62 | 74 | 81 | 0.50em |
| system-ui (San Francisco) | 93 | 70 | 67 | 73 | 0.61em |
| Futura | 89 | 67 | 66 | 71 | 0.62em |
| Verdana | 82 | 62 | 58 | 64 | 0.64em |

- **`66ch` set 80–93 characters**, a fifth to two fifths over. `30em` set 58–74 across the same faces.
- **Calibrate once per face.** Start at `30em`, count a real paragraph at 1440 and at 390, adjust, and store the result as `--measure`. The starter's face (Newsreader, a narrow text serif) set 70–76 characters at `30em`, so its `--measure` is `28em`: 67–70 characters a line from 768 up, 47–50 at 390, 37–38 at 320.
- **Beside a picture** the text column sets the measure: nine columns at 1440 gave 56–59 characters.
- **The cap is in `em`, so it follows the role:** a Lead standfirst under the same `--measure` is wider in px and the same in characters.
- **Use `em` for the measure.** A `ch` column changes width when the web font replaces its fallback; an `em` column does not move.
- **Targets:** a reading column 55–75, text beside a picture 40–60, captions 30–45, standfirsts 35–50, a phone 35–50; titles three lines or fewer at the wide tier. Size, measure and leading are one decision: change one, re-check the others.

## 6. Leading
Hero and Display on one to three lines 0.9–1.0; Title 1.05–1.1; Lead 1.2–1.3; Body 1.45–1.6, more for a longer line; captions and credits 1.3–1.45; scripts with stacked marks add 0.15–0.3 to the Latin value. Leading falls as size rises (Thinking with Type p. 37): too tight and strokes touch, too open and the block falls apart into lines (p. 83). The text-spacing override (line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em) is a stress test to survive, not a setting to design at.

## 7. Wrapping
```css
.prose { max-inline-size: var(--measure, 30em); hyphens: manual }
@container (inline-size < 28rem) {                                   /* .prose sits in a .slot */
  .prose { hyphens: auto; hyphenate-limit-chars: 7 3 3; -webkit-hyphenate-limit-before: 3; -webkit-hyphenate-limit-after: 3 }
}
.long  { overflow-wrap: anywhere }                                   /* URLs, handles, addresses, file names */
```
- **Break Display and Hero by hand,** one phrase a line, with `<br>`: the break is art-directed and `balance` would undo it. A phrase too long for a phone line wraps inside itself.
- **`balance`** evens the lines of up to four lines reliably: titles and quotes. It leaves the box full width, so a background or rule still spans the column. It makes a short caption look narrow: captions take `pretty`.
- **`pretty`** is an enhancement: Chromium fixes short last lines, Safari weighs the whole paragraph, Firefox wraps normally. Breaks differ by engine; fit the copy to none of them.
- **Hyphenation** needs a correct `lang`, stays off for titles, names and credits, and turns on only in narrow columns.
- **`anywhere`** also lowers the min-content width, so put it on the long string itself; on a whole column it lets an auto-sized track or flex item collapse to one character wide.
- **Ties CSS cannot make:** a number and its unit, the last two words of a Display line. Join them with a no-break space, then check the pair fits the 320 column.
- **Real marks.** Curly quotes and apostrophes, en dashes in ranges, a true ellipsis: straight marks at Display size are the first thing a designer sees.

## 8. Language and scripts
```css
:lang(ar), :lang(th), :lang(hi) { line-height: 1.75; letter-spacing: 0; hyphens: manual }
```
- **`lang` on `<html>` and on every run in another language.** It drives hyphenation, quotation marks and font fallback.
- **Name a fallback per script** in the font stack and match its apparent size to the Latin face with `size-adjust` (`fonts.md`). Capitals, italics and tracking are Latin habits; rules per script are in `type-detail.md`. Test with the project's real strings, longest name first.

Sources: scale method after Utopia (utopia.fyi/blog/clamp); the 2.5 bound, Maxwell Barvian in Smashing Magazine, Nov 2023, "Addressing Accessibility Concerns With Using Fluid Type"; WCAG 2.2 1.4.4, 1.4.10, 1.4.12 and failure F94; text-box trimming, developer.chrome.com/blog/css-text-box-trim; picture snapping after Simon Coudeville (dev.to/simoncoudeville); measure after Richard Rutter (webtypography.net/2.1.2).
