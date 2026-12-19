# Constructions

Read an entry the first time you build its slide. Read the file when the score needs a construction that the table in method.md §3 lacks, or when a deck runs past twelve slides.
It holds all 35 constructions with pixels and copy capacity on both canvases, the rules for events, and the five ways to break the grid.

Spans are columns (c) and rows (r); the formulas are in method.md §4. Characters a line come from the fit rule in method.md §5, rounded down; words are characters ÷ 6. Any construction may be mirrored: *left edge through cN* becomes *c(25 − N) to the right edge*, the same pixels. For any other span run `scripts/grid.py span c18+7 r4+6`; for copy, `scripts/grid.py copyfit c18+7 r4+6 --role body`, with `--size` and `--leading` for any other size. Moving a construction to a third canvas: `canvases.md`.

**How to use them.** Two or three constructions carry a deck. Shift their rows so every title stands on or hangs from the deck's held line; the rows given here are the defaults for a line at the foot of row 8 (y 696) or a title hung on row 2 (y 144). *Push* is a construction's loud form. Spend it on an event, of which a deck has one to three.

## Index: from the slide's job to a construction

| The slide must | Use |
|---|---|
| Open the deck | P1 as the title card, E1, E3, E4, E5, T2; a cold open (P1, no words) before it |
| Set a world or a tone | P1, P11, P7, E7 |
| Show one frame and stop | P1, P5 |
| Show a still with a few facts | P2, P9 |
| Pair a picture with a paragraph | P3, P4, T10 |
| Introduce a character, a place, a product | P13, P4, P10, T2, P12 |
| Show a cast, a team, an ensemble | P13 in a run, P10, P7, T5, P6 |
| Compare two things; show a change | P14, P6, T5 |
| Show references or a moodboard | P7, P11 |
| Show a sequence: storyboard, steps, episodes | P8, T9, T8 |
| Land one sentence | T1, T2, T7 |
| Carry running text: synopsis, intent | T3, T10 |
| Show numbers | T4, T5, T8 |
| List credits, facts, comparables | T5, E6, P9 |
| Quote someone | T7, T1 |
| Start an act | P1 with the act's name as a Title, E2, T6, E1 |
| Map a season, a rollout, a schedule | T11, E6, T9 |
| Be the key art | E4, P12, E5, E3 |
| Turn the story | E10, E9, E1, E7 |
| Make the title the image | E8, E1, E5, E3 |
| Close | T1 as the end card, T5 as end credits, P2 |

## Picture-led

**P1 Full bleed** · M; L as the title card · cold open, a frame held, the title card
- Cinemascope: picture 2576 × 1080. Type: a Title on the picture's calm side, on the held line (20 characters at 96 in ten columns); or one Label line standing on y 1016; or none.
- Widescreen: picture 1920 × 1080. A Title of 14 characters at 96 in ten columns.
- Push (the title card): the title in Display at 320 or more, standing on the held line, cut by a canvas edge or passing behind the subject. Test the supplied frame against one much tighter crop and keep the one with an opinion (Layout Essentials p. 150).
- Watch: a centred title on a dimmed picture; type across the subject.

**P2 Letterbox and band** · M · a still plus a few facts
- Cinemascope: picture 2576 × 1080, subject above y 700. Opaque band y 784–1080, edge to edge. In the band on r10–11: one Lead line at c1–14 (49 characters, two lines at most) and facts in Caption at c17–23 (48 characters × 3 lines).
- Widescreen: the same band. Lead holds 35 characters, Caption 34.
- Letterbox form: picture edge to edge on r3–10 (y 224–856, a 4.1:1 crop), bars in the darkest ground, a Title standing on the foot of r2, Caption lines on r11 from c1, c9 and c17. On widescreen the picture takes r2–11 (1920 × 792, true scope); the bars are 144 px, so the Title is 80 to 96 and stands on the foot of r1, and one Caption line stands in r12.
- Push: the band in the accent or the second ground.
- Watch: a floating translucent box; the subject under the band; a band that stops short of an edge.

