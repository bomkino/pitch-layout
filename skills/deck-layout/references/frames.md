# Frames, picture grids and plates

Read this when a picture needs a frame in pixels, when a slide holds several pictures, or when a picture does not exist yet and a plate stands in.
The short frame table and the picture rules are in method.md §6; this file adds every frame's size and fit, the field systems, the named lines and the plate spec.

**Reading the tables.** *Bleed side through cN* runs from the left canvas edge to the end of column N: `grid-column: full-start / c N+1`. Mirrored it runs from column 25 − N to the right edge. Insets and modules are columns × rows inside the margins. Fit is the frame's ratio against the format's. Within 3% the crop is invisible. A row marked *crops* loses that share of the picture: use it where the picture may be cropped. `scripts/grid.py frames 3:2` lists every span within 3% of a ratio.

## Cinemascope, 2576 × 1080

| Frame | Pixels | Ratio | Format and fit |
|---|---|---|---|
| Full bleed | 2576 × 1080 | 2.39 | scope, −0.2% |
| Bleed side through c21 | 2180 × 1080 | 2.02 | 2:1, +0.9% |
| Bleed side through c19 | 1980 × 1080 | 1.83 | 1.85 flat, −0.9% |
| Bleed side through c18 | 1880 × 1080 | 1.74 | 16:9, −2.1% |
| Bleed side through c16 | 1680 × 1080 | 1.56 | crops: a 3:2 picture loses 3.6% of its height |
| Bleed side through c15 | 1580 × 1080 | 1.46 | 3:2, −2.5% |
| Bleed side through c14 | 1480 × 1080 | 1.37 | 4:3, +2.8% |
| Bleed side through c12 | 1280 × 1080 | 1.19 | 6:5, −1.2%; half the canvas |
| Bleed side through c10 | 1080 × 1080 | 1.00 | square, exact |
| Bleed side through c8 | 880 × 1080 | 0.81 | 4:5 portrait, +1.9% |
| Bleed side through c6 | 680 × 1080 | 0.63 | crops: a 2:3 one-sheet loses 5.6% of its width |
| Inset 21 × 11 | 2084 × 872 | 2.39 | scope, exact |
| Insets 6 × 4, 9 × 6, 12 × 8 | 584 × 312, 884 × 472, 1184 × 632 | 1.87 | 1.85 flat, within 1.3% |
| Insets 17 × 12, 10 × 7 | 1684 × 952, 984 × 552 | 1.77, 1.78 | 16:9, −0.5%, +0.3% |
| Insets 16 × 12, 8 × 6, 4 × 3 | 1584 × 952, 784 × 472, 384 × 232 | 1.66 | 5:3, within 0.7% |
| Insets 13 × 11, 12 × 10, 6 × 5 | 1284 × 872, 1184 × 792, 584 × 392 | 1.47 to 1.49 | 3:2, within 1.8% |
| Inset 15 × 12 | 1484 × 952 | 1.56 | crops: a 3:2 picture loses 3.8% of its height |
| Inset 13 × 12 | 1284 × 952 | 1.35 | 4:3, +1.2% |
| Insets 9 × 11, 8 × 10, 4 × 5 | 884 × 872, 784 × 792, 384 × 392 | 0.98 to 1.01 | square, within 2% |
| Inset 10 × 12 | 984 × 952 | 1.03 | crops: a square loses 3.3% of its height |
| Insets 8 × 12, 4 × 6 | 784 × 952, 384 × 472 | 0.82, 0.81 | 4:5 portrait, +2.9%, +1.7% |
| Inset 6 × 11 | 584 × 872 | 0.67 | 2:3 one-sheet, +0.5% |
| Inset 5 × 11 | 484 × 872 | 0.56 | 9:16 phone, −1.3% |
| Insets 6 × 3, 8 × 4, 12 × 6 | 584 × 232, 784 × 312, 1184 × 472 | 2.51 to 2.52 | crops: a scope still loses 5% of its height |

## Widescreen, 1920 × 1080

