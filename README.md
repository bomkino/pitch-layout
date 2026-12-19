# pitch-layout

Two agent skills that make Claude and Codex lay out pitch decks and pitch websites like a design studio: cinematic, on a real grid, every slide composed like a poster in a series, and looked at before anything is called done.

- **`deck-layout`**: slides and decks in any tool. A deck is a poster series for one film: one line held at one height, one grade and one type voice run through every slide, while the picture, its crop and its scale change. A 24 × 12 grid for cinemascope (2576 × 1080) and widescreen (1920 × 1080), a starter deck that places by grid area, a six-role type scale, a frame table for every film and photo ratio, 35 constructions with exact spans (intertitle, lower third, match cut, letterbox, end credits and more), and a look-and-fix pass with a critic brief for a second pair of eyes.
- **`site-layout`**: pitch websites. The same method for a scroll: a 6 / 12 / 24-column editorial CSS grid whose margins are tracks (so a full bleed is a span), zoom-safe fluid type with a Hero role, cinematic bands with their phone states, a starter page, and a width sweep from 320 to 1920 px with text at 200%, text spacing, fonts blocked and motion off.

## Choose the scope

Version 1.1 separates a quick correction, a read-only critique and a full design. A correction uses the relevant reference and a render of the affected area. A critique uses the supplied images. A new design loads the full method from `references/method.md`. The comparison below describes earlier versions. It did not test this routing change.

For a full design, both skills work in four steps:

1. **Device.** One thing, measure or rule from the subject's own world, chosen from three candidates. It sets the line every slide or band holds, what the folio counts, and how every picture is cropped.
2. **Score.** One line a slide or band, before building: job, construction, beat, ground, the device's value. Most slides are quiet; one to three events land because their neighbours are.
3. **Build.** On the grid, from the starter file, two slides first: the densest and the quietest.
4. **Look.** Render, read the contact sheet, crop each slide out and ask whether it would hang on a wall, replace the model's default habits, fix hard errors, rebuild the weakest slide once. Hand over what ran and what did not.

The method needs no tools. With Node 22+ and Chrome or Chromium, `look.mjs` renders the work and writes a contact sheet and a short report: the display voices in use, whether the held line stays put, picture share, lopsided slides, thumbnails, gap drift, default habits (cream grounds, italic accent words, mono labels, numbered eyebrows, reflex faces), and hard errors measured from real pixels (contrast, collisions, clipping, small type, fonts and glyphs that fell back, copy that differs from the brief).

## How it was tested

Blind, from renders only, against the same model with no skill, on the same briefs, judged by four models (Fable 5.2 twice, Opus 5.5, Sonnet 5.5) as a creative director would.

| Version | Judgments won | Notes |
|---|---|---|
| 0.1 | 3 of 32 (9%) | its rules made every slide different and too many slides loud |
| 0.2 | 11 of 16 (69%) | decks built with the tools: 8 of 8; the site: 2 of 4; a deck built with no tools: 1 of 4 |

The judges agreed on what wins: one device from the project that changes what the pages look like and holds to the last slide, one type voice, pictures given the frame, and type at real scale somewhere. Version 1.0 is 0.2 plus fixes for the two weak spots (site type scale and phone finish; holding the last third on the no-tools path), evidence rules for figures, and a specimen check for faces. One generation per brief per condition so far: treat the numbers as direction, not proof.

## Install

**Claude Code**

```
/plugin marketplace add bomkino/pitch-layout
/plugin install pitch-layout@pitch-layout
```

**claude.ai** (where skills are enabled): download `deck-layout.zip` and `site-layout.zip` from the latest release and upload each under Customize → Skills. Or build them: `python3 tools/package.py` (writes `dist/`). There is no shell there, so the skills take their paper path and say so in the hand-over.

**Codex**

```bash
git clone https://github.com/bomkino/pitch-layout
mkdir -p ~/.codex/skills && cp -R pitch-layout/skills/deck-layout pitch-layout/skills/site-layout ~/.codex/skills/
```

Invoke with `$deck-layout` or `$site-layout`, or just ask for a deck or a page.

## Use

Ask as you normally would: "lay out these ten slides for a feature treatment", "this deck looks like a template, fix it", "build the launch site for the series", "critique my deck". The skill writes its device lines and score first, builds, then looks.

From the skill folder:

| Command | Does |
|---|---|
| `node scripts/look.mjs deck deck.html --out out` | every slide rendered, contact sheet, grid overlays, the short report; `--pdf`, `--brief brief.md`, `--grid widescreen`, `--geometry`, `--json`, `--strict` |
| `node scripts/look.mjs web page.html --out out` | first screens at 390, 1440 and a landscape phone, page slices, the width sweep and stress passes |
| `python3 scripts/grid.py spec --preset cinemascope` | the grid, checked to whole pixels |
| `python3 scripts/grid.py span c18+7 r4+6` | position, size, ratio and CSS of a span |
| `python3 scripts/grid.py frames 16:9` | every span within 3% of a ratio |
| `python3 scripts/grid.py copyfit c18+7 r4+6 --role body` | characters, lines and words that fit |
| `python3 scripts/grid.py export figma` | guides for Figma, Keynote, PowerPoint, SVG or JSON |
| `python3 scripts/fluid.py scale` | zoom-safe `clamp()` sizes with their gain at 200% |

## House rules

Add private rules without forking: copy `references/house.example.md` to `~/.pitch-layout/house.md` (or `.pitch-layout/house.md` in a project) and fill in what differs: canvases, faces, type tokens, taste lines, process. The skills read it first and let it win. For claude.ai, `python3 tools/package.py --house ~/.pitch-layout/house.md` builds a private zip with the rules inlined. Keep that file and those zips out of public repositories.

## Repository

```
skills/deck-layout/   SKILL.md, references/, scripts/, assets/deck.html, agents/openai.yaml
skills/site-layout/   SKILL.md, references/, scripts/, assets/page.html, agents/openai.yaml
shared/               single source for files copied into both skills
tools/                sync.py (copy shared/), validate.py (lint), package.py (zips)
```

Edit shared files in `shared/`, then run `python3 tools/sync.py` and `python3 tools/validate.py`.

## Sources

The skills distil four books and current CSS practice, paraphrased, with page references so owners can look things up. They contain no text or images from the books.

- Josef Müller-Brockmann, *Grid Systems in Graphic Design*
- Ellen Lupton, *Thinking with Type* (first edition)
- Beth Tondreau, *Layout Essentials* (revised edition)
- Lars Müller (ed.), *Josef Müller-Brockmann, Designer: A Pioneer of Swiss Graphic Design*

Web sources are linked in `references/sources.md`. All four books are worth owning.

## Licence

CC0 1.0. No rights reserved: copy, change and use it for anything, without asking or crediting.
