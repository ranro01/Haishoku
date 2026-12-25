"""
Fetch and normalize Sanzo Wada's A Dictionary of Color Combinations dataset.

Primary source: mattdesl/dictionary-of-colour-combinations (colors.json),
which encodes the 159 named pigments and 348 color combinations from
Sanzo Wada's classic Haishoku Soukan (配色総覧).

Outputs a clean, self-contained JSON structure at data/wada_palettes.json
with both normalized color swatches (hex, rgb, cmyk, lab) and reconstructed
2-, 3-, and 4-color combinations. If network access is unavailable, falls
back to a curated starter seed of iconic Wada palettes so the app works
immediately out of the box.
"""

from __future__ import annotations

import json
import math
import urllib.request
from pathlib import Path
from typing import Any

SOURCE_URLS = [
    "https://raw.githubusercontent.com/mattdesl/dictionary-of-colour-combinations/master/colors.json",
    "https://raw.githubusercontent.com/mattdesl/dictionary-of-colour-combinations/main/colors.json",
]

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT_DIR / "data" / "wada_palettes.json"


def rgb_to_lab(rgb: list[int]) -> list[float]:
    """Convert sRGB [0..255] to CIE L*a*b* (D65 / 2 deg)."""
    def inv_gamma(c: float) -> float:
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (inv_gamma(float(v)) for v in rgb)
    x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
    y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000
    z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883

    def f(t: float) -> float:
        return t ** (1 / 3) if t > 0.008856 else (7.787 * t) + (16 / 116)

    fx, fy, fz = f(x), f(y), f(z)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b_val = 200.0 * (fy - fz)
    return [round(L, 4), round(a, 4), round(b_val, 4)]


def classify_color_family(lab: list[float], name: str) -> list[str]:
    """Assign editorial lookbook tags (Navy, Olive, Burgundy, Beige, Ochre, etc.) based on CIELAB & name."""
    L, a, b = lab
    chroma = math.hypot(a, b)
    hue = (math.degrees(math.atan2(b, a)) + 360.0) % 360.0
    lower = name.lower()
    tags: set[str] = set()

    if "navy" in lower or "indigo" in lower or "prussian" in lower or (L < 45 and 220 <= hue <= 290 and chroma > 10):
        tags.add("Navy")
    if "olive" in lower or "moss" in lower or "sage" in lower or "green" in lower or (95 <= hue <= 175 and chroma > 8):
        tags.add("Olive")
    if "burgundy" in lower or "maroon" in lower or "carmine" in lower or "crimson" in lower or "claret" in lower or (
        L < 48 and (hue >= 330 or hue <= 28) and chroma > 18
    ):
        tags.add("Burgundy")
    if "beige" in lower or "cream" in lower or "ivory" in lower or "sand" in lower or "taupe" in lower or (
        L >= 68 and chroma < 24 and 40 <= hue <= 105
    ):
        tags.add("Beige")
    if "ochre" in lower or "mustard" in lower or "amber" in lower or "gold" in lower or "sienna" in lower or (
        40 <= hue <= 92 and chroma >= 24
    ):
        tags.add("Ochre")
    if chroma < 10:
        tags.add("Neutral")

    return sorted(tags)


def build_dataset_from_raw(raw_colors: list[dict[str, Any]]) -> dict[str, Any]:
    """Normalize raw color objects into indexed swatches and 348 palette combinations."""
    swatches: list[dict[str, Any]] = []
    combos_map: dict[int, list[int]] = {}

    for idx, item in enumerate(raw_colors):
        rgb = [int(v) for v in item["rgb"]]
        lab = [round(float(v), 4) for v in item.get("lab", rgb_to_lab(rgb))]
        # Recompute standard D65 LAB alongside book LAB so distance engine is strictly consistent
        std_lab = rgb_to_lab(rgb)
        families = classify_color_family(std_lab, item["name"])
        swatch_entry = {
            "id": idx,
            "name": item["name"],
            "hex": item["hex"].lower(),
            "rgb": rgb,
            "cmyk": item.get("cmyk", [0, 0, 0, 0]),
            "lab": std_lab,
            "book_lab": lab,
            "swatch_group": int(item.get("swatch", 0)),
            "combinations": [int(c) for c in item.get("combinations", [])],
            "families": families,
        }
        swatches.append(swatch_entry)
        for combo_id in swatch_entry["combinations"]:
            combos_map.setdefault(combo_id, []).append(idx)

    palettes: list[dict[str, Any]] = []
    for combo_id in sorted(combos_map.keys()):
        color_ids = combos_map[combo_id]
        # Order colors by descending lightness for refined editorial presentation
        color_ids_sorted = sorted(color_ids, key=lambda cid: swatches[cid]["lab"][0], reverse=True)
        palette_families: set[str] = set()
        for cid in color_ids_sorted:
            palette_families.update(swatches[cid]["families"])
        palettes.append(
            {
                "id": combo_id,
                "size": len(color_ids_sorted),
                "color_ids": color_ids_sorted,
                "families": sorted(palette_families),
            }
        )

    return {
        "source": "Sanzo Wada — A Dictionary of Color Combinations (Haishoku Soukan)",
        "color_count": len(swatches),
        "palette_count": len(palettes),
        "swatches": swatches,
        "palettes": palettes,
    }


