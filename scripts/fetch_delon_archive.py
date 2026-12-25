"""
Fetch authentic public-domain / CC-licensed Alain Delon portraits & classic
film stills from Wikimedia Commons into public/editorial/delon/ and write
src/data/delon_plates.json.
"""

from __future__ import annotations

import concurrent.futures
import json
from pathlib import Path
from typing import Any

import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "public" / "editorial" / "delon"
META_PATH = ROOT_DIR / "src" / "data" / "delon_plates.json"
HEADERS = {"User-Agent": "HaishokuEditorialApp/1.0 (https://github.com/ranro01)"}

QUERIES = [
    '"Alain Delon"',
    "Alain Delon Cannes",
    "Alain Delon 1960s",
    "Alain Delon 1970s",
    "Alain Delon Rocco",
    "Alain Delon Gattopardo",
    "Alain Delon Eclisse",
    "Alain Delon Borsalino",
    "Alain Delon Visconti",
    "Alain Delon Romy",
]

EXCLUDED_TOKENS = [
    "cigarette",
    "clopes",
    "signature",
    "grave",
    "tomb",
    "house",
    "plaque",
    "charcuterie",
    "ferrari",
    "anthony",
    "fabien",
    "boulogne",
    "drive-in",
    "map",
    "star",
    "logo",
    "funeral",
    "dedicace",
    "dédicace",
    ".wav",
    ".ogg",
    ".webm",
    ".pdf",
    ".svg",
    "poster",
    "affiche",
    "newspaper",
    "tableau",
    "wax",
    "statue",
    "doll",
    "caricature",
    "stamp",
]


def is_valid_title(title: str) -> bool:
    tl = title.lower()
    if any(bad in tl for bad in EXCLUDED_TOKENS):
        return False
    return "delon" in tl


def collect_titles() -> list[str]:
    seen: set[str] = set()
    titles: list[str] = []

    # 1) Search queries
    for q in QUERIES:
        try:
            r = requests.get(
                "https://commons.wikimedia.org/w/api.php",
                params={
                    "action": "query",
                    "list": "search",
                    "srsearch": q,
                    "srnamespace": 6,
                    "srlimit": 50,
                    "format": "json",
                },
                headers=HEADERS,
                timeout=15,
            ).json()
            for hit in r.get("query", {}).get("search", []):
                t = hit["title"]
                if is_valid_title(t) and t not in seen:
                    seen.add(t)
                    titles.append(t)
        except Exception:
            pass

    # 2) Direct category + subcategories
    cats = ["Category:Alain Delon"]
    visited_cats: set[str] = set()
    while cats and len(visited_cats) < 25:
        cat = cats.pop(0)
        if cat in visited_cats:
            continue
        visited_cats.add(cat)
        try:
            r = requests.get(
                "https://commons.wikimedia.org/w/api.php",
                params={
                    "action": "query",
                    "list": "categorymembers",
                    "cmtitle": cat,
                    "cmlimit": 50,
                    "format": "json",
                },
                headers=HEADERS,
                timeout=15,
            ).json()
            for m in r.get("query", {}).get("categorymembers", []):
                if m["ns"] == 14 and "delon" in m["title"].lower() and "anthony" not in m["title"].lower():
                    cats.append(m["title"])
                elif m["ns"] == 6:
                    t = m["title"]
                    if is_valid_title(t) and t not in seen:
                        seen.add(t)
                        titles.append(t)
        except Exception:
            pass

    return titles


def download_one(idx_title: tuple[int, str]) -> dict[str, Any] | None:
    idx, title = idx_title
    try:
        ir = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "titles": title,
                "prop": "imageinfo",
                "iiprop": "url|mime|size",
                "iiurlwidth": 640,
                "format": "json",
            },
            headers=HEADERS,
            timeout=15,
        ).json()
        pages = list(ir.get("query", {}).get("pages", {}).values())
        ii = (pages[0].get("imageinfo") or [{}])[0] if pages else {}
        if ii.get("mime") not in ("image/jpeg", "image/png"):
            return None
        thumb = ii.get("thumburl") or ii.get("url")
        if not thumb:
            return None
        img_resp = requests.get(thumb, headers=HEADERS, timeout=18)
        if img_resp.status_code != 200 or len(img_resp.content) < 12000:
            return None
        ext = "png" if ii.get("mime") == "image/png" else "jpg"
        fname = f"delon-plate-{idx:03d}.{ext}"
        (OUT_DIR / fname).write_bytes(img_resp.content)
        clean_title = title.replace("File:", "").rsplit(".", 1)[0][:58]
        return {"src": f"/editorial/delon/{fname}", "title": clean_title}
    except Exception:
        return None


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    titles = collect_titles()
    print(f"Found {len(titles)} candidate Alain Delon image titles on Wikimedia Commons")

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(download_one, (i + 1, t)) for i, t in enumerate(titles[:100])]
        for fut in concurrent.futures.as_completed(futures):
            item = fut.result()
            if item:
                results.append(item)

    # Sort deterministically by filename
    results.sort(key=lambda x: x["src"])
    META_PATH.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"Saved {len(results)} Alain Delon portraits to {META_PATH}")


if __name__ == "__main__":
    main()
