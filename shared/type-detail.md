# Type detail

Read this when a slide or page is laid out and the type needs finishing, or when it carries a number: tracking, kerning, case, emphasis, figures and what they claim, pairing, punctuation, other scripts.
Sizes, leadings and measures live in the type section of method.md; this file covers what happens inside those sizes.

## Spacing letters

| Setting | Tracking | Note |
|---|---|---|
| Lowercase text at reading sizes | 0 | Copy that does not fit gets cut or a wider span, never tighter tracking (Thinking with Type p. 81) |
| Capitals and small labels at the two smallest sizes | +0.06 to +0.10 em | Capitals were drawn to sit beside lowercase; on their own they need air (p. 81) |
| Small capitals | +0.03 to +0.08 em | Real small caps only |
| Titles and display, 80 px and up | 0 to −0.03 em | Then kern by eye |
| Display capitals | 0 to +0.03 em | Then kern by eye |
| Light text on a dark ground | add +0.01 to +0.02 em and one weight step | Light type spreads less than ink on paper; it reads thin |
| Arabic, Devanagari and other joined scripts | 0, always | Tracking breaks the joins |

- **Kern display by eye** at 80 px and up: lock the copy and the size, then fix the widest gap first and even out its neighbours. Hunt T, V, W, Y, L, A, r and the figures 1 and 7. A gap invisible at 36 px is the whole story at 320 px (p. 80).
- **Loose lowercase** is a tell of a missing idea; space lowercase only when the spacing itself is the idea, and then only one move per piece.

## Case

- **Capitals** for labels of up to four words. Sentence case for everything that is read.
- **All capitals at Display** is a choice of voice; keep it to one line or one word per slide.
- **Turned type** turns the baseline. Letters stacked one above another only in capitals, centred, and only when nothing else works (p. 91).

## Emphasis

- **One cue per emphasis**, in the line's own posture: weight, or size, or colour. Bold with italic with capitals is three cues doing one job (p. 94).
- **At most three cues per level of hierarchy** (p. 94). Spend them in this order: position, space, weight, colour, size; a step made by size alone is at least 1.5× (Grid Systems p. 45).
- **On slides**, emphasis is weight or colour; italic is weak at a distance. At Display scale, emphasis is size: one word lifted five times or more (p. 174).
- **On the web**, underline means a link and nothing else.

## Alignment and rag

- **Flush left, ragged right** by default. Centre only three lines or fewer on a construction that is itself symmetric (p. 85).
- **Hyphenation off** for ragged text on slides; on the web allow it only in narrow columns with `hyphens: auto` and `lang` set.
- **Break display lines by sense**, by hand, up to four lines. Read the lines aloud: each should hold a phrase.
- **Rag:** squint at the right edge. Remove wedges, bowls, steps, and any single line much longer or shorter than the rest. Fix by changing words or the span by one column (p. 84).
- **Last line:** at least two words and at least a fifth of the widest line.
- **Justified text** only on a measure of 60 characters or more, with hyphenation on; never on a slide.

## Paragraphs

- **One marker:** space or indent, never both (p. 102). On slides, a half-line gap. In a dense read-ahead page, an indent of one em with no gap, first paragraph flush.

## Figures and tables

- **Tabular lining figures** in any column of numbers (`font-variant-numeric: tabular-nums lining-nums`); proportional figures in prose; old-style figures in running text when the face has them.
- **Big statistics:** lining, proportional, kerned by hand.
- **Tables:** remove every rule, then add back only group boundaries and a totals line. Band long rows with a pale tone instead of boxing cells. Units in the column header. Align on the decimal (p. 157, 159).
- **Ranges and signs:** en dash for ranges (2026–2028), true minus (−), true multiplication sign (×), thin or no-break space between a number and its unit.

**Figures as evidence.** A figure on a slide or a page is a claim. These hold wherever a number, a chart or a table appears.