STARTER_RAW_COLORS: list[dict[str, Any]] = [
    {"name": "Warm Cream", "hex": "#f6f1e7", "rgb": [246, 241, 231], "cmyk": [3, 4, 9, 0], "swatch": 0, "combinations": [1, 2, 3, 4, 5, 6]},
    {"name": "Sunlit Linen", "hex": "#eae0d0", "rgb": [234, 224, 208], "cmyk": [7, 10, 17, 0], "swatch": 0, "combinations": [1, 7, 8, 9, 10]},
    {"name": "Deep Navy", "hex": "#1b2a4a", "rgb": [27, 42, 74], "cmyk": [92, 78, 35, 35], "swatch": 1, "combinations": [1, 3, 7, 11, 12]},
    {"name": "Olive Drab", "hex": "#4a5d3f", "rgb": [74, 93, 63], "cmyk": [65, 35, 76, 24], "swatch": 2, "combinations": [2, 5, 8, 11, 13]},
    {"name": "Burgundy Wine", "hex": "#6b2737", "rgb": [107, 39, 55], "cmyk": [38, 86, 62, 36], "swatch": 3, "combinations": [3, 6, 9, 12, 14]},
    {"name": "Maroon Velvet", "hex": "#521822", "rgb": [82, 24, 34], "cmyk": [42, 92, 72, 48], "swatch": 3, "combinations": [4, 10, 13, 14]},
    {"name": "Yellow Ochre", "hex": "#c9963b", "rgb": [201, 150, 59], "cmyk": [18, 42, 85, 2], "swatch": 4, "combinations": [2, 4, 7, 11, 14]},
    {"name": "Burnt Sienna", "hex": "#ae5224", "rgb": [174, 82, 36], "cmyk": [22, 76, 100, 15], "swatch": 4, "combinations": [5, 9, 12, 13]},
    {"name": "Cobalt Slate", "hex": "#355070", "rgb": [53, 80, 112], "cmyk": [82, 59, 32, 14], "swatch": 1, "combinations": [6, 8, 10, 11]},
    {"name": "Deep Charcoal", "hex": "#1c1b1a", "rgb": [28, 27, 26], "cmyk": [70, 65, 65, 80], "swatch": 5, "combinations": [1, 4, 8, 12]},
    {"name": "Pale Celadon", "hex": "#b8c4b0", "rgb": [184, 196, 176], "cmyk": [28, 14, 32, 0], "swatch": 2, "combinations": [2, 6, 10, 13]},
    {"name": "Dusty Rose", "hex": "#c2878c", "rgb": [194, 135, 140], "cmyk": [20, 50, 35, 0], "swatch": 3, "combinations": [3, 7, 9, 14]},
]


def fetch_raw_colors() -> list[dict[str, Any]]:
    for url in SOURCE_URLS:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Haishoku-Dataset-Fetcher/1.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                if isinstance(data, list) and len(data) >= 100:
                    print(f"Fetched {len(data)} colors from {url}")
                    return data
        except Exception as exc:
            print(f"Could not fetch from {url}: {exc}")
    print("Using built-in starter seed dataset (offline fallback).")
    return STARTER_RAW_COLORS


def main() -> None:
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw = fetch_raw_colors()
    dataset = build_dataset_from_raw(raw)
    OUTPUT_PATH.write_text(json.dumps(dataset, indent=2), encoding="utf-8")
    print(
        f"Wrote {OUTPUT_PATH} with {dataset['color_count']} swatches and {dataset['palette_count']} palettes."
    )


if __name__ == "__main__":
    main()
