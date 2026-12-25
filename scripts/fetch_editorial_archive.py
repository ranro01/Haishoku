"""
Fetch 100+ curated CC0 editorial, fashion, cultural, textile, Parisian, Indian,
European, coastal, and accessory images from the Cleveland Museum of Art Open
Access API into public/editorial/gallery/ and write src/data/editorial_gallery.json.
"""

from __future__ import annotations

import concurrent.futures
import json
from pathlib import Path
from typing import Any

import requests

ROOT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT_DIR / "public" / "editorial" / "gallery"
META_PATH = ROOT_DIR / "src" / "data" / "editorial_gallery.json"

HEADERS = {"User-Agent": "HaishokuEditorialApp/1.0 (https://github.com/ranro01)"}

CMA_QUERIES = [
    ("Paris street", "Paris", 14),
    ("Mediterranean sea", "Coast", 12),
    ("dress silk", "Fashion", 18),
    ("coat textile", "Fashion", 14),
    ("India textile silk", "India", 16),
    ("India miniature painting", "India", 12),
    ("kimono", "Textile", 12),
    ("interior window", "Interior", 10),
    ("Monet", "Impressionist", 12),
    ("eyeglasses OR sunglasses OR hat OR scarf", "Accessories", 16),
    ("Italy landscape", "Europe", 12),
]


def search_cma(query: str, category: str, limit: int) -> list[dict[str, Any]]:
    r = requests.get(
        "https://openaccess-api.clevelandart.org/api/artworks/",
        params={"q": query, "has_image": 1, "cc0": 1, "limit": limit},
        headers=HEADERS,
        timeout=15,
    )
    if r.status_code != 200:
        return []
    out: list[dict[str, Any]] = []
    for item in r.json().get("data", []):
        img_url = (item.get("images") or {}).get("web", {}).get("url")
        if img_url:
            out.append(
                {
                    "id": item["id"],
                    "url": img_url,
                    "title": (item.get("title") or "Editorial Plate")[:68],
                    "caption": (item.get("creation_date") or category)[:36],
                    "category": category,
                }
            )
    return out


def download_plate(entry: dict[str, Any]) -> dict[str, Any] | None:
    filename = f"cma-{entry['id']}.jpg"
    target = OUT_DIR / filename
    if target.exists() and target.stat().st_size > 10000:
        return {
            "id": f"cma-{entry['id']}",
            "src": f"/editorial/gallery/{filename}",
            "title": entry["title"],
            "caption": entry["caption"],
            "category": entry["category"],
        }
    try:
        resp = requests.get(entry["url"], headers=HEADERS, timeout=18)
        if resp.status_code != 200 or len(resp.content) < 10000:
            return None
        target.write_bytes(resp.content)
        return {
            "id": f"cma-{entry['id']}",
            "src": f"/editorial/gallery/{filename}",
            "title": entry["title"],
            "caption": entry["caption"],
            "category": entry["category"],
        }
    except Exception:
        return None


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    candidates: list[dict[str, Any]] = []
    seen: set[int] = set()

    for query, cat, limit in CMA_QUERIES:
        try:
            for item in search_cma(query, cat, limit):
                if item["id"] not in seen:
                    seen.add(item["id"])
                    candidates.append(item)
        except Exception as exc:
            print(f"CMA search failed for {query}: {exc}")

    print(f"Collected {len(candidates)} candidate CC0 plates, downloading up to 100...")
    downloaded: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(download_plate, c) for c in candidates]
        for fut in concurrent.futures.as_completed(futures):
            res = fut.result()
            if res:
                downloaded.append(res)
                if len(downloaded) >= 100:
                    break

    primary = [
        {"id": "paris", "src": "/editorial/paris.jpg", "title": "Rue Saint-Honore", "caption": "Paris", "category": "Paris"},
        {"id": "ocean", "src": "/editorial/ocean.jpg", "title": "Mediterranean Ripples", "caption": "Coast", "category": "Coast"},
        {"id": "linen", "src": "/editorial/linen.jpg", "title": "Unbleached Linen Shirt", "caption": "Fashion", "category": "Fashion"},
        {"id": "coat", "src": "/editorial/coat.jpg", "title": "Boteh Wool Coat", "caption": "Fashion", "category": "Fashion"},
        {"id": "sunglasses", "src": "/editorial/sunglasses.jpg", "title": "Tortoiseshell & Linen", "caption": "Accessories", "category": "Accessories"},
        {"id": "interior", "src": "/editorial/interior.jpg", "title": "Sunlit Salon Study", "caption": "Interior", "category": "Interior"},
    ]
    full_gallery = primary + downloaded
    META_PATH.write_text(json.dumps(full_gallery, indent=2), encoding="utf-8")
    print(f"Saved {len(full_gallery)} editorial plates to {META_PATH}")


if __name__ == "__main__":
    main()
