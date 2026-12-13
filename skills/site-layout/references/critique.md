# Critique: a pitch page, from its screenshots
Read this when you are handed screenshots of a pitch page (film, show, campaign, studio or landing page) and asked to judge its layout.
This brief stands alone. You need nothing else from the skill, and no account of what the builder intended.

## 1. Role and inputs
- **You are looking at rendered work.** You have the first-screen images (`first-390`, `first-1440`, and `first-844x390` for a phone held sideways), the page slices (`page-390-NN`, `page-1440-NN`), any stress images (`pass-text-200`, `pass-text-spacing`, `pass-fonts-blocked`, `pass-motion-off`), the brief if one was given, and a look report if one was attached.
- **Judge what you see, not what was meant.** Open the images before you read any report text.
- **Numbers.** Quote the report where there is one; its Defaults, Gaps and Margins lines list suspects for you to confirm in the image, not verdicts. Otherwise estimate from the image and mark the figure ≈. An image's width in CSS px is in its file name, so sizes can be read as shares of the width.
- **What good looks like.** One film in a scroll: a poster series. Every band could hang on a wall alone; together they hold one opening mark, one line, one grade and one type voice, and what changes is the shot. Most bands are quiet; one to three are events.
- **Tidy and safe is not a merit, and neither is loud.** A page that holds its constants and takes one real swing beats a page that risks nothing and a page that changes its look in every band. Fix nothing yourself; return the report in §5.

## 2. Order
Work through the eight steps once, in this order. Geometry comes late on purpose: a band about to be rebuilt does not need its edges nudged.

| Step | Check | Pass line |
|---|---|---|
| 1 First screen | at 390 × 844 and at 1440 × 900: the title, one line saying what this is, a picture or plate of its world, the one action | all four, in both images; on the sideways phone the title and the action. A miss here is the first line of your report, above everything else |
| 2 Scroll: one film | both slice sets, side by side: what repeats, and what changes | the same mark or rule opens every band in the same place; quiet titles share one position; left edges fall on two lines; one display setting (family, width, weight); every ground and picture from one grade; two grounds or more on a page longer than four screens |
| | Device | cover the title: you can still say what the page is built out of. Say it in six words; if you cannot, "no device" is RAISE IT 1 |
| | Events | one to three (Hero size once, Display once more), each between quiet bands; more than half the bands led by a picture half the screen wide or more; an edge-to-edge picture every three to five screens; no more than two bands in a row on one span; the action again as the last band; four navigation links at most |
| 3 Defaults | each row of the table in §3 | none present; name the band for each one found |
| 4 Each band, alone at 1440 | Poster | cropped out of the page, it would hang on a wall: an asymmetric composition on the grid, type taking an edge from the picture or the held line, two sizes far apart. If not, name what it lacks: a construction, a scale jump, or a crop that commits |
| | Tension | at rest: the emptiness in one piece, weighing against the mass. In tension: one mass driven hard to an edge, answered by one small element far away. Lopsided fails: a mass with nothing answering it, or a short column of text beside a bare field |
| | Space | every gap a multiple of one unit; equal things equally spaced in every band; a heading closer to what it introduces than to what came before; type out of the page margins; pictures bleed past them or stop on a column |
| | Scale | the Hero at five times the body or more; each band's title at least twice the text beside it; the jump survives at 390; display voice and text face clearly different in structure or cut | a page set in one family at close sizes reads as a document: name the band that needs the jump |
| | Phone finish | the 390 slices are as finished as 1440: edges agree, crops keep their subject, gaps hold the unit, nothing cramped | compare one band at both widths |
| 5 Hard errors | sideways scroll | none at any width from 320 to 1920. In an image: content cut at the right edge, or a horizontal scrollbar |
| | clipped or overlapping text | none |
| | text size | nothing under 13 px; Body 17 px or more |
| | clamp safety | each size's maximum at most 2.5 × its minimum (2 for Title, 1.2 for Body and Small); ends in `rem` and a `rem` part in the middle; no size in `vw` or `cqi` alone. From images: a role more than 2.5 × larger at 1440 than at 390 fails |
| | text in a fixed-height box | none. In the 200% images: text cut at the foot of a frame |
| | measure | reading lines average 55–75 characters in a reading column at 1440, 40–60 beside a picture, 35–50 at 390, never over 85. Count three lines |
| | contrast | 4.5:1; 3:1 from Title size up. Over a picture, judge the worst pixel under the text and mark it ≈ unless the report measured it |
| | faces | every named face loaded; a fallback is a hard error. Images cannot prove it: quote the report, or say "not checked" |
| | keyboard | every control reached in reading order with a visible ring. Images cannot show this: say "not checked" unless the report has a keyboard line |
| | figures | each has its unit, base and scope beside it at 390 and at 1440; targets are marked; marks share one zero |
| 6 Stress | text at 200% | Small and Body grow at least 1.75 ×; nothing clipped; layouts step down to simpler arrangements; a title on a held line still stands on it |
| | text-spacing override | nothing clipped or overlapping; text over a picture still inside its scrim |
| | fonts blocked | every title keeps its line count within one |
| | motion off | all content visible; nothing pinned |
| 7 Detail | Edges | every edge on the margin, the inner line or a column, or clearly off them on purpose; nothing nearly aligned |
| | Rhythm | dense then quiet down the page; no two dense bands in a row |
| | Type | Display and Hero lines broken by phrase; real quotation marks and dashes; no lone last word |
| | Finish | captions in one position on every picture; no leftover, stray mark or orphaned label |
| | Soul | in each band, point at the one choice only this project would make. A band where you cannot is a template: list it |
| 8 Weakest band | the one band that most lowers the page | name it, and the band to rebuild it as with the same words, usually by giving the picture the screen |

