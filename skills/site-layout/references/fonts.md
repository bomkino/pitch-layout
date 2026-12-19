# Fonts
Read this when the page loads web fonts: before you link a family or write `@font-face`, and whenever a title changes its line count as fonts arrive or the fonts-blocked pass differs from the normal one.
Which faces to use is the Voice line's decision (method.md §1). This file gets them on the page and keeps the layout still while they load.

## 0. Get the face on the page
- **A face that did not load is a hard error.** A named face that falls back is the default the Voice line was written to replace. Name faces you can load: installed on the machine that renders, or an open-licence family.
- **Drafting: link it.** The starter links one open-licence family from a font host, with `display=swap` and only the weights the voice uses (two: text and display). That is two requests to another origin: fine for a draft, a privacy and speed cost on a launched page.
- **Launching: self-host it** with the recipe in §2.
- **One voice is one or two files.** One family at two weights, or one variable file. A third weight or a second display family needs a job nobody else has.
- **Pick the fallback by measuring.** Set one paragraph in the web face and in each candidate fallback and compare widths. The starter's face measured 0.997 of Times New Roman at text size, so Times is its fallback with no adjustment; at display size, where its optical cut is wider, it measured 1.10 of Times and 1.00 of Georgia. Titles kept their line counts with fonts blocked.
- **Tokens.** `--text-face`, `--display-face` and `--display-weight` on `:root`; nothing else on the page names a family.

## 1. What moves when a font swaps in
| What changes | Protect it with |
|---|---|
| Line breaks (glyph widths) | a fallback `@font-face` with `size-adjust` |
| Line box height | an explicit `line-height` on every text element, in place of `normal` |
| Baseline position inside the line | `ascent-override`, `descent-override`, `line-gap-override` |
| A measure set in `ch` | a measure in `em` (`fluid-type.md` §5) |
| Trim amounts, `cap` and `lh` values | accept a pixel or two, or match cap height |
| A title fitted to its frame | hold any intro animation until `document.fonts.ready` |

## 2. Loading recipe
```html
<link rel="preload" href="/fonts/feature-var.woff2" as="font" type="font/woff2" crossorigin>
```
```css
@font-face { font-family: "Feature"; src: url("/fonts/feature-var.woff2") format("woff2");
  font-weight: 300 900; font-display: swap }
@font-face { font-family: "Feature Fallback"; src: local("Arial");            /* the four numbers are placeholders: compute them per face */
  size-adjust: 96.4%; ascent-override: 92%; descent-override: 24%; line-gap-override: 0% }
:root { --text-face: "Feature", "Feature Fallback", sans-serif; --display-face: var(--text-face); --display-weight: 700 }
body  { font-family: var(--text-face); font-synthesis: none }
```
- **Inline the `@font-face` rules in the `<head>`.** WOFF2 only, served from the page's own origin.
- **Preload one or two files:** the ones the first screen uses. `crossorigin` is required even on the same origin. Preload ignores `unicode-range`.
- **Subset with `unicode-range`**, and give a second script its own file: an Arabic, Thai, Devanagari or CJK face is several times the size of a Latin one.
- **A variable font** is one request for every weight. It pays from three weights up, or when the design uses an optical-size, width or grade axis. Declare its real range (`font-weight: 300 900`).
- **`font-synthesis: none`** makes a missing bold or italic show as plain text you will notice, in place of a faked cut.
- **Licence.** A desktop licence does not cover serving a face as a web font: confirm the web licence or take an open-licence family. Compute fallback metrics with a local tool; a client's font file stays off online converters and inspectors.

## 3. Fallback metrics
- **`size-adjust`** = the web font's average character width ÷ the fallback's. It scales the fallback so lines break where the web font will break them.
- **Each override** = the web font's metric ÷ (units per em × `size-adjust`), for ascent, descent and line gap.
- **Generate the four numbers from the font file** with a metrics tool (Fontaine and Capsize are two open ones). Numbers set by eye drift.
- **One fallback face per system font you target:** Arial or Times New Roman for Apple and Windows, Roboto for Android, and a named face per script (`fluid-type.md` §8).
- **Measured in Chrome 159:** `size-adjust: 107.2%` on `local("Arial")` widened a 456 px line to 489 px, exactly 1.072×. With an explicit `line-height` the line box was 48 px in both the web face and the fallback.
- **The Safari gap.** `size-adjust` works in all three engines. The three overrides work in Chrome and Firefox only. Safari therefore gets matched widths and line breaks, and its line box height is held by the explicit `line-height`; the baseline may sit a pixel or two off until the web font arrives.
- **`font-size-adjust: 0.52`** (the web font's x-height ÷ its size) is the lighter tool: it renders any fallback at the web font's x-height with no extra `@font-face`. It matches apparent size, not width, so lines can still re-break.

## 4. `font-display`, per face
| Face | Value | Result |
|---|---|---|
| Text face | `swap`, with a matched fallback | words appear at once; the swap is close to invisible |
| The display face of the page title, when a fallback would misrepresent the project | `swap` with a carefully matched fallback, or `block` on this one face, preloaded | the title waits, blank, then appears once in the right letterforms |
| A face the page can live without (a secondary italic) | `optional` | no swap and no shift; slow connections keep the fallback |
| Any face with no `font-display` | set one | Chrome and Firefox hide the text for up to 3 s; Safari hides it until the font arrives |

Body text stays on `swap`.

## 5. Optical size
- **Leave `font-optical-sizing: auto`.** A face with an `opsz` axis then gets its fine display cut at large sizes and its sturdy text cut at small ones.
- **Override on purpose in two cases.** Type over footage or a dark picture takes a lower optical size than its font size so the hairlines survive: `font-variation-settings: "opsz" 36` on a 96 px title. A mid-size standfirst that should look like display takes a higher one.
- **Safari has a history of `opsz` bugs.** Where the cut matters to the design, set `opsz` explicitly and look at a real iPhone.
- **Use the high-level properties** (`font-weight`, `font-stretch`, `font-style`). `font-variation-settings` replaces its whole list each time it is declared, so one stray rule drops every other axis. For custom axes, drive all of them from one declaration: `font-variation-settings: "GRAD" var(--grad, 0), "opsz" var(--opsz, 14)`.

## 6. Check
- **Did the faces load?** `look.mjs web` reports a face that fell back. By hand: `[...document.fonts].map(f => f.family + " " + f.status)` in the console: every face in use says `loaded`. A wrong path says `error`, and the page you are judging is set in the fallback. `document.fonts.check()` answers `true` for a family that does not exist, so read the status list.
- **Fonts blocked** (a pass of `look.mjs web`): every title keeps its line count within one, and block heights stay within one line. A Hero title that stands on a held line still stands on it: the trim follows the fallback's own capitals.
- **Fonts delayed 3 s:** text is visible at 0.5 s unless the face is deliberately `block`; cumulative layout shift stays under 0.05.

Sources: web.dev/articles/font-best-practices; developer.chrome.com/blog/font-fallbacks; web.dev/articles/css-size-adjust; optical sizing after Roel Nieskens (pixelambacht.nl/2021/optical-size-hidden-superpower).
