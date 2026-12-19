---
name: site-layout
description: "Compose or critique the visual layout of a pitch site, film microsite or editorial landing page. Skip backend work, routine bug fixes and unrelated app UI."
license: CC0-1.0
metadata:
  compatibility: "The method needs no tools. Optional checks: Node 22+ with Chrome or Chromium (look.mjs), Python 3.9+ (fluid.py)."
  version: "1.1.0"
  support-checked: "2026-12-13"
---

# Pitch site layout

For a visual review only, use the [critique guide](references/critique.md) and the supplied renders. Leave files unchanged. For a blind review, stay within the brief and its permitted evidence.

For design work, the brief and approved elements govern. Preserve verified facts, credits and copy. For house work, use the applicable guidance from the project’s `.pitch-layout/house.md`, a bundled house file or `~/.pitch-layout/house.md` if available. Keep private guidance out of public artifacts.

For a new visual system or full redesign, read [the design method](references/method.md). Find one visual idea rooted in the subject. Test the opening and the most demanding section with real content on a phone and a large screen before building out the page.

For a local fix, reproduce the failure at its actual width and preserve working breakpoints. Keep the existing identity, copy, navigation and interactions. Open just the relevant guide:

- [Page grid](references/page-grid.md) or [sections and phone layouts](references/bands.md)
- [Responsive type](references/fluid-type.md), [fonts](references/fonts.md) or [line breaks and spacing](references/type-detail.md)
- [Browser support](references/support.md) for a compatibility question

Check the affected view, a neighbouring width and the main interaction. For a shared CSS change, check the whole range, including enlarged text. For HTML, run `node scripts/look.mjs web page.html --out out` from the skill directory when useful. Use the actual input path and a fresh output directory.

Inspect the render before claiming a visual fix. If you could only inspect source, say so. Lead with the result and the most useful evidence. Flag missing assets, unverified claims and remaining defects. Keep planning notes internal unless requested.
