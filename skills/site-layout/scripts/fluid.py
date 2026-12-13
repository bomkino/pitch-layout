#!/usr/bin/env python3
"""fluid.py: fluid type for web pages, with the zoom arithmetic. Python 3.9+, standard library only.

  fluid.py scale [--min-width 360] [--max-width 1440] [--body 17,20] [--ratio 1.2,1.333] [--steps -1 8]
      A step table: clamp() per step, max / min, and how much each step grows on screen at 200% and
      400% zoom. Steps whose max is over 2.5 x min are marked: set those as a title treatment.
  fluid.py check "clamp(1.75rem, 1.25rem + 2vw, 3rem)" [--role small|body|lead|title|display|hero] [--window 1440]
      Tests one font-size against the limits: the minimum and maximum in rem, a rem part in the middle
      term, max / min within the role's limit, no viewport-only size, and the size gain under zoom.
  fluid.py clamp 28 64 [--min-width 360] [--max-width 1440] [--unit vi|vw|cqi]
      One clamp() between two pixel sizes.

Zoom model: at zoom Z a window W px wide has a W / Z viewport, and every CSS pixel is drawn Z times larger.
The rem terms grow with zoom; the viewport term does not.
"""
import argparse
import re
import sys

ROOT = 16
# Largest max / min a role may have. Hero (96 to 240 px, clamp(6rem, 3rem + 13.3333vi, 15rem)) sits on the limit.
LIMITS = {"small": 1.2, "body": 1.2, "lead": 2.5, "title": 2.0, "display": 2.5, "hero": 2.5}
VIEWPORT_UNITS = ("vw", "vi", "vh", "vb", "vmin", "vmax", "svw", "lvw", "dvw", "svh", "lvh", "dvh", "cqw", "cqi", "cqh", "cqb", "cqmin", "cqmax")


def rem(px):
    return f"{px / ROOT:.4f}".rstrip("0").rstrip(".") + "rem"


def build(min_px, max_px, min_w, max_w, unit="vi"):
    """clamp() that runs from min_px at min_w to max_px at max_w. Returns (css, slope per px, intercept px)."""
    slope = (max_px - min_px) / (max_w - min_w)
    intercept = min_px - slope * min_w
    lo, hi = sorted((min_px, max_px))
    mid = f"{rem(intercept)} + {slope * 100:.4f}".rstrip("0").rstrip(".") + unit
    return f"clamp({rem(lo)}, {mid}, {rem(hi)})", slope, intercept


def on_screen(lo, a, b, hi, window, zoom=1.0):
    """Size on screen in px. lo, a, hi in px at a 16 px root; b in viewport units (px per 100 px of viewport)."""
    preferred = a + b * (window / zoom) / 100
    if lo is not None:
        preferred = max(lo, preferred)
    if hi is not None:
        preferred = min(hi, preferred)
    return zoom * preferred


def gain(lo, a, b, hi, window, zoom):
    base = on_screen(lo, a, b, hi, window, 1)
    return on_screen(lo, a, b, hi, window, zoom) / base if base else 0


def cmd_scale(a):
    b0, b1 = (float(v) for v in a.body.split(","))
    r0, r1 = (float(v) for v in a.ratio.split(","))
    lo, hi = a.steps
    window = a.window or a.max_width
    print(f"Fluid scale, {a.min_width:g} to {a.max_width:g} px wide: body {b0:g} to {b1:g} px, ratio {r0:g} to {r1:g}. "
          f"Zoom gain measured in a {window:g} px window.")
    print(f"{'step':>4}  {'px':>14}  {'max/min':>7}  {'200%':>6}  {'400%':>6}  font-size")
    for s in range(lo, hi + 1):
        mn, mx = b0 * r0 ** s, b1 * r1 ** s
        css, slope, icpt = build(mn, mx, a.min_width, a.max_width, a.unit)
        ratio = max(mn, mx) / min(mn, mx)
        g2 = gain(min(mn, mx), icpt, slope * 100, max(mn, mx), window, 2)
        g4 = gain(min(mn, mx), icpt, slope * 100, max(mn, mx), window, 4)
        note = "   over 2.5: wrap it, or make it a title treatment (SVG with an accessible name)" if ratio > 2.5 else ""
        print(f"{s:>4}  {mn:>6.1f} to {mx:<5.1f}  {ratio:>7.2f}  {g2:>5.2f}x  {g4:>5.2f}x  {css}{note}")
    print("Limits: max / min at most 1.2 for Small and Body, 2 for Title, 2.5 for Lead, Display and Hero. Reading text "
          "should gain 1.75x or more at 200%. Use only the steps the design needs.")


