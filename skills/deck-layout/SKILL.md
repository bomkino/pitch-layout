---
name: deck-layout
description: "Compose or critique a visual pitch deck, film treatment or presentation. Use for slide layout, crops, type and pacing. Skip copy-only edits, file conversion and export."
license: CC0-1.0
metadata:
  compatibility: "The method needs no tools. Optional checks: Node 22+ with Chrome or Chromium (look.mjs), Python 3.9+ (grid.py)."
  version: "1.1.0"
---

# Pitch deck layout

For a visual review only, use the [critique guide](references/critique.md) and the supplied renders. Leave files unchanged. For a blind review, stay within the brief and its permitted evidence.

For design work, the brief and approved elements govern. Preserve verified facts, credits and copy. For house work, use the applicable guidance from the project’s `.pitch-layout/house.md`, a bundled house file or `~/.pitch-layout/house.md` if available. Keep private guidance out of public artifacts.

For a new visual system or full redesign, read [the design method](references/method.md). Establish one visual idea from the subject. Try it on the quietest and densest slides before extending it to the deck. Judge the rhythm on a contact sheet.

For a local fix, compare the affected slide with a good neighbour. Preserve the existing grid, wording and character. Change only what resolves the problem. Open just the relevant guide:

- [Frame and crop](references/frames.md) or [slide construction](references/constructions.md)
- [Canvas](references/canvases.md), [type](references/type.md) or [line breaks and spacing](references/type-detail.md)
- [Pacing](references/pacing.md) for a sequence

Check the changed slides at presentation size. Inspect the full deck when a shared style or template changed. For HTML, the optional measure-and-render command from the skill directory is `node scripts/look.mjs deck deck.html --out out`. Use the actual input path and a fresh output directory.

Inspect the render before claiming a visual fix. If you could only inspect source, say so. Lead with the result and the most useful evidence. Flag missing assets, unverified claims and remaining defects. Keep planning notes internal unless requested.
