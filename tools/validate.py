#!/usr/bin/env python3
"""Check the repo before packaging or publishing. Exit 1 on any error.

    python3 tools/validate.py

Checks: skill frontmatter (keys, name, description length), body length, every
references/, scripts/ and assets/ pointer resolves, local markdown links resolve, shared
copies are in sync, the tables critique.md repeats match references/method.md, no quotation over 12
words in prose, JSON manifests parse, no house.md tracked, no picture, PDF, archive or
database tracked, and no term from the local private-terms.txt appears in any tracked file.

Numbers that live in more than one file are checked against each other: the four canvas
presets (look.mjs, grid-overlay.js, grid.py); the deck type table (references/method.md, grid.py,
look.mjs); the deck skeleton (grid.py skeleton, references/method.md, assets/deck.html); the site
type table (every clamp() passes fluid.py for its role, and is the one in assets/page.html);
each construction in the references/method.md table against its entry in constructions.md; and every
grid.py, fluid.py and look.mjs command, flag and role that a document names.
"""
import contextlib
import importlib.util
import io
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ALLOWED_KEYS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
# The repo ships text only, so no scan, export or index of a source can ride along in it.
KEPT_OUT = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".sqlite3", ".zip"}
errors, warnings = [], []


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None, text
    keys, fm = {}, m.group(1)
    for line in fm.splitlines():
        km = re.match(r"^([A-Za-z-]+):\s*(.*)$", line)
        if km:
            keys[km.group(1)] = km.group(2).strip().strip('"')
    return keys, text[m.end():]


def table_after(body, heading_pattern):
    """The first markdown table after a heading that matches the pattern."""
    m = re.search(heading_pattern, body, re.M)
    if not m:
        return None
    rows, started = [], False
    for line in body[m.end():].splitlines():
        if line.startswith("|"):
            rows.append(line.rstrip())
            started = True
        elif started:
            break
    return "\n".join(rows) if rows else None


def tracked_files():
    try:
        out = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard"],
                             cwd=ROOT, capture_output=True, text=True, check=True).stdout
        return [ROOT / p for p in out.splitlines() if p]
    except Exception:
        return [p for p in ROOT.rglob("*") if p.is_file() and ".git" not in p.parts]


def check_skill(skill_dir):
    name = skill_dir.name
    path = skill_dir / "SKILL.md"
    text = path.read_text()
    keys, body = frontmatter(text)
    rel = path.relative_to(ROOT)
    if keys is None:
        errors.append(f"{rel}: no frontmatter")
        return
    for k in keys:
        if k not in ALLOWED_KEYS and not k.startswith(" "):
            errors.append(f"{rel}: frontmatter key '{k}' is not accepted everywhere")
    if keys.get("name") != name:
        errors.append(f"{rel}: name '{keys.get('name')}' must equal folder '{name}'")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name) or len(name) > 64:
        errors.append(f"{rel}: name must be lowercase-hyphen, 64 chars at most")
    desc = keys.get("description", "")
    if not desc or len(desc) > 200:
        errors.append(f"{rel}: description is {len(desc)} chars; 1-200 needed for claude.ai")
    lines = len(text.splitlines())
    if lines > 500:
        errors.append(f"{rel}: {lines} lines; keep the body under 500")
    method = skill_dir / "references" / "method.md"
    if not method.is_file():
        errors.append(f"{rel}: missing references/method.md")
        return
    # Every bundled path must still resolve from the skill root.
    body = body + "\n" + method.read_text()
    # Pointers to bundled files.
    for ref in sorted(set(re.findall(r"`((?:references|scripts|assets)/[\w./-]+)`", body))):
        target = ref.split()[0]
        if not (skill_dir / target).exists():
            errors.append(f"{rel}: points to {target}, which does not exist")
    # Tables that critique.md repeats for a subagent.
    crit = skill_dir / "references" / "critique.md"
    if crit.exists():
        ctext = crit.read_text()
        for label, pattern in [("defaults table", r"^## \d+\. Replace the defaults"), ("type table", r"^## \d+\. Type")]:
            t = table_after(body, pattern)
            if not t:
                errors.append(f"{rel}: missing {label} in references/method.md")
            elif t not in ctext:
                errors.append(f"{crit.relative_to(ROOT)}: its {label} differs from references/method.md (copy it character for character)")
    else:
        errors.append(f"{skill_dir.relative_to(ROOT)}/references/critique.md is missing")


