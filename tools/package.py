#!/usr/bin/env python3
"""Build upload zips for claude.ai (one per skill, the skill folder at the zip root).

    python3 tools/package.py                       dist/deck-layout.zip, dist/site-layout.zip
    python3 tools/package.py --fat                 also inline every reference into SKILL.md, under
                                                   "## Bundled references" with every heading moved
                                                   two levels down (for surfaces that do not open
                                                   references; the file runs past 500 lines on purpose)
    python3 tools/package.py --house PATH          private build: append your house.md to each
                                                   SKILL.md under "## House rules (private)";
                                                   writes dist/<skill>-house.zip, never commit it

Runs tools/sync.py first, so the zips always carry the current shared files.
"""
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS = ["deck-layout", "site-layout"]
USAGE = "usage: python3 tools/package.py [--fat] [--house PATH]"


def usage(problem):
    print(f"{problem}\n{USAGE}", file=sys.stderr)
    sys.exit(2)


def options(argv):
    """(fat, house path or None). Anything else is a usage error."""
    fat, house, i = False, None, 0
    while i < len(argv):
        a = argv[i]
        if a == "--fat":
            fat = True
        elif a == "--house" or a.startswith("--house="):
            value = a.split("=", 1)[1] if "=" in a else (argv[i + 1] if i + 1 < len(argv) else "")
            if not value or value.startswith("--"):
                usage("--house needs the path of your house.md")
            house = Path(value).expanduser()
            if not house.is_file():
                usage(f"--house: no file at {house}")
            i += 0 if "=" in a else 1
        elif a in ("-h", "--help"):
            print(__doc__)
            sys.exit(0)
        else:
            usage(f"unknown argument: {a}")
        i += 1
    return fat, house


def demote(text, by):
    """Move every markdown heading down `by` levels (six at most), leaving fenced code alone."""
    out, fenced = [], False
    for line in text.splitlines():
        if line.lstrip().startswith("```"):
            fenced = not fenced
        m = None if fenced else re.match(r"^(#{1,6})(\s+\S.*)$", line)
        out.append("#" * min(6, len(m.group(1)) + by) + m.group(2) if m else line)
    return "\n".join(out)


def inline_references(body, src):
    """SKILL.md with every reference appended. Each reference becomes one section, headed by its file name so the
    body's pointers (`references/type.md`) still lead somewhere; a reference's own `§4` means that section's part 4,
    and `method.md §4` still means the numbered sections in references/method.md."""
    parts = [body.rstrip(), "\n\n---\n\n## Bundled references\n\n"
             "Every `references/…` pointer above leads to the section of that name below. Inside a section, "
             "`§n` is that section's own part n; `method.md §n` points into references/method.md."]
    for ref in sorted((src / "references").glob("*.md")):
        if ref.name == "house.example.md":
            continue
        text = ref.read_text().strip()
        title = re.match(r"^# +(.+)\n", text)
        text = text[title.end():] if title else text
        heading = f"### references/{ref.name}" + (f": {title.group(1).strip()}" if title else "")
        parts.append(f"\n\n{heading}\n\n{demote(text.strip(), 2)}\n")
    return "".join(parts)


def build(skill, fat, house):
    src = ROOT / "skills" / skill
    suffix = "-house" if house else ("-fat" if fat else "")
    out = ROOT / "dist" / f"{skill}{suffix}.zip"
    out.parent.mkdir(exist_ok=True)
    body = (src / "SKILL.md").read_text()
    if fat:
        body = inline_references(body, src)
    if house:
        h = re.sub(r"^# .*\n", "", house.read_text(), count=1)
        body = body.rstrip() + "\n\n## House rules (private)\n\nThese override the rest of this file.\n\n" + demote(h.strip(), 1) + "\n"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(src.rglob("*")):
            if f.is_dir() or f.name in {".DS_Store", "house.md"} or "__pycache__" in f.parts:
                continue
            arc = f"{skill}/{f.relative_to(src)}"
            if f.name == "SKILL.md" and f.parent == src:
                z.writestr(arc, body)
            else:
                z.write(f, arc)
    lines = len(body.splitlines())
    print(out.relative_to(ROOT), f"{out.stat().st_size // 1024} KB", f"· SKILL.md {lines} lines" + (" (fat: over the 500-line guide on purpose)" if fat and lines > 500 else ""))


def main():
    fat, house = options(sys.argv[1:])
    subprocess.run([sys.executable, str(ROOT / "tools" / "sync.py")], check=True)
    for skill in SKILLS:
        build(skill, fat=fat, house=house)
    return 0


if __name__ == "__main__":
    sys.exit(main())
