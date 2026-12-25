"""
Feature extraction for the Random Forest Harmony & Contrast Scorer.

Computes perceptual CIELAB and Delta-E 2000 descriptors for any 2-, 3-, or 4-color
outfit combination so the Random Forest model can evaluate editorial balance,
lightness contrast, chromatic spacing, and neutral anchoring.
"""

from __future__ import annotations

import math
from typing import Sequence

from backend.color_science import delta_e_2000

FEATURE_NAMES = [
    "size",
    "l_range",
    "l_std",
    "l_mean",
    "chroma_mean",
    "chroma_std",
    "chroma_max",
    "min_de2000",
    "mean_de2000",
    "max_de2000",
    "hue_dispersion",
    "neutral_ratio",
    "warm_ratio",
]


def _std(values: Sequence[float]) -> float:
    if len(values) <= 1:
        return 0.0
    mean = sum(values) / len(values)
    return math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))


def extract_palette_features(labs: Sequence[Sequence[float]]) -> list[float]:
    """Compute the 13 perceptual harmony features for a list of CIELAB colors."""
    n = len(labs)
    if n < 2:
        raise ValueError("Palette must have at least 2 colors")

    ls = [float(c[0]) for c in labs]
    a_vals = [float(c[1]) for c in labs]
    b_vals = [float(c[2]) for c in labs]
    chromas = [math.hypot(a, b) for a, b in zip(a_vals, b_vals)]

    l_range = max(ls) - min(ls)
    l_std = _std(ls)
    l_mean = sum(ls) / n

    chroma_mean = sum(chromas) / n
    chroma_std = _std(chromas)
    chroma_max = max(chromas)

    pair_des: list[float] = []
    hue_diffs: list[float] = []
    hues = [(math.degrees(math.atan2(b, a)) + 360.0) % 360.0 for a, b in zip(a_vals, b_vals)]

    for i in range(n):
        for j in range(i + 1, n):
            pair_des.append(delta_e_2000(labs[i], labs[j]))
            raw_dh = abs(hues[i] - hues[j])
            dh = min(raw_dh, 360.0 - raw_dh)
            # Weight hue separation by geometric mean chroma so near-neutrals don't inflate dispersion
            weight = math.sqrt(max(chromas[i], 1.0) * max(chromas[j], 1.0)) / 50.0
            hue_diffs.append(dh * min(weight, 1.5))

    min_de2000 = min(pair_des)
    mean_de2000 = sum(pair_des) / len(pair_des)
    max_de2000 = max(pair_des)
    hue_dispersion = sum(hue_diffs) / len(hue_diffs)

    neutral_ratio = sum(1 for c in chromas if c < 20.0) / n
    warm_ratio = sum(1 for a, b in zip(a_vals, b_vals) if (a + b) > 0.0) / n

    return [
        float(n),
        l_range,
        l_std,
        l_mean,
        chroma_mean,
        chroma_std,
        chroma_max,
        min_de2000,
        mean_de2000,
        max_de2000,
        hue_dispersion,
        neutral_ratio,
        warm_ratio,
    ]