**P3 Side bleed and text** · M · a picture with a paragraph
- Cinemascope: picture x 0–1680 (left edge through c16), full height, 65% of the canvas. c17 empty. Text c18–24 (684 px): a Title on the held line (17 characters a line at 80, 14 at 96), Body under it (38 characters a line).
- Widescreen: picture x 0–1024 (through c13), 53%. c14 empty. Text c15–24 (704 px): the same Title capacity, Body 39 characters.
- Push: put the Title's line on a line inside the picture, a horizon or an eyeline; set the Body one weight lighter instead of one size smaller.
- Watch: filling the empty column; text that meets nothing on the picture; presented copy past 70 words.

**P4 Half bleed** · M · a character, a place, a product; a run of them
- Cinemascope: picture x 0–1280 (through c12), half the canvas. c13 empty. Title c14–23 on the held line (24 characters a line at 80, 20 at 96). Body c14–22 under it (49 characters a line).
- Widescreen: picture x 0–880 (through c11), 46%. c12 empty. Title and Body both c13–23: Title 19 characters at 80, 16 at 96; Body 43.
- Push: spec form: in place of Body, two Caption columns at c14–17 and c19–22 (wide: c13–17 and c19–23) for facts of three or four words.
- Watch: in a run, mirror alternate slides and keep every Title on the one line; a subject who looks out of the slide.

**P5 Pause** · Q · the best frame; relief after a dense slide
- Cinemascope: a full bleed with no words and no anchors. Inset form: picture c1–17, r1–12 (1684 × 952, 16:9, 58% of the canvas), c18 empty, Caption c19–24 in three lines of 41 characters, the last on the picture's foot (y 1016).
- Widescreen: a full bleed; a caption, if any, is one Caption line on the picture's calm side.
- Push: hold the frame just before something happens.
- Watch: type on the subject; a caption crowding the frame's edge.

**P6 Row of five** · Q · compare near-equals
- Cinemascope: five frames of 4 × 5 (384 × 392, square) at c3–6, c7–10, c11–14, c15–18, c19–22, standing on the held line (default: r4–8). One Caption line c3–10 hangs two rows under them.
- Widescreen: the same spans give five uprights of 272 × 392 (0.69). Wider frames: four of 5 × 5 (344 × 392, 0.88) at c3–7, c8–12, c13–17, c18–22.
- Push: crop all five to one head size and one horizon so only the difference shows.
- Watch: a sixth thing added because the slide looks unfinished; frames of five different crops.

**P7 Field with hero** · D · moodboard, cast wall, references
- Cinemascope: 18 modules of 4 × 4 (384 × 312), six across, three down. The hero takes 2 × 2 modules (784 × 632). Five modules stay empty in one piece.
- Widescreen: 12 modules of 6 × 4 (416 × 312), four across, three down. Hero 848 × 632. Three modules stay empty in one piece.
- Push: hero merge off-centre; captions in tracked Label capitals at each module's foot read as the rules of the field.
- Watch: a field with no hero; cut-outs on mixed grounds (give them one ground colour); every module filled.

**P8 Strip** · D · storyboard, steps, episodes
- Cinemascope: four frames of 6 × 3 (584 × 232, 2.5:1) at c1–6, c7–12, c13–18, c19–24 on r1–3, r5–7 and r9–11; one Caption line each (41 characters) on r4, r8, r12. Twelve frames; the slide drops its anchors.
- Widescreen: same spans; frames 416 × 232 (16:9), captions 29 characters.
- Push: steps form: a Title c1–10 on r2, then six steps of 4 columns (wide: four of 6), each a 4 × 4 picture on r6–9 with its caption on r10–11.
- Watch: arrows (order and position already navigate); a third band when eight frames tell it.

**P9 Caption column and main** · M · an image-led slide with real captions or credits
- Cinemascope: caption column c1–6 (584 px, 41 characters in Caption). c7–8 empty. Picture c9–24, r1–12 (1584 × 952, 5:3, 54% of the canvas).
- Widescreen: caption column c1–6 (416 px, 29 characters). c7 empty. Picture from c8 to the right edge, full height (x 608–1920, 1312 × 1080).
- Push: hang the column's first item from the held line; a second picture in the column at 6 × 4 only when the two are a pair.
- Watch: filling the column. A column with one caption in it is correct.

