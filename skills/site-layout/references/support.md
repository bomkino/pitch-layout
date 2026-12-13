# Browser support, checked 2026-12-13. Re-check before use if today is after 2027-06-13.
Read this when a recipe uses anything newer than grid, subgrid and container queries, or when you want a CSS feature the recipes do not use.
Each row says how far the feature can be trusted on the date above and what the page falls back to.

**Re-checking.** Look up every row marked Newly or Limited on webstatus.dev or the MDN compatibility tables, correct the row, and change the date in the first line and in `support-checked` in SKILL.md. Rows marked Widely only move in one direction and can wait.

## Policy
| Status | Meaning | Rule |
|---|---|---|
| Widely | in every engine for 30 months or more | use it; no fallback |
| Newly | in the current release of every engine | use it when the page is still correct without it: nothing overlaps, nothing is lost, the order holds |
| Limited | missing from at least one engine | ship it only with a designed fallback written beside it (`@supports`, or a value declared first), and look at the fallback in the critique, since that is what some readers get |

Dates are Baseline dates. Versions are Chrome / Firefox / Safari.

## Layout
| Feature | Status | Versions | Used in | Without it |
|---|---|---|---|---|
| Grid, named lines | Widely (2020) | 57 / 52 / 10.1 | the page grid | none needed |
| Subgrid | Widely since 15 Mar 2026 | 117 / 71 / 16 | `.band`, B4, B5, B7, B10, the frame's copy, the row of equals, the pair | none needed |
| Container size queries, `cqi` | Widely since 14 Aug 2025 | 105 / 110 / 16 | the scope frame (B1, B2, B12), B6, `.slot` | none needed |
| Container style queries (custom properties) | Newly, 19 May 2026 | 111 / 151 / 18 | context such as "over a picture" | a modifier class |
| `clamp()`, `min()`, `max()` | Widely (2023) | | every size and token | none needed |
| `round()` | Widely since 17 Nov 2026 | 125 / 118 / 17.2 | `--line`, parallel columns | for an older engine, set `--line` to the unrounded `calc()`; gaps then land on fractions of a px |
| `@property` | Newly (Jul 2024); Widely from Jan 2027 | 85 / 128 / 16.4 | tokens inside a narrower shell | the plain `vi` tokens |
| `lh`, `cap` units | Widely since 21 May and 11 Jun 2026 | 109 / 120 / 16.4; 118 / 97 / 17.2 | the trim fallback | none needed |
| `svh`, `vi` | Widely since 5 Jun 2025 | | frame floors, tokens, type | none needed |
| `fr` rows under a `min-block-size` | Widely (grid, 2020) | | the frame's two rows, split on the held line | none needed |
| `aspect-ratio`, `object-fit`, `object-position` | Widely (2022–24) | | every picture | none needed |
| `<picture>`, `srcset`; AVIF | Widely (2018–19); since 25 Jul 2026 | | second crops | a JPEG or WebP `src` |
| `position: sticky`, scroll snap | Widely | | the pin, snap strip, frieze | a plain block; a plain scrolling row |
| `color-mix()` | Widely since Nov 2025 | 111 / 113 / 16.2 | the plate's light | a plain colour with its own alpha |
| SVG `feTurbulence` in a data-URI background; `<symbol>` and `<use>` | Widely | | the plate's grain and subjects | a flat plate |
| Scroll-driven animations (`animation-timeline`, `animation-range`, `view-timeline`) | Newly, 27 Oct 2026 | 115 / 159 / 26 | the opening frame's push, the optional pin | `@supports`: a still frame, complete |
| `overflow: clip`, `scale` and `translate` properties, `:where()`, `:is()`, `inset`, `place-self`, logical properties, `overscroll-behavior`, `font-synthesis` | Widely (2021–25), from release history, not re-pulled on the date above; so is the `color-mix()` row | | throughout | none needed |

