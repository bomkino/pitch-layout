# Type on slides

Read this when copy has to be fitted to a span, when a Title or Display line is sized, turned or set on a picture, or when a slide carries figures or a table.
Roles, sizes and the rules are in method.md §5; tracking, case, emphasis and other scripts are in `type-detail.md`. This file is the arithmetic and the placement.

## 1. What each role may carry

| Role | Cut | Most lines | Keep it out of |
|---|---|---|---|
| Label | text face, regular; capitals tracked | 1 | sentences; the space above a heading; a third anchor on the slide |
| Caption | text face, regular | 6 | paragraphs: past six lines it is Body; lines under 25 or over 60 characters |
| Body | text face, regular | 9 a column on a presented slide, 13 on a read slide; three columns | lines under 30 or over 65 characters |
| Lead | the deck's voice | standfirst or quote 4; a credit 1 | paragraphs |
| Title | the deck's voice | 3; 4 in an intertitle | reading text; lines broken by width |
| Display | the deck's voice, larger | 4 | system slides: it is for the deck's one to three events |

- **One size a role.** Choose each role's size once for the deck: Body 36 or 40, Lead 48 or 56, Title 80, 96 or 112. A good set steps by 1.4 or more each time: 28, 40, 56, 80 or 36, 56, 96.
- **The voice** is one family, one width and one weight for Lead, Title and Display. Its size is the only thing that changes between slides.
- **Other canvas heights.** Multiply every size by H ÷ 1080 and round to 4; round leadings to 8. `scripts/grid.py type --height 2160` prints the table.

## 2. Capacity

Characters a line at 0.5 em a character (the fit rule), rounded down, as `scripts/grid.py copyfit` reports them. Each cell is cinemascope / widescreen.

| Columns | 4 | 5 | 6 | 7 | 8 | 10 | 12 | 14 | 20 | 24 |
|---|---|---|---|---|---|---|---|---|---|---|
| Caption 28 | 27 / 19 | 34 / 24 | 41 / 29 | 48 / 34 | 56 / 40 | 70 / 50 | 84 / 60 | – / 70 | – | – |
| Body 36 | 21 / 15 | 26 / 19 | 32 / 23 | 38 / 27 | 43 / 31 | 54 / 39 | 65 / 47 | – / 55 | – | – |
| Body 40 | 19 / 13 | 24 / 17 | 29 / 20 | 34 / 24 | 39 / 28 | 49 / 35 | 59 / 42 | – / 49 | – | – |
| Lead 56 | – | – | 20 / – | 24 / – | 28 / 20 | 35 / 25 | 42 / 30 | 49 / 35 | 70 / 50 | 85 / 61 |
| Title 80 | – | – | – | 17 / – | 19 / 14 | 24 / 17 | 29 / 21 | 34 / 24 | 49 / 35 | 59 / 42 |
| Title 96 | – | – | – | 14 / – | 16 / 11 | 20 / 14 | 24 / 17 | 28 / 20 | 41 / 29 | 49 / 35 |
| Title 112 | – | – | – | – | 14 / 10 | 17 / 12 | 21 / 15 | 24 / 17 | 35 / 25 | 42 / 30 |
| Display 160 | – | – | – | – | 9 / 7 | 12 / 8 | 14 / 10 | 17 / 12 | 24 / 17 | 29 / 21 |
| Display 240 | – | – | – | – | 6 / 4 | 8 / 5 | 9 / 7 | 11 / 8 | 16 / 11 | 19 / 14 |
| Display 320 | – | – | – | – | 4 / 3 | 6 / 4 | 7 / 5 | 8 / 6 | 12 / 8 | 14 / 10 |
| Display 480 | – | – | – | – | 3 / 2 | 4 / 2 | 4 / 3 | 5 / 4 | 8 / 5 | 9 / 7 |

- **Capitals run wider:** about 0.65 em each. Multiply any figure in the table by 0.77 for a line in capitals: a film title in capitals at 656 shows 5 letters across the cinemascope canvas, not 7.
- **Lead at 48** holds a sixth more than Lead 56.

Lines that fit in r rows: (80r − 8) ÷ leading.

| Rows | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 |
|---|---|---|---|---|---|---|---|---|
| Height, px | 72 | 152 | 232 | 312 | 392 | 472 | 632 | 792 |
| Label, 32 | 2 | 4 | 7 | 9 | 12 | 14 | 19 | 24 |
| Caption, 40 | 1 | 3 | 5 | 7 | 9 | 11 | 15 | 19 |
| Body 36, 48 | 1 | 3 | 4 | 6 | 8 | 9 | 13 | 16 |
| Lead 56, 64 | 1 | 2 | 3 | 4 | 6 | 7 | 9 | 12 |
| Title 96, 104 | – | 1 | 2 | 3 | 3 | 4 | 6 | 7 |
| Display 160 | – | – | 1 | 1 | 2 | 2 | 3 | 4 |
| Display 240, 224 | – | – | 1 | 1 | 1 | 2 | 2 | 3 |
| Display 320, 288 | – | – | – | 1 | 1 | 1 | 2 | 2 |

