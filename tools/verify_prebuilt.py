"""Đối chiếu byte của thư mục Web prebuilt trước khi giao."""
import json
from pathlib import Path
import sys

from prebuilt import digest


def verify(root, target, base, api):
    meta = json.loads((root / "provenance.json").read_bytes())
    manifest = root / "manifest.json"
    if (meta["target"], meta["base"], meta["api"], meta["manifest_sha256"]) != (
        target, base, api, digest(manifest)
    ):
        raise ValueError("Sai nguồn Web hoặc manifest")
    expected = json.loads(manifest.read_bytes())
    actual = {p.relative_to(root).as_posix(): digest(p)
              for p in root.rglob("*") if p.is_file() and p not in (manifest, root / "provenance.json")}
    if actual != expected:
        raise ValueError("Sai nội dung Web")
    static = root / "output/static"
    if base not in (static / "index.html").read_text(encoding="utf8"):
        raise ValueError("Sai CDN")
    if not any(api in p.read_text(encoding="utf8") for p in static.rglob("*.js")):
        raise ValueError("Thiếu URL API")
    print(target, len(expected), "OK")


if __name__ == "__main__":
    verify(Path(sys.argv[1]), *sys.argv[2:])