def check_links(md):
    text = md.read_text()
    for target in re.findall(r"\]\(([^)#\s]+)(?:#[^)]*)?\)", text):
        if re.match(r"^[a-z]+:", target):
            continue
        if not (md.parent / target).exists():
            errors.append(f"{md.relative_to(ROOT)}: link to {target} does not resolve")


def check_quotes(md):
    in_code = False
    text = md.read_text()
    skip = len(text[:re.match(r"^---\n.*?\n---\n", text, re.S).end()].splitlines()) if text.startswith("---\n") else 0
    for n, line in enumerate(text.splitlines(), 1):
        if n <= skip:
            continue
        if line.strip().startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        for q in re.findall(r"[“\"]([^”\"]{20,})[”\"]", line):
            if len(q.split()) > 12 and "`" not in q:
                errors.append(f"{md.relative_to(ROOT)}:{n}: quotation of {len(q.split())} words; paraphrase it")


def check_private(files):
    terms_file = ROOT / "private-terms.txt"
    if not terms_file.exists():
        warnings.append("private-terms.txt not found: privacy lint skipped")
        return
    terms = [t.strip() for t in terms_file.read_text().splitlines() if t.strip() and not t.startswith("#")]
    pats = [(t, re.compile(r"(?<![\w])" + re.escape(t) + r"(?![\w])", re.I)) for t in terms]
    for f in files:
        if f.name in {"private-terms.txt"} or f.suffix in {".png", ".jpg", ".zip", ".pdf"}:
            continue
        try:
            text = f.read_text()
        except UnicodeDecodeError:
            continue
        for t, p in pats:
            for m in p.finditer(text):
                line = text.count("\n", 0, m.start()) + 1
                errors.append(f"{f.relative_to(ROOT)}:{line}: private term '{t}'")


# ------------------------------------------------------------ numbers that live in more than one file

DECK, SITE = ROOT / "skills" / "deck-layout", ROOT / "skills" / "site-layout"
squash = lambda t: re.sub(r"\s+", " ", t).strip()


def load(path):
    """Import a script as a module (its main() is guarded), without writing bytecode beside it."""
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location(path.stem, path)
    mod = importlib.util.module_from_spec(spec)
    sys.modules[path.stem] = mod
    spec.loader.exec_module(mod)
    return mod


def check_presets(grid):
    """The four canvases are written three times. They must agree key for key."""
    want = {k: dict(v) for k, v in grid.PRESETS.items()}
    for rel in ("shared/look.mjs", "shared/grid-overlay.js"):
        text = (ROOT / rel).read_text()
        block = re.search(r"const PRESETS = \{(.*?)\n\s*\};", text, re.S)
        if not block:
            errors.append(f"{rel}: no PRESETS block found")
            continue
        got = {name: {k: float(v) for k, v in re.findall(r"(\w+):\s*([\d.]+)", body)}
               for name, body in re.findall(r"(\w+):\s*\{([^}]*)\}", block.group(1))}
        if set(got) != set(want):
            errors.append(f"{rel}: PRESETS are {sorted(got)}; grid.py has {sorted(want)}")
        for name in sorted(set(got) & set(want)):
            diff = [k for k in sorted(set(got[name]) | set(want[name])) if got[name].get(k) != want[name].get(k)]
            if diff:
                errors.append(f"{rel}: PRESETS.{name} differs from grid.py in {', '.join(diff)}")


