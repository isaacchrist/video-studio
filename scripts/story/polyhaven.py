#!/usr/bin/env python3
"""Download Poly Haven assets (CC0: free, no credit needed) into the local asset cache.

Usage: scripts/story/polyhaven.py <id> [<id> ...] [--res 1k|2k|4k]

Models and textures come as .blend files with their textures beside them; HDRI skies as .hdr.
Cache: ~/.local/share/story-assets/polyhaven/<id>/  (already-downloaded files are skipped, md5-checked)
In a scene builder: setkit.ph_model(id), setkit.ph_material(id), setkit.ph_sky(id).
Browse: https://polyhaven.com (models, textures, hdris). The type is looked up automatically.
"""
import hashlib, json, sys, urllib.request
from pathlib import Path

CACHE = Path.home() / ".local/share/story-assets/polyhaven"
UA = {"User-Agent": "story-pipeline/1.0"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)


def fetch(url, dst: Path, md5=None):
    if dst.exists() and (md5 is None or hashlib.md5(dst.read_bytes()).hexdigest() == md5):
        return False
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_suffix(dst.suffix + ".part")
    with get(url) as r, open(tmp, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    tmp.rename(dst)
    return True


def download(asset_id, res="1k"):
    info = json.load(get(f"https://api.polyhaven.com/info/{asset_id}"))
    files = json.load(get(f"https://api.polyhaven.com/files/{asset_id}"))
    kind = {0: "hdri", 1: "texture", 2: "model"}[info["type"]]
    out = CACHE / asset_id
    if kind == "hdri":
        e = files["hdri"][res]["hdr"]
        fetch(e["url"], out / f"{asset_id}_{res}.hdr", e.get("md5"))
    else:
        e = files["blend"][res]["blend"]
        fetch(e["url"], out / f"{asset_id}_{res}.blend", e.get("md5"))
        for rel, inc in e.get("include", {}).items():
            fetch(inc["url"], out / rel, inc.get("md5"))
    (out / "kind.txt").write_text(f"{kind} {res}\n")
    print(f"{asset_id}: {kind} {res} -> {out}")


if __name__ == "__main__":
    args = sys.argv[1:]
    res = "1k"
    if "--res" in args:
        i = args.index("--res")
        res = args[i + 1]
        del args[i:i + 2]
    for a in args:
        download(a, res)
