#!/usr/bin/env python3
"""Copy shared/ into both skills so each skill folder is complete on its own.

    python3 tools/sync.py          copy
    python3 tools/sync.py --check  exit 1 if any copy has drifted from shared/
"""
import filecmp
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS = ["deck-layout", "site-layout"]
MAP = {  # shared file -> destination inside each skill
    "type-detail.md": "references/type-detail.md",
    "sources.md": "references/sources.md",
    "house.example.md": "references/house.example.md",
    "look.mjs": "scripts/look.mjs",
    "grid-overlay.js": "scripts/grid-overlay.js",
}


def main() -> int:
    check = "--check" in sys.argv
    drift = []
    for skill in SKILLS:
        for src_name, dest_rel in MAP.items():
            src = ROOT / "shared" / src_name
            dest = ROOT / "skills" / skill / dest_rel
            if not src.exists():
                drift.append(f"missing source shared/{src_name}")
                continue
            if check:
                if not dest.exists() or not filecmp.cmp(src, dest, shallow=False):
                    drift.append(f"skills/{skill}/{dest_rel} differs from shared/{src_name}")
            else:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dest)
    if drift:
        print("\n".join(drift))
        return 1
    print("in sync" if check else "synced")
    return 0


if __name__ == "__main__":
    sys.exit(main())
