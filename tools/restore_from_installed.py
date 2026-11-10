"""Restore dsh-quota sources from the known-good installed 0.1.1 package.

The installed package was packed before the accidental Set-Content corruption,
so it is the authoritative clean copy. Corrupted files are backed up first.
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
import sys
from pathlib import Path

ROOT = Path(r"C:\Users\bricika\Documents\deepseek-harness\default-workspace\dsh-quota")
SOURCE = Path(r"C:\Users\bricika\.dsh\profiles\desktop\node_modules\dsh-quota")
BACKUP = ROOT / "build" / "corrupt-backup-20261109-1405"
FILES = ["package.json", "lib/data.js", "lib/client.js", "README.md", "cordis.patch.yml"]
BAD = ["锛", "鐨", "瀹", "鈥", "鏂", "鍜", "浣", "閲", "棰", "\ufffd"]


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    for name in FILES:
        src = SOURCE / name
        dst = ROOT / name
        if not src.is_file():
            print(f"[NG] missing source {src}")
            return 1
        data = src.read_bytes()
        if data.startswith(b"\xef\xbb\xbf"):
            print(f"[NG] source still has BOM: {src}")
            return 1
        text = data.decode("utf-8")
        bad = [token for token in BAD if token in text]
        if bad:
            print(f"[NG] source has mojibake tokens {bad}: {src}")
            return 1
        print(f"{name}: source bytes={len(data)} sha256={sha256(data)} clean=yes")
        if args.apply:
            BACKUP.mkdir(parents=True, exist_ok=True)
            if dst.is_file():
                shutil.copy2(dst, BACKUP / Path(name).name)
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(data)
            print(f"  restored={dst} backup={BACKUP / Path(name).name}")

    if args.apply:
        print("[OK] restore complete")
    else:
        print("[DRY-RUN] pass --apply to restore")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    raise SystemExit(main())