TERM = re.compile(r"([+-]?)\s*(\d*\.?\d+)\s*([a-z%]*)", re.I)


def parse_sum(expr):
    """'1.25rem + 2vw' -> (px, viewport, problems, has_rem). px terms are noted as problems."""
    expr = expr.strip()
    while expr.startswith("calc(") and expr.endswith(")"):
        expr = expr[5:-1].strip()
    if re.search(r"[*/(]", expr):
        raise ValueError(f"cannot evaluate '{expr}': write it as a sum such as 1.25rem + 2vi")
    px = vp = 0.0
    problems, has_rem, pos = [], False, 0
    for m in TERM.finditer(expr):
        if not m.group(0).strip():
            continue
        sign = -1 if m.group(1) == "-" else 1
        n, unit = sign * float(m.group(2)), m.group(3).lower()
        if unit == "rem":
            px, has_rem = px + n * ROOT, True
        elif unit in VIEWPORT_UNITS:
            vp += n
            if unit in ("vh", "vb", "svh", "lvh", "dvh", "cqh", "cqb"):
                problems.append(f"{m.group(2)}{unit} follows the height, not the reading width")
        elif unit == "px":
            px += n
            problems.append(f"{m.group(2)}px: write it in rem, or it ignores the reader's font size")
        elif unit in ("em", "%"):
            px += n * ROOT * (0.01 if unit == "%" else 1)
            problems.append(f"{m.group(2)}{unit} depends on the parent's size: use rem")
        else:
            raise ValueError(f"cannot read the term '{m.group(0).strip()}'")
        pos = m.end()
    return px, vp, problems, has_rem


def split_args(inner):
    out, depth, cur = [], 0, ""
    for ch in inner:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == "," and depth == 0:
            out.append(cur)
            cur = ""
        else:
            cur += ch
    return [*out, cur]


def analyse(value):
    """Returns dict(lo, a, b, hi, problems) with sizes in px at a 16 px root; lo/hi None when unbounded."""
    v = value.strip().rstrip(";").strip()
    v = re.sub(r"^font-size\s*:\s*", "", v, flags=re.I)
    m = re.fullmatch(r"clamp\((.*)\)", v, flags=re.I | re.S)
    if m:
        parts = split_args(m.group(1))
        if len(parts) != 3:
            raise ValueError("clamp() takes three values")
        lo, lo_vp, p1, _ = parse_sum(parts[0])
        a, b, p2, mid_rem = parse_sum(parts[1])
        hi, hi_vp, p3, _ = parse_sum(parts[2])
        problems = p1 + p2 + p3
        if lo_vp or hi_vp:
            problems.append("the minimum and maximum must be fixed rem sizes, with no viewport unit")
        if b and not mid_rem:
            problems.append("the middle term has no rem part (write rem + vi, never vi alone): the size ignores zoom until it hits an end")
        return dict(lo=lo, a=a, b=b, hi=hi, problems=problems)
    a, b, problems, has_rem = parse_sum(v)
    if b and not a:
        problems.append("viewport-only size: it never grows with zoom or the reader's font size")
    elif b:
        problems.append("no minimum or maximum: wrap it in clamp() with rem bounds")
    return dict(lo=None, a=a, b=b, hi=None, problems=problems)


