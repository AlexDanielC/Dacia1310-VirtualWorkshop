"""Download freely licensed Dacia 1310 reference photos from Wikimedia Commons.

Usage:  python tools/fetch_reference.py [--width 2560] [--list-only]

Every downloaded file is recorded in reference/commons/SOURCES.md with its
author, licence and source page, so attribution stays complete.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
UA = "Dacia1310-VirtualWorkshop/0.1 (educational reference collection)"
CATEGORIES = ["Dacia 1310 (1984-1991)", "Dacia 1310 (1979-1984)"]
ALLOWED = re.compile(r"^(CC0|Public domain|CC BY(-SA)? \d\.\d)", re.I)
# Car-focused photos of the 1984-1991 generation (plus engine bay and cabin).
# Street scenes where the car is small are left out on purpose.
CURATED = {
    "1986 Dacia 1310 TLX in Light Blue, front right.jpg",
    "1986 Dacia 1310 TLX in Light Blue, rear right.jpg",
    "1990 Dacia 1310 MLS 1.4 Front.jpg",
    "1990 Dacia 1310 MLS 1.4 Rear.jpg",
    "Dacia 1310 1985-1991.jpg",
    "Dacia 1310 1985-1991a.jpg",
    "Dacia 1310 1985-1991 spate.jpg",
    "Dacia 1310 engine 1985.jpg",
    "Dacia 1310 Tapolca.JPG",
    "Dacia 1310 TLX in Budapest.jpg",
    "Dacia car.jpg",
    "Dacia1300inside.JPG",
    "Festival of the Unexceptional 2018 photos - 42710453074.jpg",
    "Dacia (7906583028) (2).jpg",
    "Dacia (7907510754).jpg",
    "Dacia (7907517130).jpg",
    "OMMMA Ausfahrt (7913717336).jpg",
    "North Korea - Dacia 1310 (5609984414).jpg",
    "20171005-102654-bacau-romania-2017-october.jpg",
    "Dacia 1310 im Museum Dargen.JPG",
    "Dacia 1310 P during „XXX lat motoryzacji PRL” exhibition at Bonarka City Center in Kraków.JPG",
    "Dacia 1310 P during „XXX lat motoryzacji PRL” exhibition at Bonarka City Center in Kraków 2.JPG",
    "Grey Dacia on Świętego Marka street in Kraków.jpg",
    "Grey Dacia on Świętego Marka street in Kraków (1).jpg",
    "Grey Dacia on Świętego Marka street in Kraków (2).jpg",
    "Grey Dacia on Świętego Marka street in Kraków (3).jpg",
    "Grey Dacia on Świętego Marka street in Kraków (4).jpg",
    "Grey Dacia on Świętego Marka street in Kraków (5).jpg",
}
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reference" / "commons"


def api(params: dict) -> dict:
    params = {**params, "format": "json"}
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def download(url: str, dest: Path, attempts: int = 6) -> None:
    """Fetch with exponential backoff; Commons rate-limits bursts with HTTP 429."""
    for i in range(attempts):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as resp:
                dest.write_bytes(resp.read())
            return
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == attempts - 1:
                raise
            time.sleep(5 * 2**i)


MAX_WIDTH = 2560
# camera-matched photos keep their pixel size: reference/camera/*.json uses those coordinates
KEEP_FULL = {
    "1986_Dacia_1310_TLX_in_Light_Blue_front_right.jpg",
    "1986_Dacia_1310_TLX_in_Light_Blue_rear_right.jpg",
}


def shrink(dest: Path) -> None:
    """Downscale to MAX_WIDTH to keep the repository small (needs Pillow)."""
    if dest.name in KEEP_FULL:
        return
    from PIL import Image

    with Image.open(dest) as im:
        if im.width <= MAX_WIDTH:
            return
        h = round(im.height * MAX_WIDTH / im.width)
        small = im.convert("RGB").resize((MAX_WIDTH, h), Image.LANCZOS)
    small.save(dest, quality=88, optimize=True, progressive=True)


def clean(html: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def slug(title: str) -> str:
    name = title.removeprefix("File:")
    stem, _, ext = name.rpartition(".")
    stem = re.sub(r"[^A-Za-z0-9]+", "_", stem).strip("_")
    return f"{stem}.{ext.lower()}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--width", type=int, default=2560)
    ap.add_argument("--list-only", action="store_true")
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--all", action="store_true", help="ignore the curated list")
    args = ap.parse_args()
    out: Path = args.out
    sys.stdout.reconfigure(encoding="utf-8")

    rows = []
    for cat in CATEGORIES:
        data = api({
            "action": "query",
            "generator": "categorymembers",
            "gcmtitle": f"Category:{cat}",
            "gcmtype": "file",
            "gcmlimit": "500",
            "prop": "imageinfo",
            "iiprop": "url|size|extmetadata",
            "iiurlwidth": str(args.width),
            "iiextmetadatafilter": "LicenseShortName|Artist|LicenseUrl",
        })
        for page in data.get("query", {}).get("pages", {}).values():
            ii = page["imageinfo"][0]
            meta = ii.get("extmetadata", {})
            lic = clean(meta.get("LicenseShortName", {}).get("value", ""))
            rows.append({
                "category": cat,
                "title": page["title"],
                "file": slug(page["title"]),
                "size": f"{ii['width']}x{ii['height']}",
                "license": lic,
                "license_url": meta.get("LicenseUrl", {}).get("value", ""),
                "artist": clean(meta.get("Artist", {}).get("value", "")),
                "page": ii["descriptionurl"],
                "url": ii.get("thumburl") or ii["url"],
                "ok": bool(ALLOWED.match(lic)) and ii["width"] >= 1200
                and (args.all or page["title"].removeprefix("File:") in CURATED),
            })

    for r in rows:
        print(("OK  " if r["ok"] else "--  ") + f"{r['size']:>10}  {r['license']:<14} {r['title']}")
    if args.list_only:
        return 0

    out.mkdir(parents=True, exist_ok=True)
    lines = [
        "# Reference photos (Wikimedia Commons)",
        "",
        "Downloaded by `tools/fetch_reference.py`. Each image keeps its original licence;",
        f"the authors are listed below. Images are resized to at most {MAX_WIDTH}px wide",
        "(the two camera-matched TLX photos keep their downloaded size) and are otherwise unmodified.",
        "",
        "| File | Author | Licence | Source |",
        "|---|---|---|---|",
    ]
    for r in rows:
        if not r["ok"]:
            continue
        dest = out / r["file"]
        if not dest.exists():
            try:
                download(r["url"], dest)
            except Exception as exc:  # keep going: the list is still written
                print(f"FAILED {r['title']}: {exc}")
                continue
            time.sleep(2)
        shrink(dest)
        lic = f"[{r['license']}]({r['license_url']})" if r["license_url"] else r["license"]
        lines.append(f"| `{r['file']}` | {r['artist']} | {lic} | [{r['title']}]({r['page']}) |")
    (out / "SOURCES.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Saved {sum(r['ok'] for r in rows)} files to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