- **Step 6 needs the stress images or the report.** Without them write "not supplied".
- **Per band, in steps 3 to 5,** name the first thing the eye lands on. If you cannot, or it is the wrong thing, say which rival to remove or what to enlarge.
- **Pictures.** Every subject visible at both widths; its horizon on the same line in every frame; type on a picture standing on that line or hanging under it, on the calm side, with a scrim no larger than the small type. A stand-in plate is lit like a frame: the grade, one key light, the held line, a subject at true scale, grain. Its shot line is its accessible name, so in an image a plate carries no label. A flat gradient or a grey box is a default to replace.
- **Bands you may name in step 8:** B1 scope frame, B2 screen frame, B3 statement, B4 unequal split, B5 one-sided bleed, B6 board, B7 axis list, B8 reading column, B9 pull quote, B10 figures, B11 action, B12 trailer.

## 3. The defaults
Each row is what the page should show, and the thing a model reaches for in its place.

| Use | In place of |
|---|---|
| one opening mark, one title position and two left edges that stay put while the shot changes | A new layout in every band |
| one display setting for the whole page: one family, one width, one weight | A different display setting in different bands |
| a face with a reason from the subject's own lettering, era, documents or signage, loaded and seen in the render | The face a model reaches for: Inter, a system face, or a heavy condensed grotesque for anything bold |
| the picture as the band: a frame with its title on the held line, a bleed off the page, a board with one lead tile | A small picture beside a column of text, band after band |
| the title on the picture's calm side, on the grid, standing on the held line | A centred hero title over a dimmed picture |
| lines broken by phrase | Headline lines broken by width |
| a ground sampled from the film's own light and grade, with its source named | Cream or off-white ground |
| one colour and one posture per line; emphasis by size or weight | An italic or coloured accent word inside a heading |
| the title alone under the constant; ground and span mark the sections | A small label above every section heading, numbered `01`, `02` |
| Small in the text face | Monospace labels, unless the device is typewritten |
| a plain text link with a drawn arrow, or one solid rectangular control | Pill buttons |
| four links at most; the action is one of them | A navigation bar of six links |
| an unequal split, an axis list, or a board with one lead tile | Three equal cards |
| no more than two bands in a row on one span | The same contained column for every band |
| a plate lit like a frame | A grey box or a flat gradient for a missing picture |
| a still page; at most one frame that moves, behind `prefers-reduced-motion` | Fade-in on scroll for everything |
| space; a rule only where the device draws one | Hairlines between everything |

