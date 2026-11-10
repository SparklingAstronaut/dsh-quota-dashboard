"""Repair UTF-8 BOM and CRLF introduced by an accidental Set-Content.

Dry-run by default. Pass --apply to write, after backups, and print rollback.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = [
    ROOT / "package.json",
    ROOT / "lib" / "data.js",
    ROOT / "lib" / "client.js",
    ROOT / "README.md",
]
BACKUP_DIR = ROOT / "build" / "encoding-backup-20261109"

BOM = b"\xef\xbb\xbf"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def inspect(data: bytes) -> dict:
    return {
        "first3": data[:3].hex(" "),
        "bom": data.startswith(BOM),
        "crlf": data.count(b"\r\n"),
        "lf": data.count(b"\n"),
        "bytes": len(data),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="write the repaired files")
    args = parser.parse_args()

    total_changed = 0
    for path in FILES:
        if not path.is_file():
            print(f"[NG] missing {path}")
            return 1
        original = path.read_bytes()
        before = inspect(original)
        repaired = original
        if repaired.startswith(BOM):
            repaired = repaired[len(BOM):]
        repaired = repaired.replace(b"\r\n", b"\n")
        after = inspect(repaired)
        changed = repaired != original
        total_changed += int(changed)
        print(f"\n{path.relative_to(ROOT)}")
        print(f"  before: {before}")
        print(f"  after : {after}")
        print(f"  sha256 before={sha256(original)}")
        print(f"  sha256 after ={sha256(repaired)}")
        print(f"  changed={changed}")

        if args.apply and changed:
            BACKUP_DIR.mkdir(parents=True, exist_ok=True)
            backup = BACKUP_DIR / path.name
            shutil.copy2(path, backup)
            path.write_bytes(repaired)
            print(f"  backup={backup}")
            print(f"  written={path}")

    if args.apply:
        print(f"\n[OK] changed {total_changed} file(s)")
        for path in FILES:
            print(f"  final {path.relative_to(ROOT)}: {inspect(path.read_bytes())}")
        try:
            json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
            print("  package.json parses: yes")
        except Exception as error:  # noqa: BLE001
            print(f"  package.json parses: NO ({error})")
            return 1
    else:
        print(f"\n[DRY-RUN] would change {total_changed} file(s); pass --apply to write")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    raise SystemExit(main())
