#!/usr/bin/env python3
"""grid.py: slide grid arithmetic. Python 3.9+, standard library only.

  grid.py presets                            the four canvases
  grid.py spec                               geometry, formulas and checks (whole pixels, 8 px unit)
  grid.py span c18+7 r4+6                    x, y, width, height, ratio and the grid-area for a span
                                             also 18-24 4-9; bleeds: full, full-16 (edge through c16), 13-full
  grid.py frames 16:9 [2.39 4:5 ...]         every span, inset or bleeding, within 3% of a ratio
  grid.py copyfit c18+7 r4+6 --role body     characters per line, lines and words that fit
                                             --caps for a line set in capitals (0.65 em a letter, not 0.5)
  grid.py skeleton                           the HTML and CSS slide skeleton with its data-grid
  grid.py type [--height 1080]               the type table for a canvas height; display sizes by cap height
  grid.py fit 1920x1080 --cols 24 --unit 8   derive a grid for a new canvas
  grid.py export [figma|svg|guides|json]     prints guides for design tools (default: guides)

Canvas, on every command: --preset cinemascope|widescreen|standard|square (default cinemascope),
or --canvas WxH --cols N --rows N --margin X,Y --gutter X,Y.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from dataclasses import dataclass

UNIT = 8  # vertical values sit on this unit; horizontal values on half of it

# Keep in step with the presets in look.mjs and grid-overlay.js.
PRESETS = {
    "cinemascope": dict(w=2576, h=1080, cols=24, rows=12, ml=96, mt=64, mr=96, mb=64, gx=16, gy=8),
    "widescreen": dict(w=1920, h=1080, cols=24, rows=12, ml=104, mt=64, mr=104, mb=64, gx=16, gy=8),
    "standard": dict(w=1440, h=1080, cols=18, rows=12, ml=80, mt=64, mr=80, mb=64, gx=16, gy=8),
    "square": dict(w=1080, h=1080, cols=12, rows=12, ml=68, mt=64, mr=68, mb=64, gx=16, gy=8),
}
NOTES = {"cinemascope": "2.39:1, film and advertising treatments", "widescreen": "16:9, investor and corporate decks",
         "standard": "4:3", "square": "1:1"}

# The type table on a 1080-high canvas. Keep in step with the type table in references/method.md and with TYPE in look.mjs.
# Role: (size, leading) as the starter sets it, then the range of sizes the role allows.
ROLES = {"label": (24, 32), "caption": (28, 40), "body": (36, 48), "lead": (56, 64), "title": (96, 104)}
RANGES = {"label": (24, 24), "caption": (28, 28), "body": (36, 40), "lead": (48, 56), "title": (80, 112)}
LEAD_OVER = {"label": 8, "caption": 12, "body": 12, "lead": 8, "title": 8}  # leading minus size, so 40 sets on 52 and 112 on 120
DISPLAY = [(160, 160), (240, 224), (320, 288), (480, 432)]  # 160 and up; leading 1.0 falling to 0.9
USES = {"label": "folio, running name, source line, plate label", "caption": "captions, subtitles, lower thirds, specs",
        "body": "anything read as a paragraph", "lead": "standfirsts, short quotes, credits", "title": "the quiet headline of most slides"}
MEASURE = {"caption": (25, 60), "body": (30, 65)}  # characters per line outside which a block is flagged
EM = {False: 0.5, True: 0.65}  # the fit rule: average advance of a character, in mixed case and in capitals


@dataclass
class Grid:
    w: float
    h: float
    cols: int
    rows: int
    ml: float
    mt: float
    mr: float
    mb: float
    gx: float
    gy: float
    name: str = "custom"

    @property
    def cw(self):
        return (self.w - self.ml - self.mr - (self.cols - 1) * self.gx) / self.cols

    @property
    def rh(self):
        return (self.h - self.mt - self.mb - (self.rows - 1) * self.gy) / self.rows

    @property
    def px(self):  # column pitch
        return self.cw + self.gx

    @property
    def py(self):  # row pitch
        return self.rh + self.gy

    def col_x(self, c):
        return self.ml + (c - 1) * self.px

    def row_y(self, r):
        return self.mt + (r - 1) * self.py

    def span_w(self, n):
        return n * self.cw + (n - 1) * self.gx

    def span_h(self, n):
        return n * self.rh + (n - 1) * self.gy

    def data(self):
        return {k: (int(v) if float(v).is_integer() else v) for k, v in
                ((k, getattr(self, k)) for k in ("w", "h", "cols", "rows", "ml", "mt", "mr", "mb", "gx", "gy"))}

    def data_grid(self):
        return json.dumps(self.data(), separators=(",", ":"))

    def problems(self, unit=UNIT):
        out = []
        if self.cw <= 0 or self.rh <= 0:
            return ["Margins and gutters leave no room for columns or rows."]
        if not float(self.cw).is_integer():
            out.append(f"Column width {self.cw:.3f} is not a whole pixel. Try `grid.py fit`.")
        if not float(self.rh).is_integer():
            out.append(f"Row height {self.rh:.3f} is not a whole pixel. Try `grid.py fit`.")
        half = unit / 2
        for label, v in (("left margin", self.ml), ("right margin", self.mr), ("column", self.cw), ("column gutter", self.gx)):
            if not _divides(half, v):
                out.append(f"The {label} ({_n(v)}) is not a multiple of {_n(half)} (half the {unit} px unit).")
        for label, v in (("top margin", self.mt), ("bottom margin", self.mb), ("row", self.rh), ("row gutter", self.gy)):
            if not _divides(unit, v):
                out.append(f"The {label} ({_n(v)}) is not a multiple of {unit}: leading cannot lock to the rows.")
        if self.ml < self.gx or self.mt < self.gy:
            out.append("A margin is smaller than its gutter: the skeleton's bleed tracks need margin >= gutter.")
        return out


def _divides(unit, value):
    q = value / unit
    return abs(q - round(q)) < 1e-6


def _n(v):
    return f"{v:g}" if float(v).is_integer() else f"{v:.2f}"


def grid_from_args(a) -> Grid:
    name = a.preset or "cinemascope"
    base = dict(PRESETS[name])
    custom = False
    if a.canvas:
        try:
            w, h = (float(v) for v in a.canvas.lower().split("x"))
        except ValueError:
            raise SystemExit("--canvas takes WxH, for example 1920x1080")
        base.update(w=w, h=h)
        custom = True
    if a.cols:
        base["cols"], custom = a.cols, True
    if a.rows:
        base["rows"], custom = a.rows, True
    if a.margin:
        m = [float(v) for v in a.margin.split(",")]
        if len(m) == 1:
            m *= 2
        if len(m) == 2:
            base.update(ml=m[0], mr=m[0], mt=m[1], mb=m[1])
        elif len(m) == 4:
            base.update(ml=m[0], mt=m[1], mr=m[2], mb=m[3])
        else:
            raise SystemExit("--margin takes X,Y or L,T,R,B")
        custom = True
    if a.gutter:
        gut = [float(v) for v in a.gutter.split(",")]
        base.update(gx=gut[0], gy=gut[1] if len(gut) > 1 else gut[0])
        custom = True
    return Grid(**base, name="custom" if custom else name)


def ratio_value(s):
    try:
        if ":" in s:
            a, b = s.split(":")
            return float(a) / float(b)
        return float(s)
    except ValueError:
        raise SystemExit(f"Cannot read the ratio '{s}'. Use 16:9 or 2.39.")


# ---------------------------------------------------------------- spans

def parse_axis(token, limit, letter):
    """'c18+7', '18-24', '5', 'full', 'full-16' (edge through 16), '13-full' -> (first, last, bleed_start, bleed_end)."""
    t = token.lower().replace("–", "-").replace(" ", "")
    if t == "full":
        return 1, limit, True, True
    m = re.fullmatch(r"full-?[cr]?(\d+)", t)
    if m:
        first, last, bs, be = 1, int(m.group(1)), True, False
    else:
        m = re.fullmatch(r"[cr]?(\d+)-full", t)
        if m:
            first, last, bs, be = int(m.group(1)), limit, False, True
        else:
            m = re.fullmatch(r"[cr]?(\d+)(?:(\+|-)[cr]?(\d+))?", t)
            if not m:
                raise SystemExit(f"Cannot read '{token}'. Use {letter}18+7 (start + count), 18-24, 5, full, full-16 or 13-full.")
            first = int(m.group(1))
            last = first if not m.group(2) else (first + int(m.group(3)) - 1 if m.group(2) == "+" else int(m.group(3)))
            bs = be = False
    if not 1 <= first <= last <= limit:
        raise SystemExit(f"'{token}' is outside 1-{limit}.")
    return first, last, bs, be


def span(g: Grid, ctok, rtok):
    c1, c2, bl, br = parse_axis(ctok, g.cols, "c")
    r1, r2, bt, bb = parse_axis(rtok, g.rows, "r")
    x = 0 if bl else g.col_x(c1)
    y = 0 if bt else g.row_y(r1)
    right = g.w if br else g.col_x(c2) + g.cw
    bottom = g.h if bb else g.row_y(r2) + g.rh

    def lines(first, last, bs, be, letter):  # start line, and the line after the last track
        return ("full-start" if bs else f"{letter} {first}"), ("full-end" if be else f"{letter} {last + 1}")

    def name(first, last, bs, be, letter):
        if bs and be:
            return "edge to edge"
        if bs:
            return f"edge through {letter}{last}"
        if be:
            return f"{letter}{first} to the edge"
        return f"{letter}{first}-{last}" if last > first else f"{letter}{first}"

    return dict(x=x, y=y, w=right - x, h=bottom - y, right=right, bottom=bottom, ratio=(right - x) / (bottom - y),
                cols=c2 - c1 + 1, rows=r2 - r1 + 1,
                label=f"{name(c1, c2, bl, br, 'c')} x {name(r1, r2, bt, bb, 'r')}",
                css="grid-area: {2} / {0} / {3} / {1}".format(*lines(c1, c2, bl, br, "c"), *lines(r1, r2, bt, bb, "r")))


# ---------------------------------------------------------------- commands

def cmd_presets(g, a):
    for k, p in PRESETS.items():
        gg = Grid(**p)
        print(f"{k:12} {gg.w:g} x {gg.h:g}   {gg.cols} x {gg.rows}   margins {_n(gg.ml)} / {_n(gg.mt)}   "
              f"gutters {_n(gg.gx)} / {_n(gg.gy)}   column {_n(gg.cw)}   row {_n(gg.rh)}   {NOTES[k]}")


def cmd_spec(g: Grid, a):
    print(f"{g.name}: {g.w:g} x {g.h:g} ({g.w / g.h:.3f}:1)   {g.cols} columns x {g.rows} rows")
    print(f"Margins  side {_n(g.ml)}" + (f" / {_n(g.mr)}" if g.mr != g.ml else "") + f"   top {_n(g.mt)}   bottom {_n(g.mb)}"
          f"   gutters {_n(g.gx)} / {_n(g.gy)}")
    print(f"Column {_n(g.cw)} (pitch {_n(g.px)})   row {_n(g.rh)} (pitch {_n(g.py)})   live area {_n(g.w - g.ml - g.mr)} x {_n(g.h - g.mt - g.mb)}")
    print(f"Column n starts at x = {_n(g.ml)} + {_n(g.px)}(n - 1)      c columns measure {_n(g.px)}c - {_n(g.gx)}")
    print(f"Row n starts at y    = {_n(g.mt)} + {_n(g.py)}(n - 1)      r rows measure    {_n(g.py)}r - {_n(g.gy)}")
    print("Column starts: " + " ".join(_n(g.col_x(c)) for c in range(1, g.cols + 1)))
    print("Row starts:    " + " ".join(_n(g.row_y(r)) for r in range(1, g.rows + 1)))
    k = g.h / 1080
    leads = sorted({_round_to(lead * k, UNIT) for _, lead in ROLES.values()})
    locks = []
    for lead in leads:  # the fewest row pitches that hold a whole number of lines
        m = next((m for m in range(1, 5) if (m * g.py / lead).is_integer()), None)
        if m:
            locks.append(f"{round(m * g.py / lead)} lines of {lead} = {m} row pitch{'es' if m > 1 else ''}")
    print(f"Leading  {', '.join(map(str, leads))} are multiples of {UNIT}" + ("; " + "; ".join(locks) if locks else ""))
    probs = g.problems()
    print("Checks   " + ("whole pixels, and every value on the 8 px unit (4 px across)" if not probs else "problems:"))
    for p in probs:
        print("  - " + p)
    sys.exit(1 if probs else 0)


def cmd_span(g: Grid, a):
    s = span(g, a.cols_span, a.rows_span)
    if a.json:
        print(json.dumps(s))
        return
    print(f"{s['label']}   x {_n(s['x'])}  y {_n(s['y'])}  w {_n(s['w'])}  h {_n(s['h'])}  "
          f"right {_n(s['right'])}  bottom {_n(s['bottom'])}  ratio {s['ratio']:.3f}:1")
    print(f"CSS  {s['css']}")


def cmd_frames(g: Grid, a):
    targets = a.ratios or ["2.39", "16:9", "3:2", "4:3", "1:1", "4:5", "2:3"]
    for t in targets:
        want = ratio_value(t)
        found = []

        def add(kind, w, h):
            err = (w / h) / want - 1
            if abs(err) <= a.within / 100:
                found.append((-(w * h), kind, w, h, err))

        add("full bleed", g.w, g.h)
        for c in range(1, g.cols + 1):
            add(f"bleed side through c{c}, full height", g.ml + g.span_w(c), g.h)
            for r in range(1, g.rows + 1):
                add(f"inset {c} x {r}", g.span_w(c), g.span_h(r))
                if c < g.cols and r < g.rows:
                    add(f"bleed side through c{c}, {r} rows", g.ml + g.span_w(c), g.span_h(r))
                    add(f"bleed corner through c{c} and r{r}", g.ml + g.span_w(c), g.mt + g.span_h(r))
        for r in range(1, g.rows):
            add(f"bleed top through r{r}, full width", g.w, g.mt + g.span_h(r))
            add(f"band edge to edge, {r} rows", g.w, g.span_h(r))
        found.sort()
        print(f"{t} ({want:.3f}:1) on {g.name}: {len(found)} spans within {a.within:g}%, largest first")
        for _, kind, w, h, err in found[: a.top]:
            print(f"  {kind:40} {_n(w):>5} x {_n(h):<5} {err * 100:+.1f}%")
        if len(found) > a.top:
            print(f"  ... {len(found) - a.top} smaller (--top {len(found)})")
        if not found:
            print("  none: crop the picture to a nearby ratio, or widen with --within 5")


def _round_to(v, step):
    return int(max(step, round(v / step) * step))


def _ceil_to(v, step):  # leading rounds up: a scaled table never sets tighter than the 1080 one
    return int(max(step, math.ceil(v / step - 1e-9) * step))


def role_size(role, k, size=None, leading=None):
    if role == "display":
        s = size or DISPLAY[0][0] * k
        lead = leading or next((dl * k for ds, dl in DISPLAY if abs(ds * k - s) < 1), s if s < 200 * k else 0.9 * s)
        return s, _round_to(lead, UNIT)
    s, lead = ROLES[role]
    if size:  # another size inside the role's range keeps the role's gap between size and leading (40 on 52)
        return size, leading or _ceil_to(size + LEAD_OVER[role] * k, UNIT // 2)
    s = _round_to(s * k, 4)
    return s, leading or _ceil_to(max(lead * k, s * lead / ROLES[role][0]), UNIT)


def fit_text(text, cpl, lines):
    """Greedy wrap: number of lines the text needs at cpl characters a line."""
    need, room = 1, cpl
    for word in text.split():
        if len(word) <= room:
            room -= len(word) + 1
        else:
            need, room = need + 1, cpl - len(word) - 1
    return need


def cmd_copyfit(g: Grid, a):
    s = span(g, a.cols_span, a.rows_span)
    k = g.h / 1080
    size, lead = role_size(a.role, k, a.size, a.leading)
    em = EM[a.caps]
    cpl = int(s["w"] // (em * size))
    lines = int(s["h"] // lead)
    words = int(cpl * lines / 6)
    print(f"{s['label']}   {_n(s['w'])} x {_n(s['h'])} px")
    print(f"{a.role} {_n(size)}/{_n(lead)}{' in capitals' if a.caps else ''}   {cpl} characters a line   {lines} lines   about {words} words")
    if a.role == "display" and not lines and 0.72 * size <= s["h"] + 1:
        print(f"Display  one line: its capitals ({_n(round(0.72 * size))} px at a cap height of 0.72) fill the rows. Set line-height to {_n(_round_to(s['h'] + g.gy, UNIT))}px.")
    if a.role in RANGES and not (RANGES[a.role][0] * k - 1 <= size <= RANGES[a.role][1] * k + 1):
        lo, hi = (_round_to(v * k, 4) for v in RANGES[a.role])
        print(f"Size     {_n(size)} is outside the {a.role} role ({lo if lo == hi else f'{lo} to {hi}'}).")
    if a.role in MEASURE:
        lo, hi = MEASURE[a.role]
        if cpl > hi:
            print(f"Measure  too wide: over {hi} characters a line. Use fewer columns.")
        elif cpl < lo:
            print(f"Measure  too narrow: under {lo} characters a line. Use more columns.")
    if a.text:
        text = " ".join(a.text.split())
        n = len(text.split())
        if a.role == "display" and not a.size:
            for ds, dl in reversed(DISPLAY):
                ds, dl = ds * k, _round_to(dl * k, UNIT)
                c, ln = int(s["w"] // (em * ds)), int(s["h"] // dl)
                if c and max(len(w) for w in text.split()) <= c and fit_text(text, c, ln) <= ln:
                    print(f"Text     {n} words fit at display {_n(ds)}/{_n(dl)}: {c} characters a line, {fit_text(text, c, ln)} of {ln} lines")
                    break
            else:
                print(f"Text     {n} words do not fit at display {_n(DISPLAY[0][0] * k)}. Give it more rows or columns, or set it as a title.")
        else:
            need = fit_text(text, cpl, lines) if cpl else 99
            verdict = "fits" if need <= lines else "does not fit: change the construction or split the slide; the size stays"
            print(f"Text     {n} words, {len(text)} characters: needs {need} of {lines} lines, {verdict}")


def cmd_skeleton(g: Grid, a):
    """The bare skeleton, as references/method.md prints it and as assets/deck.html builds on it: an unplaced child lands on
    the text field, the role classes carry size and leading, and the sample spans suit the canvas."""
    for p in g.problems():
        print("/* check: " + p + " */")
    fx, lx, fy, ly = g.ml - g.gx, g.mr - g.gx, g.mt - g.gy, g.mb - g.gy
    k = g.h / 1080
    sz = {role: role_size(role, k) for role in ROLES}
    d0, end = _round_to(DISPLAY[0][0] * k, 4), g.cols + 1
    # Sample spans: a text column of about 700 px (ten columns on widescreen, seven on cinemascope), one empty
    # column, then a picture that bleeds off the left edge. A canvas too narrow for that pair stacks them.
    text_n = min(g.cols, math.ceil(700 / g.px))
    text_c = g.cols - text_n + 1
    side_c = text_c - 2
    t0, t1, b0 = max(2, round(g.rows * 7 / 12)), max(3, round(g.rows * 9 / 12)), max(4, round(g.rows * 10 / 12))
    if side_c >= g.cols / 3:
        picture = f"full-start / full-start / full-end / c {side_c + 1}"
        title, body = f"r {t0} / c {text_c} / r {t1} / c {end}", f"r {b0} / c {text_c} / r {g.rows} / c {end}"
    else:
        picture = f"full-start / full-start / r {t0 - 1} / full-end"
        title, body = f"r {t0} / c 1 / r {t1} / c {end}", f"r {b0} / c 1 / r {g.rows} / c {min(end, text_n + 1)}"

    def font(role):
        return f"{_n(sz[role][0])}px/{_n(sz[role][1])}px"

    print(f"""<style>