- **Trimmed blocks are shorter.** With `text-box` trim a block is its line count × leading, less the leading, plus the cap height: one Title line at 96 is 68 px tall and fits one row; two lines are 172 px and take three.
- **On the pitch.** When the row below the block is empty, the block may take the 8 px gutter under it: lines = 80r ÷ leading. That gives Caption 2 lines a row, Body 5 lines in 3 rows and 10 in 6, Lead 5 lines in 4 rows.
- **Words** ≈ characters a line × lines ÷ 6. `scripts/grid.py copyfit c18+7 r4+6 --role body` does the sum for any span; add `--size` and `--leading` for another size, and `--text` with the real words to test them.
- **Calibrate once.** A condensed face holds about a fifth more than the table, a wide face a fifth less. Count one real line of the deck's faces and correct every figure by that ratio.

## 3. Title and Display sizes

- **Title is the working headline.** Take the largest of 80, 96 and 112 at which the deck's longest title fits its span in three lines, and use that size on every slide. A deck that ships in more than one language takes its Title size from the longest language's longest title.
- **Display fills its rows.** A statement in Display fills at least half the height of its rows and about four-fifths of their width. If it fills less, take the next size up (Thinking with Type p. 39).
- **By cap height.** Capitals that fill whole rows: size = (80r − 8) ÷ 0.72. A word with an accented capital takes size = (80r − 8) ÷ 0.95, so the accent stays inside its rows; accent tops run from 0.88 to 1.04 of the size, so measure the face.

| Rows of capitals | 2 | 3 | 4 | 5 | 6 | 8 | 9 |
|---|---|---|---|---|---|---|---|
| Cap height, px | 152 | 232 | 312 | 392 | 472 | 632 | 712 |
| Size, px | 211 | 322 | 433 | 544 | 656 | 878 | 989 |

- **Measure the real face.** Cap height runs from 0.66 to 0.74 of the size; divide by the face's own figure. Capitals set solid take a leading of 80r, so each line stands on its own rows.
- **Capitals on the line.** `text-box: trim-both cap alphabetic` on every Lead, Title and Display block puts the cap-top on the block's top and the last baseline on its foot, so `align-self: start` hangs it from a row line and `align-self: end` stands it on one. Without trim the capitals sit below the line by about leading ÷ 2 − 0.36 × size: 12 px at Lead 56, 17 px at Title 96, 22 px at Display 160. In a tool with no trim, move the box up by that amount.

## 4. Hierarchy on the grid

Three levels on a slide. The cue budget and its order are in `type-detail.md`; on the grid the order means:

- **Position** (the held line and a column of its own), then **space** (one or two empty rows), then **weight** (the voice against the text face), then **colour** (the accent, when this is its one job), then **size** (a step in the table).
- **Steps that work alone** (1.4× or more): Caption to Body 40, Body to Lead 56, Lead to Title, Title to Display.
- **Steps that need a second cue:** Label to Caption (1.17×), Caption to Body 36 (1.29×), Body 40 to Lead 48 (1.2×). Add position, weight or case.
- **Build it in black and white first.** Add colour when the ranking already reads (Layout Essentials p. 100).

## 5. Leading

- **The ratio falls as the size rises:** 1.43 at Caption, 1.33 at Body, 1.14 at Lead, 1.08 at Title, 1.0 at Display 160, 0.93 at 240, 0.9 from 320 up (Thinking with Type pp. 37, 83). A leading under 1.0 is for capitals, or for lines where no descender sits over an ascender or a capital: look at each pair.
- **Meeting points.** Caption meets the rows every line pair (80 px). Body meets them every 5 lines (240 px), Lead every 5 lines (320 px). Caption beside Body starts on the same row line and meets it again every 240 px: 6 Caption lines to 5 Body lines.
- **Parallel columns share one leading** and one first baseline.
- **Leading stays on the 8 px unit:** 32, 40, 48, 56, 64, 88, 104, 120. Body 40 takes 56 for a deck that is read and 48 for a short presented paragraph.

## 6. The held line and the hang lines

The device names one line for the deck (method.md §1). How to hold it:

- **Stand or hang, once.** Every title in the deck stands on the line (its last baseline on it) or hangs from it (its cap-top on it). Choose one and keep it; an event's Display stands or hangs the same way.
- **Where it sits.** A line at the lower third (the foot of r8, y 696) takes titles that stand, with Body and captions hanging from r9 or r10 under it. A line in the upper third (the top of r4, y 304) takes titles that hang. A title line on row 2 (y 144) leaves the whole field to the picture or the text (Grid Systems p. 46).
- **Mark it once.** A rule, a tick in the margin or the picture's own horizon makes the line visible. Type that stands directly on a full-width rule reads as underlined: mark the margin, or run the rule where the type is not.
- **Head room.** Row 1 carries no reading text on a system slide. Display and pictures may enter it.
- **Tops hang, bottoms rag.** Text ends where it ends. Leave the rest of the span empty; leading and tracking stay as they are (Thinking with Type p. 143).
- **One empty flank** of one to six columns, on the same side through an act.
- **Beside a picture** the text's cap-top sits on the picture's top, or its last baseline on the picture's foot (`align-self: end`).

## 7. Type on pictures

Contrast figures are in method.md §6. Measure against the worst pixel under the text: the lightest for light type, the darkest for dark. Take the first of these that works:

1. **A calm region** larger than the text block by a row above and below and a column each side. Re-crop or mirror the picture to make one.
2. **A found surface** inside the picture, a wall, a sky, a table top, with the type aligned to its edge (Pioneer p. 137).
3. **A letterbox bar or an opaque band** that touches the canvas edges.
4. **A gradient** in the picture's own dark, no larger than the text block plus one row. Last resort.

- **Subtitles and lower thirds** sit on the calm side, on the held line: a name in Title, one or two Caption lines under it.
- **Faces stay clear.** Type goes round a face and round the sharpest detail.
- **Behind the subject.** A Display title may pass behind a ridge, a roof or a shoulder: put the subject's silhouette in a layer above the type and keep every letter recognisable (Pioneer p. 147).

## 8. Turned type

Display may turn; reading text stays level. One angle a deck, taken from the grid, so turned baselines pass through grid intersections.

| Canvas | Rise | Angle | Longest line inside the margins | Characters at Display 160 |
|---|---|---|---|---|
| Cinemascope | 1 row per 3 columns | 14.9° | 2467 px | 30 |
| Cinemascope | 1 row per 2 columns | 21.8° | 2563 px | 32 |
| Cinemascope | 1 row per column | 38.7° | 1524 px | 19 |
| Widescreen | 1 row per 4 columns | 15.5° | 1777 px | 22 |
| Widescreen | 1 row per 3 columns | 20.3° | 1826 px | 22 |
| Widescreen | 1 row per 2 columns | 29.1° | 1958 px | 24 |
| Widescreen | 1 row per column | 48.0° | 1281 px | 16 |
| Both | upright | 90° | 952 px | 11 |

- **CSS:** `rotate: -21.8deg; transform-origin: left bottom` on a block with `class="free"`; a negative angle rises to the right. Choose rising or falling once for the deck.
- **One flush edge.** Every turned line starts on the same turned edge.
- **Upright** type reads upward and stands on a column edge. Turn the line; the letters stay side by side (`type-detail.md`).

## 9. Title treatments

One treatment serves every system slide of a deck. The title card takes one of the others, in the same voice.

1. **Title on the held line.** One size, three lines at most, broken by phrase. The default.
2. **Title hung on row 2.** Cap-top on y 144, content from r4 or r5 (Grid Systems p. 46).
3. **Display statement.** The title is the slide: T1 or T2 as an event.
4. **Cropped word.** Capitals six to eight rows tall, cut by an edge or by the subject: E1.
5. **Panel.** Title on a flat panel, the other name on the ground at the same size: E3.
6. **Turned.** One angle, or upright beside a table: E5, E6.
7. **Axis.** Title right-aligned to a golden gutter, credits flush left from it, one size.
8. **Size-justified stack.** Each line sized to one measure: E8.
9. **One-word lift.** One word at Display, the rest Body or smaller: 240 with Body, 160 with Caption (Thinking with Type p. 174).

## 10. Figures and tables

Figure style, units, decimal alignment and rules are in `type-detail.md`. On a slide:

- **Nine figures at most, one hero.** A six-column zone holds 10 characters at Title 112 on cinemascope and 7 on widescreen; fourteen columns hold 5 characters at Display 480 and 4.
- **Figures stand on the held line;** each one's meaning hangs under it in Caption. Unit and source stay on the slide; the source is a Label line on y 1016.
- **Presented and read.** On a presented slide the scope fits one Caption line and the method is spoken. On a slide sent to be read, the method (who measured, how, how many) is on the slide in Caption. The rules for what a figure may claim are in `type-detail.md`, under Figures as evidence.
- **Table rows sit on the row pitch:** one Body line a row for up to 8 data rows on r4–11, or Caption at two lines a row for up to 16. A longer table is two slides.
- **Columns:** words flush left, numbers flush right to the column's end, one empty column between, the header in Label capitals on the row above.
- **Start with no rules.** Add one at a group boundary and one above a total. Band long rows with a pale tone of the ground in place of boxed cells (Thinking with Type pp. 157, 159).