def check_deck_type(grid):
    """The deck type table: references/method.md is the home; grid.py and look.mjs carry copies."""
    body = (DECK / "references/method.md").read_text()
    table = table_after(body, r"^## \d+\. Type")
    if not table:
        warnings.append("skills/deck-layout/references/method.md: no type table found under a 'Type' heading; its copies were not checked")
        return
    doc = {}
    for row in table.splitlines():
        cells = [c.strip() for c in row.strip("|").split("|")]
        m = re.match(r"(\d+)(?:\s*[–-]\s*(\d+))?", cells[1]) if len(cells) > 1 else None
        if m and re.fullmatch(r"[A-Z][a-z]+", cells[0]):
            doc[cells[0].lower()] = (int(m.group(1)), None if "and up" in cells[1] else int(m.group(2) or m.group(1)))
    code = {role: tuple(v) for role, v in grid.RANGES.items()}
    code["display"] = (grid.DISPLAY[0][0], None)
    look = {name.lower(): (int(lo), None if hi == "Infinity" else int(hi))
            for name, lo, hi in re.findall(r'\["(\w+)", (\d+), (\d+|Infinity)\]', (ROOT / "shared" / "look.mjs").read_text().split("const WEB_ROLES")[0])}
    for name, got in (("skills/deck-layout/scripts/grid.py (RANGES, DISPLAY)", code), ("shared/look.mjs (TYPE)", look)):
        for role in sorted(set(doc) | set(got)):
            if doc.get(role) != got.get(role):
                errors.append(f"{name}: {role} is {got.get(role)}; the type table in deck-layout/references/method.md says {doc.get(role)}")
    for role, (size, lead) in grid.ROLES.items():
        if not (code[role][0] <= size <= code[role][1]):
            errors.append(f"skills/deck-layout/scripts/grid.py: ROLES[{role}] size {size} is outside its own range {code[role]}")