**P10 Frieze on a line** · M · ensemble cast, timeline
- Cinemascope: the line is the gutter after r10 (y 856–864), drawn as an 8 px rule from c2 to c23 (x 196–2380). Cut-outs or portraits stand on it at uneven intervals. Captions of two lines hang under each from y 864. A Title hangs on r2.
- Widescreen: rule x 176–1744; same rows.
- Push: one figure sharp, the others blurred or held in one tone: the line gets a lead (Pioneer p. 173).
- Watch: even intervals (it turns into P6); a third caption line, which lands on the anchors; feet cropped off the rule. The frieze brings its own line: it suits a deck whose held line is this one, or it is the one slide that breaks the system.

**P11 Crop mosaic with title band** · L · tone overture, the world of the story
- Cinemascope: full bleed. Five to seven cells butted with no gutter, edges on column starts and row starts, sizes unequal, every cell a detail crop. Opaque band y 624–776 (r8–9), edge to edge, holding the title in Title 112 (42 characters).
- Widescreen: same rows; the band holds 30 characters.
- Push: crop until each cell holds one thing (an eye, a glove, three letters of a sign); make one cell at least four times the smallest.
- Watch: whole frames in the cells (that is a contact sheet); equal cells; the band laid over the best cell.

**P12 Scale collision** · L · key art
- Cinemascope: a giant crop across c1–15 (x 0–1580), cut by the top and left edges. A whole small figure at c19–21, r9–11 (284 × 232), a fifth of the giant's scale or less, standing on a flat band y 784–1080. Needs a clean cut-out.
- Widescreen: giant x 0–1168; figure 200 × 232; same band.
- Push: headline in the giant's dark mass; the payoff line in Caption at the foot of c19.
- Watch: evening out the two sizes (the ratio is the drama: Pioneer p. 43); a faked cut-out. With no cut-out, use T2 or P2.

**P13 Lower third** · M · a character, a contributor, a place, one execution
- Cinemascope: picture 2576 × 1080, the subject in two-thirds of the frame, the face above the held line. On the calm third: the name as a Title standing on the held line (default: the foot of r8, y 696), 20 characters at 96 in c1–10. One or two Caption lines hang under it from r9 in c1–8 (56 characters a line). Nothing else.
- Widescreen: the name holds 14 characters at 96 in c1–10; the Caption 40 characters in c1–8.
- Push: in a run, alternate the side the subject sits on and keep every name on the one line.
- Watch: a name over the subject's body; a scrim under the name (move the name or crop again); a third line of text.

**P14 Match cut** · M · before and after, two worlds, cause and effect
- Cinemascope: two pictures, x 0–1280 and x 1296–2576, full height. The 16 px gutter after c12 is the cut, in the ground colour. One line both pictures share (a horizon, an eyeline, an arc) crosses the cut at the held line. One Caption line on each, on a calm region, standing on the foot of r11; or none.
- Widescreen: x 0–952 and x 968–1920.
- Push: match the shape and change the world: the same curve or gesture in two places or two times, with the grade changed across the cut.
- Watch: two pictures that share no line (that is a split screen); a caption that explains the match.

## Type-led

**T1 Intertitle** · Q; L in Display · the sentence the room repeats; the end card
- Cinemascope: the words alone on a ground from the grade, from c1, standing on or hung from the held line, broken by phrase. A Title line holds 59 characters at 80, 49 at 96, 42 at 112.
- Widescreen: 42 characters at 80, 35 at 96, 30 at 112.
- Push (an event): Display across c1–24, r2–11. It holds 19 words at 160, 9 at 240, 4 at 320, one word of 9 letters at 480 (wide: 14, 7, 3, and 7 letters). Tone-only variant: one or two lines recede to the 3:1 floor, about 30 to 38 points of lightness from the ground (Pioneer p. 187).
- Watch: more words than the size holds (a longer sentence is a standfirst in T3, or two slides); lines broken by width; a sentence hung so low that two-thirds of the slide stay bare.