## 4. The type table and floors
| Role | `font-size` | `line-height` | Use |
|---|---|---|---|
| Small | `0.875rem` | 1.4 | captions, credits, labels; capitals get +0.06em |
| Body | `clamp(1.0625rem, 1rem + 0.2778vi, 1.25rem)` | 1.5 | reading text, 55–75 characters a line |
| Lead | `clamp(1.53rem, 1.2996rem + 1.0239vi, 2.2211rem)` | 1.25 | the quiet title of most bands; standfirsts; short quotes |
| Title | `clamp(2.6438rem, 1.7715rem + 3.8771vi, 5.2609rem)` | 1.05 | figures; a section title that is an event |
| Display | `clamp(3.8071rem, 1.9602rem + 8.2088vi, 9.3481rem)` | 0.95 | one statement or chapter opener; tracking −0.02em |
| Hero | `clamp(6rem, 3rem + 13.3333vi, 15rem)` | 0.9 | the page title, once; tracking −0.02em |

- **On screen** (px at 390, then at 1440 and wider): Small 14, 14. Body 17, 20. Lead 25, 36. Title 43, 84. Display 63, 150. Hero 100, 240. Hero is about a quarter of the image width at 390 and a sixth at 1440.
- **Two ranges.** A title is a Lead in the display weight, or a Title, Display or Hero. A title sized between Lead and Title is the template size: flag it.
- **One voice.** Every title, figure, Display and Hero line shares one family, one width and one weight. A second setting anywhere is a default: name the band.
- **Floors.** Nothing under 13 px. Body 17 px or more. Reading text 55–75 characters a line; captions 30–45.
- **Zoom.** The limits in step 5 are what let text grow under zoom: a page title that looks the same size in the normal and the 200% images has failed, unless it is a title treatment (a drawn logo).
- **Edges.** Capitals in Small are letterspaced; titles break by sense with no lone last word; text beside a picture shares its top or its foot.

## 5. Return format
Thirty lines at most. Merge clean neighbours into one line ("4–6 clean").

```
FIRST SCREEN  390: title · what it is · picture · action (yes or no for each)  |  1440: the same four  |  844 × 390: title · action
ONE FILM      the device in six words, or "no device" · the constant found in n of n bands · display settings n · grounds n · left edges n · events n
KEEP          the one move this page must not lose (a mark, a crop, a title treatment) · the bands that carry it
BANDS         one line per band, in page order:
              n · band as you read it · rest, tension or lopsided · poster yes or no · first landing · defaults found · hard errors (≈ where estimated)
STRESS        200% · text-spacing · fonts blocked · motion off: pass, fail with the band, or not supplied
DETAIL        edges · rhythm · type · finish: the worst miss of each, or clean · soul: the bands with no choice of their own
WEAKEST       band n, because …; rebuild as Bx with the same words
RAISE IT      1 … 2 … 3 …   the three changes that would most raise the whole page, boldest first
NOT CHECKED   what the images could not show
```

- **KEEP comes before any change.** Name the strongest thing on the page as it stands. A RAISE IT line that would weaken it is rewritten as a local fix in the bands at fault.

## 6. Stop rule
One pass. If you are asked to look again, look only at the bands whose construction changed. Two looks is the ceiling: endless polishing turns a bold page into a careful one.

## 7. What these checks do not prove
The screenshots and any report come from Chromium alone. They do not establish accessibility conformance, screen-reader behaviour, rendering in Safari or Firefox, or how the page feels to scroll. Put that under NOT CHECKED, with anything else the images hid.