def cmd_check(a):
    try:
        r = analyse(a.expression)
    except ValueError as e:
        raise SystemExit(str(e))
    lo, mid, b, hi, problems = r["lo"], r["a"], r["b"], r["hi"], list(r["problems"])
    limit = LIMITS[a.role]
    if lo is not None and hi is not None:
        if lo > hi:
            problems.append("the minimum is larger than the maximum")
        ratio = hi / lo if lo else float("inf")
        print(f"{lo:g} to {hi:g} px at a 16 px root   max / min {ratio:.2f}   limit for {a.role}: {limit:g}")
        if ratio > limit + 1e-9:
            problems.append(f"max / min {ratio:.2f} is over {limit:g} for {a.role}"
                            + ("; over 2.5 the text cannot reach twice its size by 500% zoom" if ratio > 2.5 else ""))
    print(f"{'window':>7}  {'100%':>7}  {'200%':>7}  {'400%':>7}  gain at 200%")
    low_gain = None
    for w in sorted({390, 768, 1024, a.window}):
        s1, s2, s4 = (on_screen(lo, mid, b, hi, w, z) for z in (1, 2, 4))
        g = s2 / s1 if s1 else 0
        if w == a.window:
            low_gain = g
        print(f"{w:>7}  {s1:>6.1f}  {s2:>6.1f}  {s4:>6.1f}  {g:.2f}x")
    if a.role in ("body", "small") and low_gain is not None and low_gain < 1.75 - 1e-9:
        problems.append(f"reading text gains {low_gain:.2f}x at 200% zoom in a {a.window} px window; it should gain 1.75x or more")
    if problems:
        print("Fails:")
        for p in dict.fromkeys(problems):
            print("  - " + p)
        sys.exit(1)
    print("Passes: rem ends, a rem part in the middle, ratio within the limit.")


def cmd_clamp(a):
    css, slope, icpt = build(a.min_px, a.max_px, a.min_width, a.max_width, a.unit)
    lo, hi = sorted((a.min_px, a.max_px))
    ratio = hi / lo
    print(f"font-size: {css};")
    print(f"max / min {ratio:.2f}   gain at 200% zoom in a {a.max_width:g} px window: {gain(lo, icpt, slope * 100, hi, a.max_width, 2):.2f}x"
          + ("   over 2.5: wrap it, or make it a title treatment" if ratio > 2.5 else ""))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True, metavar="command")
    p = sub.add_parser("scale", help="step table with clamp() and zoom gain")
    p.add_argument("--min-width", type=float, default=360)
    p.add_argument("--max-width", type=float, default=1440)
    p.add_argument("--body", default="17,20", metavar="MIN,MAX", help="body size in px at each end (default 17,20)")
    p.add_argument("--ratio", default="1.2,1.333", metavar="MIN,MAX", help="scale ratio at each end (default 1.2,1.333)")
    p.add_argument("--steps", type=int, nargs=2, default=[-1, 8], metavar=("FROM", "TO"), help="default -1 8")
    p.add_argument("--unit", default="vi", choices=["vi", "vw", "cqi"])
    p.add_argument("--window", type=float, help="window width for the zoom columns (default: --max-width)")
    p = sub.add_parser("check", help="test one font-size value")
    p.add_argument("expression", help='for example "clamp(1.75rem, 1.25rem + 2vw, 3rem)"')
    p.add_argument("--role", choices=list(LIMITS), default="display", help="sets the max / min limit (default display, 2.5)")
    p.add_argument("--window", type=int, default=1440)
    p = sub.add_parser("clamp", help="one clamp() between two px sizes")
    p.add_argument("min_px", type=float)
    p.add_argument("max_px", type=float)
    p.add_argument("--min-width", type=float, default=360)
    p.add_argument("--max-width", type=float, default=1440)
    p.add_argument("--unit", default="vi", choices=["vi", "vw", "cqi"])
    a = ap.parse_args()
    {"scale": cmd_scale, "check": cmd_check, "clamp": cmd_clamp}[a.cmd](a)


if __name__ == "__main__":
    main()