@page {{ size: {_n(g.w)}px {_n(g.h)}px; margin: 0 }}
* {{ box-sizing: border-box; margin: 0 }}
:root {{ --display-face: "<the voice>", serif; --text-face: "<the text face>", sans-serif }}
.slide {{ position: relative; width: {_n(g.w)}px; height: {_n(g.h)}px; overflow: hidden; break-after: page;
  display: grid; gap: {_n(g.gy)}px {_n(g.gx)}px; print-color-adjust: exact;
  grid-template-columns: [full-start] {_n(fx)}px repeat({g.cols}, [c] {_n(g.cw)}px) [c] {_n(lx)}px [full-end];
  grid-template-rows:    [full-start] {_n(fy)}px repeat({g.rows}, [r] {_n(g.rh)}px) [r] {_n(ly)}px [full-end];
  font: {font("body")} var(--text-face); text-wrap: pretty }}
.slide > * {{ grid-area: r 2 / c 1 / r {g.rows} / c {end}; position: relative; min-width: 0; min-height: 0 }}
.slide > .free {{ grid-area: auto; position: absolute }}
.label   {{ font-size: {_n(sz["label"][0])}px; line-height: {_n(sz["label"][1])}px }}
.caption {{ font-size: {_n(sz["caption"][0])}px; line-height: {_n(sz["caption"][1])}px }}
.lead    {{ font: {font("lead")} var(--display-face); text-box: trim-both cap alphabetic }}
.title   {{ font: {font("title")} var(--display-face); text-box: trim-both cap alphabetic }}
.display {{ font: var(--d, {d0}px)/var(--dl, 1) var(--display-face); letter-spacing: -0.02em; text-box: trim-both cap alphabetic }}
@media print {{ .slide {{ zoom: 1 !important }} }}
</style>

