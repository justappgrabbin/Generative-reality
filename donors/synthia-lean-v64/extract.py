#!/usr/bin/env python3
"""Verify and extract the original Lean v64 donor, without modifying AstraSim."""
from pathlib import Path
import hashlib
import stat
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT / "synthia_lean_v64 (4).zip"
DEST = ROOT / "extracted"
EXPECTED = "9d552de5975e593782f275e539b36cca49758cbe9d5635104ac67d86e4189ac3"

if not ARCHIVE.is_file():
    raise SystemExit(f"Missing donor archive: {ARCHIVE}")
if hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() != EXPECTED:
    raise SystemExit("Archive checksum mismatch; refusing extraction.")
if DEST.exists():
    raise SystemExit(f"Destination already exists: {DEST}. Refusing overwrite.")

with zipfile.ZipFile(ARCHIVE) as archive:
    for member in archive.infolist():
        name = member.filename
        path = Path(name)
        if path.is_absolute() or ".." in path.parts or "\\" in name or stat.S_ISLNK(member.external_attr >> 16):
            raise SystemExit(f"Unsafe archive entry: {name}")
    bad = archive.testzip()
    if bad:
        raise SystemExit(f"Corrupted archive member: {bad}")
    with tempfile.TemporaryDirectory(dir=ROOT) as temporary:
        staging = Path(temporary) / "extracted"
        staging.mkdir()
        archive.extractall(staging)
        staging.rename(DEST)
print(f"Verified donor extracted to {DEST}. No code was executed.")