| Frame | Pixels | Ratio | Format and fit |
|---|---|---|---|
| Full bleed | 1920 × 1080 | 1.78 | 16:9, exact |
| Edge to edge on r2–11 | 1920 × 792 | 2.42 | scope, +1.4%; equal 144 px bands above and below |
| Edge to edge on r1–12 | 1920 × 952 | 2.02 | 2:1, +0.8% |
| Bleed top through r9 | 1920 × 776 | 2.47 | crops: a scope still loses 3.4% of its height |
| Bleed top through r8 | 1920 × 696 | 2.76 | letterbox strip |
| Bleed side through c21 | 1600 × 1080 | 1.48 | 3:2, −1.2% |
| Bleed side through c19 | 1456 × 1080 | 1.35 | 4:3, +1.1% |
| Bleed side through c17 | 1312 × 1080 | 1.21 | 6:5, +1.2% |
| Bleed side through c14 | 1096 × 1080 | 1.01 | square, +1.5% |
| Bleed side through c13 | 1024 × 1080 | 0.95 | crops: a square loses 5.2% of its width |
| Bleed side through c11 | 880 × 1080 | 0.81 | 4:5 portrait, +1.9% |
| Bleed side through c9 | 736 × 1080 | 0.68 | 2:3 one-sheet, +2.2% |
| Bleed side through c8 | 664 × 1080 | 0.61 | crops: a 2:3 one-sheet loses 7.8% of its width |
| Insets 24 × 12, 18 × 9, 16 × 8, 6 × 3 | 1712 × 952, 1280 × 712, 1136 × 632, 416 × 232 | 1.79 to 1.80 | 16:9, within 1.2% |
| Insets 24 × 9, 16 × 6, 8 × 3 | 1712 × 712, 1136 × 472, 560 × 232 | 2.40 to 2.41 | scope, within 1% |
| Insets 20 × 12, 10 × 6, 5 × 3 | 1424 × 952, 704 × 472, 344 × 232 | 1.48 to 1.50 | 3:2, within 1.1% |
| Insets 18 × 12, 9 × 6, 6 × 4 | 1280 × 952, 632 × 472, 416 × 312 | 1.33 to 1.34 | 4:3, within 0.8% |
| Insets 12 × 11, 9 × 8, 8 × 7 | 848 × 872, 632 × 632, 560 × 552 | 0.97 to 1.01 | square, within 2.8% |
| Inset 13 × 12 | 920 × 952 | 0.97 | crops: a square loses 3.4% of its width |
| Inset 11 × 12 | 776 × 952 | 0.82 | 4:5 portrait, +1.9% |
| Insets 9 × 12, 6 × 8 | 632 × 952, 416 × 632 | 0.66 | 2:3 one-sheet, within 1.3% |
| Insets 7 × 11, 4 × 6 | 488 × 872, 272 × 472 | 0.56, 0.58 | 9:16 phone, −0.5%, +2.4% |
| Inset 4 × 5 | 272 × 392 | 0.69 | crops: a 2:3 picture loses 3.9% of its height |

## The ratio rule

- **Cinemascope:** 2 columns per row is 2.5:1; 3 columns per 2 rows is 1.87:1 (flat); 4 columns per 5 rows is square.
- **Widescreen:** 2 columns per row is 16:9; 3 columns per 2 rows is 4:3; 8 columns per 3 rows is 2.4:1 (scope); 9 columns per 8 rows is square.

## Field systems

A field system divides the 24 × 12 grid into equal picture modules, for slides that show a set: a strip, a cast wall, a moodboard. Pick one per deck.

| Fields | Across × down | Module | Cinemascope px (ratio) | Widescreen px (ratio) | Use |
|---|---|---|---|---|---|
| 4 | 2 × 2 | 12 × 6 | 1184 × 472 (2.51) | 848 × 472 (1.80) | one idea, one picture |
| 6 | 3 × 2 | 8 × 6 | 784 × 472 (1.66) | 560 × 472 (1.19) | |
| 8 | 4 × 2 | 6 × 6 | 584 × 472 (1.24) | 416 × 472 (0.88) | sparse decks |
| 9 | 3 × 3 | 8 × 4 | 784 × 312 (2.51) | 560 × 312 (1.79) | |
| **12** | 4 × 3 | 6 × 4 | 584 × 312 (1.87) | 416 × 312 (1.33) | **the default** |
| 16 | 4 × 4 | 6 × 3 | 584 × 232 (2.52) | 416 × 232 (1.79) | storyboards |
| 18 | 6 × 3 | 4 × 4 | 384 × 312 (1.23) | 272 × 312 (0.87) | cast walls and moodboards on cinemascope |
| 24 | 6 × 4 | 4 × 3 | 384 × 232 (1.66) | 272 × 232 (1.17) | dense reference slides |
| 32 | 8 × 4 | 3 × 3 | 284 × 232 (1.22) | 200 × 232 (0.86) | |
| 48 | 8 × 6 | 3 × 2 | 284 × 152 (1.87) | 200 × 152 (1.32) | contact sheets |
| 72 | 12 × 6 | 2 × 2 | 184 × 152 (1.21) | 128 × 152 (0.84) | contact sheets |