**T2 Half statement, half bleed** · L · a claim and its proof
- Cinemascope: picture from c13 to the right edge (x 1296–2576), half the canvas. c12 empty. Statement c1–11, r2–11 in Display 160: 13 characters × 4 lines, 8 words. Quiet form: the statement in Title 96 on the held line, 22 characters a line.
- Widescreen: picture x 968–1920. Statement c1–11 in Display 160: 9 characters × 4 lines; in Title 96, 16 characters a line.
- Push: one or two words a line; widen the statement to c1–12 so its longest line ends 16 px from the picture.
- Watch: statement and picture saying the same thing. The picture is the proof.

**T3 Lowered columns** · D · synopsis, statement of intent
- Cinemascope: a standfirst from c1, standing on the held line (default: the foot of r8): in Title, 49 characters a line at 96; in Lead across c1–20, 70 characters. Body at c1–7, c9–15, c17–23 (38 characters a line) from the second row under it down to r11: three lines a column with the default line, eight with the line at the foot of r5 (50 words a column).
- Widescreen: the standfirst holds 35 characters a line at 96, 50 in Lead across c1–20. Body at c1–11 and c13–23: 43 characters a line.
- Push: the standfirst at Title size, so the slide reads from across the room, and Body only for what the standfirst cannot say.
- Watch: past 120 words split the slide and keep the columns on their row (Layout Essentials p. 49); columns that differ in depth by more than two lines.

**T4 Key figures** · D · numbers
- Cinemascope: up to three figures in Title, standing on the held line at c1–10, c13–18 and c19–24: a six-column zone holds 10 characters at 112. A Caption hangs under each from the next row (41 characters × 3 lines in six columns). One figure takes the accent. The source is a Label line on y 1016.
- Widescreen: a six-column zone holds 7 characters at 112; its Caption 29 characters a line.
- Push (an event): one figure in Display 480 at c1–14 (5 characters; wide: 4), standing on the held line; the others in Lead at c17–24.
- Chart form: the hero figure in Title at c1–10 on the held line; the chart in a frame at c13–24, r2–8 (1184 × 552; wide: 848 × 552), its zero on the held line, so bars stand where titles stand. Bars that run sideways start on a column edge. Marks take the subject's own unit where it has one (seats, frames, rounds, bottles), with one Label saying what a mark is worth; a hundred marks, ten by ten, show a share. Every chart in the deck keeps this frame and this zero.
- Watch: more than nine figures; a unit or a source missing from the slide; three equal boxed zones.

**T5 End credits** · M · credits, team, facts, comparables
- Cinemascope: an axis list. The axis is the gutter after c9. Roles right-aligned in c3–9, ending at x 980; names flush left from c10 (x 996). One size; weight or tone tells role from name. A role holds 38 characters at Body, 24 at Lead.
- Widescreen: roles end at x 736, names start at x 752. A role holds 27 characters at Body, 17 at Lead.
- Push: set it on the last frame, on the picture's calm region or the darkest ground: names in Lead, roles in Lead at the 3:1 floor. A second axis in the gutter after c15 (x 1580–1596; wide: x 1168–1184) carries a second pair.
- Watch: rules, dots or leaders. The gutter is the line (Pioneer pp. 170–171).

**T6 Two-scale** · L · a divider that carries content
- Cinemascope: headline in three lines of Display 160, full width, from y 64 to y 544 (r1–6 on the pitch): 29 characters a line. r7 empty. On r8–11: eight Caption columns of 3 (284 px, 20 characters × 7 lines).
- Widescreen: headline 21 characters a line. On r8–11: four Caption columns of 6 (416 px, 29 characters × 7 lines).
- Push: two lines of Display 240 in place of three of 160 (19 characters a line; wide: 14): that is 8.6:1 against Caption (Pioneer p. 189).
- Watch: a third size between the two; sentences in 3-column cells. Those hold names, dates and places; sentences take five columns of 4 with an empty column between (c1–4, c6–9, c11–14, c16–19, c21–24).