## Type and fonts
| Feature | Status | Versions | Used in | Without it |
|---|---|---|---|---|
| `text-wrap: balance` | Widely since 13 Nov 2026 | 114 / 121 / 17.5 | titles, quotes | normal wrapping |
| `text-wrap: pretty` | Limited | 117 / none / 26 | paragraphs, captions | normal wrapping; breaks differ by engine even where it works |
| `text-box` trim (`text-box-trim`, `text-box-edge`) | Newly, 18 Aug 2026 | 133 / 154 / 18.2 | Title, Display and Hero; a title standing on the held line; the first line beside a picture; the pair caption | `@supports not`, then `margin-block-start: calc((1cap - 1lh) / 2)`; without either, a title on the held line floats a descender's depth above it |
| `hanging-punctuation` | Limited | Safari only (partial from 10, complete in 26.5) | B9 pull quote | `text-indent: -0.45em` inside `@supports not`, tuned per face |
| `hyphens` | Widely since 18 Mar 2026 | 88 / 43 / 17 | narrow reading columns | no hyphenation; needs a correct `lang` |
| `hyphenate-limit-chars` | Limited | 109 / 137 / none stable | narrow reading columns | `-webkit-hyphenate-limit-before` and `-after` |
| `font-variant-numeric` | Widely (2022) | | axis list, figures | none needed |
| A variable family linked from a font host, with an `opsz` axis | Widely | | the starter's one family | the stack's fallback, measured to match (`fonts.md` §0) |
| `font-display` | Widely (2022) | | every `@font-face` | none needed |
| `@font-face` `size-adjust` | every engine; not tracked as a Baseline feature | 92 / 92 / 17 | fallback faces | lines re-break on swap |
| `ascent-override`, `descent-override`, `line-gap-override` | Limited | 87 / 89 / Safari preview only | fallback faces | an explicit `line-height` |
| `font-size-adjust` | Newly (25 Jul 2024); Widely from Jan 2027 | 127 / 118 / 17 | a light fallback match | a fallback `@font-face` |
| Variable fonts, `font-optical-sizing` | Widely (2021–22) | Safari has a history of `opsz` bugs | optical size | an explicit `"opsz"` value where the cut matters |

## Leave out for now
Each is Limited on the date above. Use the listed replacement.

| Tempting feature | Where it works | Use instead |
|---|---|---|
| Masonry (`display: grid-lanes`) | Safari only | B6 board, or CSS columns for a true ragged wall |
| `reading-flow` | Chrome only | HTML order equal to the visual order |
| `object-view-box` | Chrome only | `<picture>` crops |
| `text-fit` (fit a line to its box) | Chrome only, experimental | an SVG title treatment, or a `cqi` clamp tuned to the title |
| Gap decorations (rules drawn in grid gaps) | Chrome only | borders or pseudo-elements |
| `initial-letter` | Chrome and Safari (prefixed); no Firefox | a plain first letter |
| `sizes="auto"` on lazy pictures | Chrome and Firefox | an explicit `sizes` |
| Scroll-state container queries, scroll-triggered animations | Chrome only | none; skip the effect |

## What this table rests on
- **Sources:** the web-features data behind webstatus.dev and MDN browser-compat-data, both read on the date above. They disagreed on one row used here: `hyphenate-limit-chars` in Safari (absent, or 27.3). It is Limited either way.
- **Run in a browser:** the Chrome column only. The starter and every recipe in these references were rendered in Chrome 159; none was run in Safari or Firefox. Safari is the engine most likely to differ: `opsz`, the metric overrides, `pretty`, hanging punctuation, sticky inside containers.
- **Left out on purpose:** `calc()` as a grid line number. The recipes place with `span var(--n)` and named lines, which every engine has long resolved.
- **Newer conveniences** that reached every engine in 2026 (`progress()`, cross-document view transitions, `sibling-index()`) are safe as enhancements under the Newly rule; no recipe depends on them.
