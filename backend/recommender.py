"""
k-NN Sanzo Wada Palette Recommender & Random Forest Harmony Scorer.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.neighbors import NearestNeighbors

from backend.color_science import delta_e_2000, hex_to_rgb, rgb_to_lab, wcag_contrast_ratio
from backend.harmony_features import extract_palette_features

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT_DIR / "data" / "wada_palettes.json"
MODEL_PATH = ROOT_DIR / "backend" / "models" / "harmony_forest.json"


class WadaRecommender:
    def __init__(self, data_path: Path = DATA_PATH, model_path: Path = MODEL_PATH) -> None:
        dataset = json.loads(data_path.read_text(encoding="utf-8"))
        self.swatches: list[dict[str, Any]] = dataset["swatches"]
        self.palettes: list[dict[str, Any]] = dataset["palettes"]
        self.forest = json.loads(model_path.read_text(encoding="utf-8"))

        # Fit scikit-learn NearestNeighbors on CIELAB coordinates for candidate retrieval,
        # then refine exact ranking with perceptual CIEDE2000 (Delta E 2000).
        self.lab_matrix = np.asarray([s["lab"] for s in self.swatches], dtype=np.float64)
        self.nn = NearestNeighbors(n_neighbors=min(24, len(self.swatches)), metric="euclidean")
        self.nn.fit(self.lab_matrix)

        self.palettes_by_swatch: dict[int, list[dict[str, Any]]] = {}
        for p in self.palettes:
            for cid in p["color_ids"]:
                self.palettes_by_swatch.setdefault(cid, []).append(p)

    def score_harmony(self, labs: list[list[float]]) -> float:
        """Evaluate probability of editorial harmony [0..100] using exported Random Forest."""
        feats = extract_palette_features(labs)
        probs: list[float] = []
        for tree in self.forest["trees"]:
            node = 0
            left = tree["children_left"]
            right = tree["children_right"]
            feat_idx = tree["feature"]
            thresh = tree["threshold"]
            while left[node] != -1:
                if feats[feat_idx[node]] <= thresh[node]:
                    node = left[node]
                else:
                    node = right[node]
            probs.append(tree["value"][node])
        return round(100.0 * (sum(probs) / len(probs)), 1)

    def recommend(self, hex_color: str, limit_per_size: int = 4) -> dict[str, Any]:
        rgb = hex_to_rgb(hex_color)
        query_lab = list(rgb_to_lab(rgb))

        # Retrieve candidate nearest swatches via k-NN in CIELAB, then exact CIEDE2000 sort
        _, indices = self.nn.kneighbors([query_lab], n_neighbors=min(24, len(self.swatches)))
        ranked_swatches = sorted(
            (
                {
                    "swatch": self.swatches[int(idx)],
                    "delta_e": round(delta_e_2000(query_lab, self.swatches[int(idx)]["lab"]), 2),
                }
                for idx in indices[0]
            ),
            key=lambda x: x["delta_e"],
        )

        best_anchor = ranked_swatches[0]
        grouped: dict[int, list[dict[str, Any]]] = {2: [], 3: [], 4: []}
        seen_palettes: set[int] = set()

        for candidate in ranked_swatches[:12]:
            sid = candidate["swatch"]["id"]
            for pal in self.palettes_by_swatch.get(sid, []):
                if pal["id"] in seen_palettes:
                    continue
                seen_palettes.add(pal["id"])
                colors = [self.swatches[cid] for cid in pal["color_ids"]]
                labs = [c["lab"] for c in colors]
                harmony = self.score_harmony(labs)

                # Compute perceptual contrast span & WCAG pair contrast max
                ls = [c["lab"][0] for c in colors]
                l_span = round(max(ls) - min(ls), 1)
                wcag_max = max(
                    wcag_contrast_ratio(colors[i]["rgb"], colors[j]["rgb"])
                    for i in range(len(colors))
                    for j in range(i + 1, len(colors))
                )
                grouped[pal["size"]].append(
                    {
                        "id": pal["id"],
                        "size": pal["size"],
                        "anchor_delta_e": candidate["delta_e"],
                        "matched_swatch": candidate["swatch"]["name"],
                        "harmony_score": harmony,
                        "lightness_span": l_span,
                        "max_wcag_contrast": round(wcag_max, 2),
                        "families": pal["families"],
                        "colors": [
                            {
                                "id": c["id"],
                                "name": c["name"],
                                "hex": c["hex"],
                                "rgb": c["rgb"],
                                "lab": [round(v, 1) for v in c["lab"]],
                            }
                            for c in colors
                        ],
                    }
                )

        for sz in (2, 3, 4):
            grouped[sz].sort(key=lambda p: (p["anchor_delta_e"] * 1.4 - p["harmony_score"] * 0.15))
            grouped[sz] = grouped[sz][:limit_per_size]

        return {
            "query": {
                "hex": hex_color.lower(),
                "rgb": list(rgb),
                "lab": [round(v, 2) for v in query_lab],
            },
            "nearest_anchor": {
                "name": best_anchor["swatch"]["name"],
                "hex": best_anchor["swatch"]["hex"],
                "delta_e": best_anchor["delta_e"],
            },
            "recommendations": {
                "2": grouped[2],
                "3": grouped[3],
                "4": grouped[4],
            },
        }
