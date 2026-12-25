"""
Offline training script for Haishoku's Random Forest Harmony & Contrast Scorer.

Positive samples (label = 1): All 348 authentic Sanzo Wada combinations from
data/wada_palettes.json.

Negative samples (label = 0): Synthetic low-harmony combinations generated via
realistic failure modes (monotonous near-duplicate washes, garish oversaturated
random clashes, collapsed lightness range, and unbalanced neon pairs) so the
classifier learns Sanzo Wada's characteristic balance of tonal separation,
muted pigment restraint, and chromatic counterpoint.

Exports the trained Random Forest decision trees as compact pure JSON to both:
  - backend/models/harmony_forest.json
  - src/data/harmony_forest.json
so the FastAPI backend and the client-side TypeScript engine produce identical scores.
"""

from __future__ import annotations

import json
import random
import sys
from pathlib import Path

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_score

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from backend.harmony_features import FEATURE_NAMES, extract_palette_features

DATA_PATH = ROOT_DIR / "data" / "wada_palettes.json"
BACKEND_MODEL_PATH = ROOT_DIR / "backend" / "models" / "harmony_forest.json"
FRONTEND_MODEL_PATH = ROOT_DIR / "src" / "data" / "harmony_forest.json"


def generate_negative_palettes(
    rng: random.Random,
    positive_sets: set[tuple[int, ...]],
    swatches: list[dict],
    target_count: int,
) -> list[list[list[float]]]:
    """Synthesize low-harmony negative palettes across four failure modes."""
    negatives: list[list[list[float]]] = []
    sizes = [2, 3, 4]

    while len(negatives) < target_count:
        size = rng.choice(sizes)
        mode = rng.choice(["garish_clash", "muddy_collapse", "flat_lightness", "random_perturbed"])

        if mode == "garish_clash":
            # High-chroma synthetic hues with clashing saturation and poor neutral grounding
            labs = [
                [
                    rng.uniform(35.0, 68.0),
                    rng.choice([-1, 1]) * rng.uniform(55.0, 95.0),
                    rng.choice([-1, 1]) * rng.uniform(55.0, 95.0),
                ]
                for _ in range(size)
            ]
        elif mode == "muddy_collapse":
            # Near-duplicate colors with tiny Delta E (< 6) and low visual distinction
            base_L = rng.uniform(25.0, 75.0)
            base_a = rng.uniform(-25.0, 35.0)
            base_b = rng.uniform(-25.0, 35.0)
            labs = [
                [
                    max(5.0, min(95.0, base_L + rng.uniform(-4.0, 4.0))),
                    base_a + rng.uniform(-4.5, 4.5),
                    base_b + rng.uniform(-4.5, 4.5),
                ]
                for _ in range(size)
            ]
        elif mode == "flat_lightness":
            # Identical mid-tone lightness across opposing harsh hues
            fixed_L = rng.uniform(45.0, 58.0)
            labs = [
                [
                    fixed_L + rng.uniform(-2.0, 2.0),
                    rng.uniform(-80.0, 85.0),
                    rng.uniform(-80.0, 85.0),
                ]
                for _ in range(size)
            ]
        else:
            # Perturb random non-Wada swatch combinations with chromatic drift
            picked = rng.sample(range(len(swatches)), size)
            if tuple(sorted(picked)) in positive_sets:
                continue
            labs = [
                [
                    max(8.0, min(94.0, swatches[i]["lab"][0] + rng.uniform(-18.0, 18.0))),
                    swatches[i]["lab"][1] + rng.uniform(25.0, 55.0) * rng.choice([-1, 1]),
                    swatches[i]["lab"][2] + rng.uniform(25.0, 55.0) * rng.choice([-1, 1]),
                ]
                for i in picked
            ]

        negatives.append(labs)

    return negatives


def export_forest_json(clf: RandomForestClassifier, cv_auc: float, cv_acc: float) -> dict:
    """Serialize scikit-learn RandomForestClassifier estimators to compact JSON."""
    trees = []
    for estimator in clf.estimators_:
        t = estimator.tree_
        # Store positive-class probability at each node
        values = []
        for node_vals in t.value:
            counts = node_vals[0]
            total = float(counts.sum()) or 1.0
            values.append(round(float(counts[1] / total), 5))
        trees.append(
            {
                "children_left": t.children_left.tolist(),
                "children_right": t.children_right.tolist(),
                "feature": t.feature.tolist(),
                "threshold": [round(float(x), 5) for x in t.threshold.tolist()],
                "value": values,
            }
        )

    return {
        "model": "RandomForestClassifier",
        "n_estimators": len(trees),
        "feature_names": FEATURE_NAMES,
        "cv_roc_auc": round(cv_auc, 4),
        "cv_accuracy": round(cv_acc, 4),
        "trees": trees,
    }


def main() -> None:
    dataset = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    swatches = dataset["swatches"]
    palettes = dataset["palettes"]

    positive_labs = [[swatches[cid]["lab"] for cid in p["color_ids"]] for p in palettes]
    positive_sets = {tuple(sorted(p["color_ids"])) for p in palettes}

    rng = random.Random(42)
    negative_labs = generate_negative_palettes(
        rng=rng,
        positive_sets=positive_sets,
        swatches=swatches,
        target_count=len(positive_labs) * 2,
    )

    X_list = [extract_palette_features(labs) for labs in positive_labs] + [
        extract_palette_features(labs) for labs in negative_labs
    ]
    y_list = [1] * len(positive_labs) + [0] * len(negative_labs)

    X = np.asarray(X_list, dtype=np.float64)
    y = np.asarray(y_list, dtype=np.int32)

    clf = RandomForestClassifier(
        n_estimators=48,
        max_depth=7,
        min_samples_leaf=4,
        random_state=42,
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    auc_scores = cross_val_score(clf, X, y, cv=cv, scoring="roc_auc")
    acc_scores = cross_val_score(clf, X, y, cv=cv, scoring="accuracy")

    clf.fit(X, y)

    print(f"Trained RandomForestClassifier on {len(positive_labs)} Wada + {len(negative_labs)} negative palettes")
    print(f"5-Fold CV ROC-AUC:  {auc_scores.mean():.4f} (+/- {auc_scores.std():.4f})")
    print(f"5-Fold CV Accuracy: {acc_scores.mean():.4f} (+/- {acc_scores.std():.4f})")

    exported = export_forest_json(clf, float(auc_scores.mean()), float(acc_scores.mean()))
    payload = json.dumps(exported, separators=(",", ":"))

    BACKEND_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    FRONTEND_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    BACKEND_MODEL_PATH.write_text(payload, encoding="utf-8")
    FRONTEND_MODEL_PATH.write_text(payload, encoding="utf-8")
    print(f"Saved Random Forest weights ({len(payload) / 1024:.1f} KB) to:")
    print(f"  - {BACKEND_MODEL_PATH}")
    print(f"  - {FRONTEND_MODEL_PATH}")


if __name__ == "__main__":
    main()