- **Unit, base, period.** The caption under a figure says what was counted, out of what, and when: `of 412 screenings`, `opening weekend, 14 territories`, `2024 season`. A percentage names its base. A change shows both ends (`58 to 76`), and a change between two percentages is given in points (`up 18 points`).
- **Measured, promised, missing.** A measured value is solid, in the text colour. A target, a forecast or an estimate is outlined, or set in a tone at 3:1 against the ground, and its caption carries the word (`target`, `est.`). A value the brief does not give keeps the brief's own word (`unknown`, `to be confirmed`) and takes an empty outlined mark in a chart; zero is for a measured zero.
- **One scale.** Marks that sit together share one zero and one scale, and each length matches its number: a bar for 9 is three-eighths of a bar for 24. Two charts side by side share the scale, or each states its unit.
- **Parts add up.** Parts of a total sum to the total printed beside them; where rounding leaves a gap, the caption says `rounded`.
- **A highlight is a claim.** The accent marks the row, bar or figure that the sentence is about. Rows in a comparison share one unit, one period and one currency a column, and the highlighted row leads on the numbers shown. Seen in one colour, every mark still has its label.
- **Scope travels with the figure.** Words that limit a result (a pilot, one territory, a sample of 40) sit in that figure's own caption, inside the same block, so a move, a reflow or a crop takes both. The source line says who measured.
- **A picture beside a figure** shows the thing measured, or it is atmosphere and the caption claims nothing from it. A full house photographed on one night is a picture; occupancy is a figure.
- **Test.** Cover the title: the figures alone say what the title says. Cover the figures: the title claims no more than they show. In a table, trace one middle value to its row name and its column head, then do the last row; where the eye slips, add space, then a rule.

## Faces

- **One family does most of the work.** A second face needs a different structure (a grotesque head over a humanist text face) and one job; two similar faces read as a mistake (p. 42–47).
- **Real cuts only.** Use the weight and italic the family ships; on the web set `font-synthesis: none` so the browser never fakes them (p. 45).
- **Match apparent size**, not point size: compare two faces at equal x-height and expect to correct the smaller one by up to 10% (p. 43).
- **Light-on-dark and self-lit screens** take a slightly heavier weight than the same text in dark on light.
- **Specimen before commitment.** Before anything is built, set these in the voice at Title size and look: the title, the longest name, every accented name, the figures 0 to 9 with the piece's currency and percent signs, and a real quote with its marks. Every glyph comes from the face.
- **A glyph that falls through** is drawn in another face, and is a hard error. Arrows, primes and several currency signs are missing from most display faces: write `58 to 76`, use an en dash, or draw the arrow as a mark. In a browser this finds gaps in Latin, Greek and Cyrillic and in symbols:

```js
const falls = (face, s) => { const c = document.createElement('canvas').getContext('2d');
  c.font = `96px "${face}", monospace`; const a = c.measureText(s).width;
  c.font = `96px "${face}", serif`; return Math.abs(a - c.measureText(s).width) > 0.01 };
```

  It reports nothing for Arabic, Hebrew, Thai, Chinese, Japanese or Korean, where both fallbacks are one system face: there, name the script's face in the stack and look.
- **Figures in the voice.** Switch on lining figures. If 1, 4 and 7 still look foreign at Title size, every figure in the piece goes to the text face in its heaviest cut, as that face's one job.
- **Accented capitals** (É, Å, Ž, Ö, Ñ) rise 0.2 to 0.3 em above the cap line. A line that carries one needs a leading of 1.15 to 1.3 to clear a descender above it; or break the lines so no descender sits over the accent, and check that pair at full size.

## Punctuation

- **Real quotes and apostrophes** (“ ” ‘ ’), never straight ones. En dash for ranges, em dash or spaced en dash for breaks (p. 164).
- **Hang opening quotes** on Display lines so the letters align, not the mark. On the web, `hanging-punctuation: first` where supported, else a negative indent of the quote's width.
- **No double spaces; no spaces for layout.**

## Other scripts

- **Own leading:** add 0.15 to 0.3 to the line height for Arabic, Thai, Devanagari and other scripts whose marks reach above and below the Latin line.
- **Own fallback:** name a face for the script in the font stack; never let the system choose.
- **No capitals, italics or tracking** in scripts that have none (Arabic, Thai, Devanagari, Hebrew, Chinese, Japanese, Korean). Emphasis by weight, size or colour.
- **Test with real strings** from the project, including the longest names and the joined or stacked forms, not lorem ipsum.
- **Bilingual pages:** set the two languages as equal partners on parallel columns or a shared axis, each at its own optical size.
