#!/usr/bin/env python3
"""Shrink photos for the web AND strip their hidden metadata.

Phone photos are 3–8 MB each and carry EXIF metadata, including the GPS
location where each was taken. This makes small JPEGs (max 1200px)
with all metadata removed, ready for assets/photos/.

Usage:
    python3 tools/resize_photos.py ~/Desktop/her-photos

Handles .jpg .jpeg .png .webp, plus iPhone .heic (converted with the macOS
built-in `sips` tool). Prints the paths to paste into content.js.
"""
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is missing. Install it with:  python3 -m pip install pillow")

MAX_SIDE = 1200
QUALITY = 82
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "photos"
PLAIN = {".jpg", ".jpeg", ".png", ".webp"}
HEIC = {".heic", ".heif"}


def heic_to_jpeg(src: Path, tmp: Path) -> Path:
    if not shutil.which("sips"):
        raise RuntimeError("HEIC needs macOS `sips` (or export the photo as JPEG first)")
    out = tmp / (src.stem + ".jpg")
    subprocess.run(["sips", "-s", "format", "jpeg", str(src), "--out", str(out)],
                   check=True, capture_output=True)
    return out


def web_name(src: Path) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", src.stem.lower()).strip("-") or "photo"
    return slug + ".jpg"


def convert(src: Path, dest: Path) -> None:
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)          # apply the phone's rotation before dropping EXIF
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg = Image.new("RGB", im.size, (18, 10, 28))
            bg.paste(im, mask=im.getchannel("A"))
            im = bg
        else:
            im = im.convert("RGB")
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        # No exif= argument → saved without metadata (no GPS, no camera info).
        im.save(dest, "JPEG", quality=QUALITY, optimize=True, progressive=True)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src_dir = Path(sys.argv[1]).expanduser()
    if not src_dir.is_dir():
        sys.exit(f"Not a folder: {src_dir}")

    files = sorted(p for p in src_dir.iterdir() if p.suffix.lower() in PLAIN | HEIC)
    if not files:
        sys.exit(f"No photos found in {src_dir}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    done = []
    with tempfile.TemporaryDirectory() as tmp:
        for src in files:
            try:
                readable = heic_to_jpeg(src, Path(tmp)) if src.suffix.lower() in HEIC else src
                dest = OUT_DIR / web_name(src)
                convert(readable, dest)
                kb = dest.stat().st_size // 1024
                print(f"  ✓ {src.name} → assets/photos/{dest.name} ({kb} KB)")
                done.append(dest.name)
            except Exception as exc:  # keep going; one bad file shouldn't stop the rest
                print(f"  ✗ {src.name}: {exc}")

    print(f"\n{len(done)} photo(s) ready. Paste into content.js:\n")
    for name in done:
        print(f"  'assets/photos/{name}',")


if __name__ == "__main__":
    main()