**T7 One-word quote** · M; L with the word lifted · press line, audience line, insight
- Cinemascope: the quote in Title from c1, standing on the held line, broken by phrase (49 characters a line at 96). Source in Label capitals, hung from the next row.
- Widescreen: 35 characters a line at 96.
- Push (an event): one word of the quote in Display 240 at c2–22, r3–6 (17 characters; wide: 12); the whole quote in Body at c2–11, r8–10 (54 characters × 4 lines; wide: 39); source in Label capitals on r11. Lift the word that carries the judgement, not the name of the thing judged.
- Watch: lifting more than one word; a quote past four lines.

**T8 Banded matrix** · D · journey, funnel, arc by episode
- Cinemascope: a Title c1–10, r1–4, in two lines (17 characters a line at 112). Intro in Body c13–22, r2–4 (54 characters × 4 lines). Matrix on r5–12 in six columns of 4 (27 characters in Caption): reversed header band r5, definitions r6, evidence r7–10, reversed conclusion r11–12.
- Widescreen: four columns of 6 (29 characters). Title 12 characters a line. Intro c13–24 (47 characters).
- Push: set the conclusion band in Body and the evidence in Caption, so the answer outranks the working (Layout Essentials p. 56).
- Watch: this is the densest slide a live pitch bears: follow it with P5 or T1. The matrix takes row 12, so the slide has no anchors.

**T9 Stair** · M · acts, beats, release windows
- Cinemascope: five to seven Lead lines, each one column right and one row down from the last: line 1 at c2, r3; line 7 at c8, r9. A 38.7° stair.
- Widescreen: the same step is 48.0°. For a shallower stair step two columns a row (29.1°).
- Push: Title 112 stepping two columns and two rows, four lines; a second stair of Caption lines descending beside it (Pioneer p. 245).
- Watch: more than seven steps; unequal steps. The fixed interval is what the eye reads as time.

**T10 Panel** · M · a note beside the work, comparables, a caveat
- Cinemascope: main c1–16. c17 empty. Tinted panel from c18 to the right canvas edge, full height (x 1796–2576). Panel text c19–24 in Caption (41 characters), one column inside the tint.
- Widescreen: main c1–14. Panel from c16 (x 1184–1920). Panel text c17–24 (40 characters).
- Push: band form: the tint runs edge to edge from the top edge through r5 (y 0–456), the note inside it on r2–4, the main part from r7.
- Watch: a panel that shares no face, colour or rule with the main part reads as an advert; a tint that ends flush with the text's edge (Grid Systems p. 102).