<section class="slide" data-canvas
  data-grid='{g.data_grid()}'>
  <figure style="grid-area: {picture}"></figure>
  <h2 class="title" style="grid-area: {title}; align-self: end">Two short<br>lines</h2>
  <p style="grid-area: {body}">…</p>
</section>

<script>/* fit each slide to the window on screen */
const fit = () => document.querySelectorAll('.slide').forEach(s => s.style.zoom = innerWidth / {_n(g.w)});
fit(); addEventListener('resize', fit);
</script>""")


def cmd_type(g: Grid, a):
    h = a.height or g.h
    k = h / 1080
    print(f"Type table for a {h:g}-high canvas (sizes x {k:.3f}, rounded to 4; leading rounded up to the {UNIT} px unit)")
    for role in ROLES:
        lo, hi = (_round_to(v * k, 4) for v in RANGES[role])
        size = f"{lo}" if lo == hi else f"{lo}-{hi}"
        lead = "-".join(dict.fromkeys(str(role_size(role, k, v)[1]) for v in (lo, hi)))
        print(f"  {role:8} {size:>7} / {lead:<7} {USES[role]}")
    print("  display  " + ", ".join(f"{_round_to(s * k, 4)}/{_round_to(lead * k, UNIT)}" for s, lead in DISPLAY) + " and up at 0.9; events only; tracking -0.02em")
    print(f"  Floor {_round_to(24 * k, 1)} px for any text, {_round_to(28 * k, 1)} px for a sentence. One size for each role, held through the deck.")
    py, gy = 80 * k, 8 * k
    if a.height is None or a.height == g.h:
        py, gy = g.py, g.gy
    print(f"Display by cap height (capitals filling whole rows; cap height {a.cap:g} of the size, row pitch {_n(py)}):")
    print("  " + "   ".join(f"{r} rows {round((py * r - gy) / a.cap)}" for r in (2, 3, 4, 6, 8)))
    print("  Measure the real face (cap height runs 0.66-0.74) and adjust with --cap.")


def cmd_fit(g: Grid, a):
    try:
        w, h = (int(v) for v in a.canvas_size.lower().split("x"))
    except ValueError:
        raise SystemExit("fit takes WxH in whole pixels, for example 1920x1080")
    unit, half = a.unit, a.unit // 2
    rows = a.rows or 12
    scale = max(1, round(h / 1080))  # gutters grow with the canvas: 8 and 16 at 1080 high
    gy = float(a.gutter.split(",")[-1]) if a.gutter and "," in a.gutter else unit * scale
    gx = float(a.gutter.split(",")[0]) if a.gutter else 2 * unit * scale

    def margins(total, step):
        """Split the space left for two margins: equal and on the step if possible, else the far side takes the rest."""
        if total / 2 >= step and _divides(step, total / 2):
            return total / 2, total / 2, True
        near = math.floor(total / 2 / step) * step
        return near, total - near, False

    # Rows: the 80 px pitch scaled to this height, on the unit.
    want = 80 * h / 1080
    vert = []
    for pitch in range(unit, h // rows + unit, unit):
        total = h - rows * pitch + gy
        if total >= 2 * gy and pitch > gy:
            mt, mb, even = margins(total, unit)
            vert.append((not even, abs(pitch - want), mt, mb, pitch))
    vert.sort()
    print(f"{w} x {h}   {rows} rows   unit {unit}")
    if not vert:
        raise SystemExit(f"Rows     no room for {rows} rows; try fewer with --rows")
    uneven, _, mt, mb, pitch = vert[0]
    print(f"Rows     margin {_n(mt)}" + (f" top, {_n(mb)} bottom" if uneven else "") + f"   gutter {_n(gy)}   row {_n(pitch - gy)} (pitch {pitch})"
          + ("   the rows leave a remainder, so the bottom margin takes it" if uneven else ""))
    # Columns: column and margins on half the unit; the smallest side margin that is at least the top margin.
    best = None
    for cols in ([a.cols] if a.cols else [24, 18, 12]):
        sols = []
        for cw in range(half, w, half):
            total = w - cols * cw - (cols - 1) * gx
            if cw > gx and total >= 2 * mt:
                ml, mr, even = margins(total, half)
                sols.append((not even, ml, mr, cw))
        sols.sort()
        if not sols:
            print(f"Columns  {cols}: no room with a {_n(gx)} gutter and side margins of at least {_n(mt)}")
            continue
        uneven, ml, mr, cw = sols[0]
        also = "; ".join(f"margin {_n(m)} column {c}" for u, m, _, c in sols[1:3] if u == uneven)
        print(f"Columns  {cols}: margin {_n(ml)}" + (f" left, {_n(mr)} right" if uneven else "") + f"   gutter {_n(gx)}   column {cw} (pitch {_n(cw + gx)})"
              + (f"   wider: {also}" if also else ""))
        if best is None:
            best = Grid(w, h, cols, rows, ml, mt, mr, mb, gx, gy)
    if best is None:
        sys.exit(1)
    print(f"data-grid='{best.data_grid()}'")
    print(f"Next     grid.py skeleton --canvas {w}x{h} --cols {best.cols} --rows {rows} "
          f"--margin {_n(best.ml)},{_n(best.mt)},{_n(best.mr)},{_n(best.mb)} --gutter {_n(gx)},{_n(gy)}")


def cmd_export(g: Grid, a):
    xs = sorted({0.0, float(g.w)} | {v for c in range(1, g.cols + 1) for v in (g.col_x(c), g.col_x(c) + g.cw)})
    ys = sorted({0.0, float(g.h)} | {v for r in range(1, g.rows + 1) for v in (g.row_y(r), g.row_y(r) + g.rh)})
    if a.format == "json":
        d = g.data()
        d.update(name=g.name, column=g.cw, row=g.rh, column_pitch=g.px, row_pitch=g.py, x_lines=xs, y_lines=ys)
        print(json.dumps(d, indent=2))
    elif a.format == "figma":
        grids = [
            {"pattern": "COLUMNS", "alignment": "STRETCH", "gutterSize": g.gx, "offset": g.ml, "count": g.cols,
             "visible": True, "color": {"r": 1, "g": 0.2, "b": 0.2, "a": 0.08}},
            {"pattern": "ROWS", "alignment": "STRETCH", "gutterSize": g.gy, "offset": g.mt, "count": g.rows,
             "visible": True, "color": {"r": 0.2, "g": 0.4, "b": 1, "a": 0.06}},
            {"pattern": "GRID", "sectionSize": UNIT, "visible": False, "color": {"r": 0.1, "g": 0.7, "b": 0.6, "a": 0.08}},
        ]
        note = ("STRETCH uses one offset for both sides. " +
                ("Margins are symmetric, so it is exact." if g.ml == g.mr and g.mt == g.mb
                 else "These margins are not symmetric: use alignment MIN with sectionSize instead."))
        print(json.dumps({"frame": {"width": g.w, "height": g.h}, "layoutGrids": grids, "note": note}, indent=2))
    elif a.format == "guides":
        print(f"Vertical guides (x), {len(xs)}: " + ", ".join(_n(x) for x in xs))
        print(f"Horizontal guides (y), {len(ys)}: " + ", ".join(_n(y) for y in ys))
        print(f"Slide size {g.w:g} x {g.h:g} px. Keynote and Google Slides: 1 px = 1 pt at this size. PowerPoint: EMU = px x 9525.")
    elif a.format == "svg":
        s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{g.w:g}" height="{g.h:g}" viewBox="0 0 {g.w:g} {g.h:g}">',
             f'<rect width="{g.w:g}" height="{g.h:g}" fill="none" stroke="#ff2a6d" stroke-width="2"/>']
        for c in range(1, g.cols + 1):
            s.append(f'<rect x="{_n(g.col_x(c))}" y="{_n(g.mt)}" width="{_n(g.cw)}" height="{_n(g.h - g.mt - g.mb)}" fill="#ff2a6d" fill-opacity="0.07"/>')
            s.append(f'<text x="{_n(g.col_x(c) + 4)}" y="{_n(g.mt - 8)}" font-family="sans-serif" font-size="14" fill="#ff2a6d">{c}</text>')
        for r in range(1, g.rows + 1):
            s.append(f'<rect x="{_n(g.ml)}" y="{_n(g.row_y(r))}" width="{_n(g.w - g.ml - g.mr)}" height="{_n(g.rh)}" fill="none" stroke="#2a6dff" stroke-opacity="0.35"/>')
            s.append(f'<text x="{_n(g.ml - 28)}" y="{_n(g.row_y(r) + 16)}" font-family="sans-serif" font-size="14" fill="#2a6dff">{r}</text>')
        s.append("</svg>")
        print("\n".join(s))


def main():
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--preset", choices=list(PRESETS), help="default cinemascope")
    common.add_argument("--canvas", metavar="WxH")
    common.add_argument("--cols", type=int)
    common.add_argument("--rows", type=int)
    common.add_argument("--margin", metavar="X,Y", help="side,top (or L,T,R,B)")
    common.add_argument("--gutter", metavar="X,Y", help="column,row")

    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True, metavar="command")
    sub.add_parser("presets", parents=[common], help="list the canvases")
    sub.add_parser("spec", parents=[common], help="geometry and checks")
    p = sub.add_parser("span", parents=[common], help="pixel box of a span")
    p.add_argument("cols_span", metavar="columns", help="c18+7, 18-24, 5, full, full-16, 13-full")
    p.add_argument("rows_span", metavar="rows", help="r4+6, 4-9, 4, full, full-9, 10-full")
    p.add_argument("--json", action="store_true")
    p = sub.add_parser("frames", parents=[common], help="spans that match a picture ratio")
    p.add_argument("ratios", nargs="*", metavar="ratio", help="16:9, 2.39, 4:5 ...")
    p.add_argument("--within", type=float, default=3, help="tolerance in percent (default 3)")
    p.add_argument("--top", type=int, default=10, help="rows to print per ratio (default 10)")
    p = sub.add_parser("copyfit", parents=[common], help="how much text a span holds")
    p.add_argument("cols_span", metavar="columns")
    p.add_argument("rows_span", metavar="rows")
    p.add_argument("--role", choices=[*ROLES, "display"], default="body")
    p.add_argument("--size", type=float, help="another size for the role (body 40, lead 48, title 112, any display size)")
    p.add_argument("--caps", action="store_true", help="the line is set in capitals: 0.65 em a letter")
    p.add_argument("--leading", type=float)
    p.add_argument("--text", help="the words, to test whether they fit")
    sub.add_parser("skeleton", parents=[common], help="HTML and CSS skeleton with data-grid")
    p = sub.add_parser("type", parents=[common], help="type table for a canvas height")
    p.add_argument("--height", type=float, help="default: the canvas height")
    p.add_argument("--cap", type=float, default=0.72, help="cap height as a share of the size (default 0.72)")
    p = sub.add_parser("fit", parents=[common], help="derive a grid for a new canvas")
    p.add_argument("canvas_size", metavar="WxH")
    p.add_argument("--unit", type=int, default=UNIT, help="grid unit in px (default 8)")
    p = sub.add_parser("export", parents=[common], help="print guides for design tools")
    p.add_argument("format", nargs="?", default="guides", choices=["figma", "svg", "guides", "json"], help="default: guides")
    a = ap.parse_args()
    g = grid_from_args(a) if a.cmd != "fit" else None
    {"presets": cmd_presets, "spec": cmd_spec, "span": cmd_span, "frames": cmd_frames, "copyfit": cmd_copyfit,
     "skeleton": cmd_skeleton, "type": cmd_type, "fit": cmd_fit, "export": cmd_export}[a.cmd](g, a)


if __name__ == "__main__":
    main()