def check_skeleton(grid):
    """grid.py prints the skeleton; references/method.md shows it; assets/deck.html is built on it."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        grid.cmd_skeleton(grid.Grid(**grid.PRESETS["cinemascope"], name="cinemascope"), None)
    css = out.getvalue().split("<style>")[1].split("</style>")[0]
    rules = [squash(r) + " }" for r in re.split(r"\}\s*\n", css) if r.strip()]
    body = (DECK / "references/method.md").read_text()
    shown = next((squash(b) for b in re.findall(r"```html\n(.*?)```", body, re.S) if ".slide" in b), None)
    if shown is None:
        warnings.append("skills/deck-layout/references/method.md: no html block with the .slide skeleton; grid.py skeleton was not checked against it")
    else:
        for rule in rules:
            if rule not in shown and rule.rstrip(" }") not in shown:
                errors.append(f"grid.py skeleton and the skeleton in deck-layout/references/method.md differ at: {rule[:90]}")
        for line in out.getvalue().split("</style>")[1].splitlines():
            if "grid-area" in line and squash(line) not in shown:
                errors.append(f"grid.py skeleton and the skeleton in deck-layout/references/method.md differ at: {squash(line)[:90]}")
    starter = DECK / "assets" / "deck.html"
    if not starter.exists():
        warnings.append("skills/deck-layout/assets/deck.html is missing: the deck starter has not been written yet")
        return
    built = squash(re.sub(r"/\*.*?\*/", "", starter.read_text(), flags=re.S))
    # The parts every deck shares: the page, the two track lists, the default placement, and the sizes of the roles.
    for rule in rules:
        if rule.startswith("@media print"):
            parts = [".slide { zoom: 1 !important }"]
        elif rule.startswith(("@page", ".slide > *", ".slide > .free", ".label", ".caption")):
            parts = [rule[:-2].strip()]
        elif rule.startswith(".display"):
            parts = re.findall(r"var\(--d, \d+px\)/var\(--dl, 1\)|letter-spacing: [^;]+;|text-box: [^;}]+", rule)
        else:
            parts = re.findall(r"grid-template-(?:columns|rows): [^;]+;|gap: [^;]+;|print-color-adjust: exact|text-box: [^;}]+", rule)
        for part in parts:
            if squash(part) not in built:
                errors.append(f"skills/deck-layout/assets/deck.html and grid.py skeleton differ at: {rule.split('{')[0].strip()} {{ {squash(part)[:80]}")
    for role, (size, lead) in grid.ROLES.items():
        m = re.search(r"\.%s\s*\{[^}]*?(?:font-size:\s*(\d+)px;\s*line-height:\s*(\d+)px|(\d+)px/(\d+)px)" % role, built)
        if m and tuple(int(v) for v in m.groups() if v) != (size, lead):
            errors.append(f"skills/deck-layout/assets/deck.html: .{role} is {'/'.join(v for v in m.groups() if v)}; grid.py ROLES has {size}/{lead}")


def check_site_type(fluid):
    """Every clamp() in the site type table passes fluid.py for its role, and assets/page.html uses the same one."""
    body = (SITE / "references/method.md").read_text()
    table = table_after(body, r"^## \d+\. Type")
    page = SITE / "assets" / "page.html"
    if not page.exists():
        warnings.append("skills/site-layout/assets/page.html is missing: the site starter has not been written yet")
    built = re.sub(r"\s+", "", page.read_text()) if page.exists() else None
    if not table:
        warnings.append("skills/site-layout/references/method.md: no type table found under a 'Type' heading; its clamps were not checked")
        return
    roles = {}
    for row in table.splitlines():
        cells = [c.strip() for c in row.strip("|").split("|")]
        m = re.search(r"`([^`]*(?:clamp\(|rem)[^`]*)`", cells[1]) if len(cells) > 1 else None
        if m and cells[0].lower() in fluid.LIMITS:
            roles[cells[0].lower()] = m.group(1)
    if "hero" not in roles:
        warnings.append("skills/site-layout/references/method.md: the type table has no Hero role")
    for role, value in roles.items():
        try:
            r = fluid.analyse(value)
        except ValueError as e:
            errors.append(f"skills/site-layout/references/method.md: {role} size cannot be read ({e})")
            continue
        problems = list(r["problems"])
        if r["lo"] is not None and r["hi"] is not None and r["lo"] and r["hi"] / r["lo"] > fluid.LIMITS[role] + 0.005:
            problems.append(f"max / min {r['hi'] / r['lo']:.2f} is over {fluid.LIMITS[role]:g}")
        for prob in problems:
            errors.append(f"skills/site-layout/references/method.md: the {role} size {value} fails fluid.py ({prob})")
        if built is not None and re.sub(r"\s+", "", value) not in built:
            warnings.append(f"skills/site-layout/assets/page.html does not use the {role} size from the type table ({value})")


def check_constructions(grid):
    """Each construction in the references/method.md table has an entry of the same name in constructions.md, on the same spans."""
    body, ref = (DECK / "references/method.md").read_text(), DECK / "references" / "constructions.md"
    if not ref.exists():
        return
    text = ref.read_text()
    entries = {m.group(1): (m.group(2).strip(), m.start()) for m in re.finditer(r"^\*\*([PTE]\d+) ([^*]+)\*\*", text, re.M)}
    starts = sorted(pos for _, pos in entries.values()) + [len(text)]
    def given(chunk):
        """Every column and row a text names: c1–14 gives c1 and c14."""
        return {f"{m.group(1)}{n}" for m in re.finditer(r"\b([cr])(\d+)(?:–(\d+))?\b", chunk) for n in m.groups()[1:] if n}

    def as_pixels(tok, grid_mod):
        """Where a column or row starts and ends, on both main canvases: a reference may say x 1296 for c13."""
        out, n = set(), int(tok[1:])
        for name in ("cinemascope", "widescreen"):
            g = grid_mod.Grid(**grid_mod.PRESETS[name])
            start = g.col_x(n) if tok[0] == "c" else g.row_y(n)
            out |= {int(start), int(start + (g.cw if tok[0] == "c" else g.rh))}
        return out
    for m in re.finditer(r"^\| ([PTE]\d+) \| ([^|]+) \|(.*)$", body, re.M):
        code, name, row = m.group(1), m.group(2).strip(), m.group(3)
        if code not in entries:
            errors.append(f"skills/deck-layout/references/method.md: construction {code} has no entry in references/constructions.md")
            continue
        if entries[code][0] != name:
            warnings.append(f"construction {code} is '{name}' in references/method.md and '{entries[code][0]}' in constructions.md")
        at = entries[code][1]
        entry = text[at:starts[starts.index(at) + 1]]
        numbers = {int(n) for n in re.findall(r"\b\d{2,4}\b", entry)}
        lost = sorted(t for t in given(row) - given(entry) if not as_pixels(t, grid) & numbers)
        if lost:
            warnings.append(f"construction {code}: references/method.md gives {', '.join(lost[:6])}{' …' if len(lost) > 6 else ''}; its entry in constructions.md does not")


def check_commands(files, grid, fluid):
    """A document may only name commands, flags and roles that the tools have."""
    def flags(path):
        return set(re.findall(r'"(--[a-z][a-z-]*)"', path.read_text()))
    look_src = (ROOT / "shared" / "look.mjs").read_text()
    tools = {
        "grid.py": (set(re.findall(r'add_parser\("(\w+)"', (DECK / "scripts" / "grid.py").read_text())), flags(DECK / "scripts" / "grid.py"), {*grid.ROLES, "display"}),
        "fluid.py": (set(re.findall(r'add_parser\("(\w+)"', (SITE / "scripts" / "fluid.py").read_text())), flags(SITE / "scripts" / "fluid.py"), set(fluid.LIMITS)),
        "look.mjs": ({"deck", "web"}, {"--" + n for n in re.findall(r'opt\("([a-z-]+)"', look_src)} | {"--" + n for n in re.findall(r'"([a-z-]+)"', re.search(r"TAKES_VALUE = new Set\(\[(.*?)\]\)", look_src).group(1))}, set()),
    }
    for md in files:
        text = md.read_text()
        spans = re.findall(r"`([^`\n]+)`", text) + [l for block in re.findall(r"```[a-z]*\n(.*?)```", text, re.S) for l in block.splitlines()]
        for span in spans:
            for tool, (subs, known, roles) in tools.items():
                for m in re.finditer(re.escape(tool) + r"((?:\s+\S+)*)", span):
                    words = m.group(1).split()
                    if words and re.fullmatch(r"[a-z]+", words[0]) and words[0] not in subs:
                        errors.append(f"{md.relative_to(ROOT)}: `{tool} {words[0]}` is not a command ({', '.join(sorted(subs))})")
                    for i, w in enumerate(words):
                        flag = w.split("=")[0].rstrip(",.;)")
                        if re.fullmatch(r"--[a-z][a-z-]*", flag) and flag not in known and flag not in ("--help",):
                            errors.append(f"{md.relative_to(ROOT)}: `{tool}` has no flag {flag}")
                        if flag == "--role" and roles and i + 1 < len(words) and re.fullmatch(r"[a-z]+", words[i + 1]) and words[i + 1] not in roles:
                            errors.append(f"{md.relative_to(ROOT)}: `{tool} --role {words[i + 1]}` is not a role ({', '.join(sorted(roles))})")


def main():
    for skill_dir in sorted((ROOT / "skills").iterdir()):
        if skill_dir.is_dir():
            check_skill(skill_dir)
    try:
        grid, fluid = load(DECK / "scripts" / "grid.py"), load(SITE / "scripts" / "fluid.py")
    except Exception as e:  # a script that does not import cannot be checked against anything
        errors.append(f"could not load grid.py or fluid.py: {e}")
        grid = fluid = None
    if grid and fluid:
        check_presets(grid)
        check_deck_type(grid)
        check_skeleton(grid)
        check_site_type(fluid)
        check_constructions(grid)
    files = tracked_files()
    for f in files:
        if f.name == "house.md":
            errors.append(f"{f.relative_to(ROOT)}: house.md must never be tracked")
        if f.suffix.lower() in KEPT_OUT:
            errors.append(f"{f.relative_to(ROOT)}: a {f.suffix.lower()} file must never be tracked (the repo ships text only)")
        if f.suffix == ".md" and f.exists():
            check_links(f)
            check_quotes(f)
        if f.suffix == ".json" and f.exists():
            try:
                json.loads(f.read_text())
            except json.JSONDecodeError as e:
                errors.append(f"{f.relative_to(ROOT)}: invalid JSON ({e})")
    check_private([f for f in files if f.exists()])
    if grid and fluid:
        check_commands([f for f in files if f.suffix == ".md" and f.exists() and "dist" not in f.parts], grid, fluid)
    sync = subprocess.run([sys.executable, str(ROOT / "tools" / "sync.py"), "--check"], capture_output=True, text=True)
    if sync.returncode:
        errors.extend("sync: " + l for l in sync.stdout.splitlines())
    for w in warnings:
        print("warning:", w)
    for e in errors:
        print("error:", e)
    print(f"{len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