- **Coarsest that holds the content.** Eight fields already give eight picture formats; each finer system adds freedom and asks for more restraint (Grid Systems p. 75).
- **One companion at most,** and it shares lines with the main system: 12 with 18 share their row lines, 8 with 32 share their column lines (Grid Systems p. 115).
- **Butted or captioned.** Modules that meet at the 16 and 8 px gutters read as one surface: right for a mosaic. Captioned modules skip a row; the caption hangs at the top of the skipped row. Three modules of three rows and two skipped rows make 11 rows (Grid Systems pp. 63, 69).
- **Set the pattern, then break one cell:** one module of a regular field holds a drawing, a word or nothing (Grid Systems p. 85).

## Picture discipline

- **Most of the frame.** A picture alone on a slide bleeds, or takes half the canvas or more. Two pictures at most on a system slide. Smaller pictures come as a set, and a single picture under a quarter of the canvas is a thumbnail.
- **On the held line.** Crop so the horizon, the eyeline or the table edge lies on the deck's held line, and hold it there with `object-position`.
- **Rank a set first.** Hero, support or texture. Each tier has at least twice the area of the next, so the largest is four times the smallest or more, in three sizes at most. A whole deck uses 8 to 10 picture sizes (Layout Essentials p. 15; Grid Systems p. 125).
- **Crop the picture to the frame:** `object-fit: cover`, with `object-position` on the subject. A picture needs at least its frame's pixels; a smaller source takes a smaller frame.
- **Crop close.** Try one much tighter crop before accepting the supplied frame; in a mosaic every cell is a detail crop. Keep every head and every whole figure, and check each crop at full size.
- **One generous picture.** A slide of small pictures needs one large one to bring the empty space to life (Grid Systems p. 70).
- **Cut-outs** stand on a flat panel the size of a module, or between two rules one module wide, or on a hang line (Grid Systems p. 98).
- **Under a band** the subject's focal point stays above y 700.
- **A bleed's inner edge** sits on a column end, and its outer edges on the canvas edge.
- **Room for type comes from the composition:** a small subject with clear sky or ground. Judge every picture with the real words over the exact crop.
- **A screen inside a picture** (an interface, a post, a message thread) is text: the smallest words the slide needs from it show at 24 px or more. Show the whole screen once at 5 × 11 (wide: 7 × 11), then crop to the detail; a crop that hides the state around it says so in its Caption.

## Named lines

| Line | Cinemascope | Widescreen | Use |
|---|---|---|---|
| Centre | gutter after c12, x 1280–1296 | x 952–968 | the cut of P14; the split of P4 and T2 |
| Golden verticals | gutters after c9 and c15, x 980–996 and x 1580–1596 | x 736–752 and x 1168–1184 | the axis of T5, the origin of E4, a 9 / 15 split |
| Thirds and quarters of the live area | gutters after c8, c16; c6, c12, c18 | the same columns | zones of T4, fields of four across |
| Lower third | gutter after r8, y 696–704 | the same | the strongest held line: horizons, titles that stand; the origin of E4 |
| Frieze line | gutter after r10, y 856–864 | the same | the rule of P10 |

## Plates

A plate is a stand-in for a picture that does not exist yet. Real stills or an image tool come first; build a plate only when neither is to hand, and list every plate in the hand-over as a picture still needed. A plate is lit like a frame. `assets/deck.html` has two to adapt, a wide and a close.

- **Grade:** two or three stops taken from the shot's own light, split on a horizon or a set line: sodium orange under a blue-black sky for a car park at night, chalk white over ring-rope red for a gym at noon. One smooth gradient from edge to edge reads as wallpaper, and grey reads as a box.
- **Key light:** one source, from one side, in the grade's own warm or cold: a soft radial glow no wider than a third of the plate. Whatever is nearer the light is lighter.
- **Line:** the plate's horizon or set line lies on the deck's held line, so the plate already carries the system.
- **Silhouette:** the subject at true scale, in simple shapes, lit on the key side. In a wide shot the figure is a quarter of the plate's height or less; in a close-up the head is half or more. The silhouette proves the type will clear the subject.
- **Grain:** SVG noise (`feTurbulence`, fractal noise, base frequency about 0.85) over the whole plate at 3 to 5% opacity.
- **Frame:** the real frame from the tables above, so the crop decision is already made.
- **Label:** Label size, 16 px inside the plate's lower left corner (on a bleed: at column 1, standing on y 1016), `IMG 03 — what the shot is`, at 4.5:1 against the plate. Say the shot size, the light and what is in it.
- **Layers:** when a title passes behind the subject, the silhouette goes in a layer above the type.
- **Variety:** plates differ as the shots differ: wide and close, night and day. A deck of identical plates hides whether the pacing works.
