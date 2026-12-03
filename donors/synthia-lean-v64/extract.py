#!/usr/bin/env python3
"""Verify and extract the original Lean v64 donor, without modifying AstraSim."""
from pathlib import Path
import hashlib
import stat
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT / "synthia_lean_v64 (5).zip"
DEST = ROOT / "extracted"
EXPECTED_GIT_BLOB = "8bccfb69af5994148e32845cb9d00753a99831ae"

if not ARCHIVE.is_file():
    raise SystemExit(f"Missing donor archive: {ARCHIVE}")
data = ARCHIVE.read_bytes()
header = f"blob {len(data)}\0".encode("ascii")
if hashlib.sha1(header + data).hexdigest() != EXPECTED_GIT_BLOB:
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