**T11 Programme field** · D · season map, rollout, calendar
- Cinemascope: field of 4 × 4 modules (384 × 312), six across. Colour means one category. The headline takes a 2 × 1 merge (784 × 312). Photographs fill single modules.
- Widescreen: 6 × 4 modules (416 × 312), four across. Headline merge 848 × 312.
- Push: let one cut-out step out of its module (that is the slide's one break).
- Watch: a tint too dark for the text on it (keep 4.5:1); a colour that means two things; every module filled.

## Events

A deck has one to three events, usually the title card, the turn and the close. Each stands between quiet slides, and no slide holds two. The cover is one of P1 as the title card, E1, E3, T2, E4 or E5. Three rules govern every event (E1 to E10, P11, P12, T2, T6, and any Push).

- **One origin, one ratio, one angle.** Write them in one line before building, for example `origin x 988 y 700 · sizes × 2 · angle 21.8°`. Every edge of the image and of the text block then comes from that line. Sizes multiply: 1, 3, 8 rows (72, 232, 632 px) or 1, 2, 4, 8 columns, five steps at most, and one form too large to fit (Pioneer pp. 102–103, 109).
- **Two sizes, 8:1 or more.** Pairs from the type table: 240 with Caption (8.6:1), 320 with Body (8.9:1), 480 with Lead (8.6:1), capitals six rows tall with Label (27:1).
- **Drama only about something true of the subject.** The crop, the collision or the angle states a fact of the story: who is larger, what is about to fall, which way things lean. Say that fact in six words. If the sentence will not come, build a system slide (Pioneer p. 32).

An event keeps the deck's voice and, where it can, its held line: the cropped word stands on the line the titles stand on.

**E1 Cropped word** · L · the title treatment, a theme, an act break
- Cinemascope: one word in capitals six to eight rows tall (cap height 472–632 px, size 656–878), standing on the held line, cut by one canvas edge. At 0.65 em a capital it shows 5 letters at 656 and 4 at 878 between column 1 and the cut edge. All else Label size.
- Widescreen: 4 letters at 656, 3 at 878. A longer word takes a narrower cut of the deck's own family, chosen once for the whole deck.
- Push: push a third of a letter past the edge, on the side the word's sense points to; or pass the word behind the subject.
- Watch: a second event on the same slide; a crop that removes the letter the word is recognised by.

**E2 Opener pair** · L, M · the start of an act
- Cinemascope: slide A: full bleed with one word or numeral six rows tall (size 656). Slide B: the act's ground; Body at c5–11 and c13–19 on r3–10: 38 characters × 13 lines a column.
- Widescreen: slide B: one column, c6–19: 55 characters × 13 lines, 119 words.
- Push: act colours are shifts of one master colour: hold lightness and saturation, move the hue (Layout Essentials p. 88).
- Watch: a rainbow of chapter colours; filling both columns (they hold 164 words; the ceiling is 120); a pair on every act, which spends the deck's three events on dividers.

**E3 Panel on ground** · L · cover; a series of covers
- Cinemascope: a flat panel x 0–2180 (left edge through c21), y 384–936 (r5–11), holding the title in Display: 17 characters × 2 lines at 240. The maker's name on the ground, r2–4, at the same size. 396 px of ground stay free at the right.
- Widescreen: panel x 0–1600; 12 characters × 2 lines at 240; 320 px of ground at the right.
- Push: the panel keeps one free edge; a series changes only the panel's colour (Pioneer p. 193).
- Watch: centring the panel; a size difference between the two names. The panel does the ranking.

**E4 One origin** · L · generated cover or key art
- Cinemascope: origin at x 988, y 700 (the gutters after c9 and r8). Generate the image from it: a fan every 15°, rings, a sweep. Title baseline on y 700; credit block's left edge on x 996. The largest forms leave the canvas on two sides.
- Widescreen: origin x 744, y 700; credit block from x 752.
- Push: place the text block in the first sketch, in the quiet zone opposite the mass, and take its edges from the image (Pioneer pp. 102–103).
- Watch: a form with no source in the subject (a radar's sweep for an air-traffic drama, yes; rings because rings look designed, no).

**E5 One angle** · L · cover, act break
- Cinemascope: three to five Display lines turned to one grid angle, sharing a flush edge. Shallow, across the canvas: 14.9° or 21.8°. Steep: 38.7°, confined to c13–24.
- Widescreen: shallow 15.5° or 20.3°; steep 48.0°, confined to c13–24.
- Push: turn the panels or the picture to the same angle and let them overlap the type (Pioneer p. 111).
- Watch: a second angle; long lines at the steep angle (limits in `type.md` §8); turned reading text.

**E6 Upright title with table** · M · title plus schedule, territories, episodes
- Cinemascope: title turned 90°, reading upward, in c1–3: Display 240 holds 7 characters in the 952 px of height, Display 160 holds 11. Its baseline sits on the gutter after c3. A horizontal table on r6–7 from c4 (x 396): cells of five columns, three Caption lines of 34 characters.
- Widescreen: c1–3 is 200 px wide: title in Display 160. Table from x 320; cells hold 24 characters.
- Push: the table's first column starts on the title's baseline, so two reading directions share one line (Pioneer p. 168).
- Watch: boxes round the table; a title past 11 characters (long titles stay horizontal).

**E7 Running line** · L · once a deck, across three to five slides
- Cinemascope: an accent phrase in capitals five to nine rows tall (size 544–989) running behind the gridded content, cut at a different point on each slide, as if a camera tracked along it. About 7 letters show per slide at 544.
- Widescreen: same sizes; about 5 letters show per slide at 544.
- Push: let the phrase finish on the slide where the act turns (Layout Essentials pp. 84–85).
- Watch: the line across a face; an accent too close in tone to the Body on top of it; a second running line.

**E8 Size-justified stack** · L · tagline, title
- Cinemascope: each line sized to fill one measure: size = measure ÷ (0.5 × the line's characters), or ÷ (0.65 × characters) in capitals. One family, one weight. Flush left, or bled off an edge. On the full width a line of 29 characters or fewer stays at 160 or more.
- Widescreen: 21 characters or fewer.
- Push: break by grammar so the heaviest word gets the shortest line and the largest size (Thinking with Type p. 60).
- Watch: centring the stack; a second family; a line so long it falls to Title size.

**E9 Insert** · X · the turn of the story
- Cinemascope: an artefact from the subject's world shown whole, on its own grid, the slide's ground running to every edge: a script page, a newspaper front, a contact sheet, a message thread. Anchors vanish for that slide and return on the next.
- Widescreen: the same. On both, an upright artefact stands at full height with one edge on a golden gutter; a wide one fills the canvas.
- Push: use the real artefact, or build it to its real proportions and type; the room should take a second to see it is part of the deck.
- Watch: an insert in the first five slides; a second insert in one act; an artefact from outside the story (Layout Essentials pp. 166–167).

**E10 Aspect turn** · X · the turn of the story
- Cinemascope: through the first acts every picture sits in one frame narrower than the canvas: 16:9 bleeding one side through c18 (1880 × 1080), or the letterbox of P2. On the slide where the story turns, the frame opens to the full canvas with no words.
- Widescreen: the first acts in a scope letterbox, edge to edge on r2–11 (1920 × 792); the turn opens to the full 1920 × 1080.
- Push: the reverse: a deck of full bleeds closes to a tall 4:5 frame (bleed side through c8; wide: c11) for its one intimate scene.
- Watch: a ratio that changes more than once; a change with no turn in the story behind it.

## Ways to make a title perform

One move for the title, chosen for what it means, and made once, on the title card (Thinking with Type pp. 62, 82, 89, 93, 104–105).

- **Cut and return.** The title leaves one edge and re-enters on the next slide.
- **Spacing that acts.** One letter knocked loose, or letters crushed together, or letters drifting apart: the move enacts the word. One move only.
- **Threaded.** A credit block in Caption on a 96 px leading; the title in Lead on the same 96 px, offset 48 px, runs between its lines.
- **Mirrored scripts.** Two scripts, or title and credit, turned 90° and set back to back on one axis, across the picture's main line.
- **Mass with one way in.** A wall of reviews or credits as texture in Caption, with one entry in Lead that the eye can find.
- **One displaced line.** One line of a block slid out by two columns does the work of a highlight.

**Pastiche guard.** Keep the logic, change the surface: generate the form from the subject's own objects. A slide that carries a flat primary ground, turned bars, bold lowercase grotesque and black, white and red all at once reads as a costume; change two of the four.

## Breaking the grid

A break is a departure on a slide whose construction does not call for it. E1, E5, E7 and P1 are constructions: their crop, angle and bleed are their rule. Five breaks are sanctioned.

1. **A cut-out crossing column lines.** One cut-out 8 to 10 columns wide (wide: 11 to 14) standing on the held line or on a rule drawn at one, text clear of it by a column. Two forms: a silhouette inside a rectangular passage (P3, P4, T3); a cluster of cut-outs on the deck's angle within c8–18, labels right-aligned to the end of c7 and flush left from c19, hairline leaders that never cross.
2. **An element crossing a gutter by a whole column.** A bar, a caption block or a panel overlaps its neighbour by exactly one column or one row (100 px or 80 px; wide: 72 px or 80 px). A 20 px overlap reads as a slip.
3. **A bleed.** An element the construction holds inside the margins runs off one canvas edge: the fifth frame of P6, a figure in T4. It crosses the margin completely.
4. **Turned Display.** One Display line at the deck's angle or at 90° on an orthogonal slide. Reading text stays level.
5. **An insert slide.** E9.

- **Ration.** One break a slide, and it counts as one of the deck's events. None in the first three slides; no insert in the first five. The slide after a break returns to the system.
- **Reason.** The break echoes something in the content: the boxer leans over the ropes, so the cut-out leans over the column line. Name what it echoes in the score (Layout Essentials pp. 148, 166).
- **Hold.** The held line, the anchors and the voice stay where they are on a broken slide; only the insert drops them.
- **Three times is a system.** A break used on three slides belongs in the device lines as a rule of the deck.
