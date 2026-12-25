"""Unit tests for Haishoku's CIELAB/CIEDE2000 engine, GMM extractor, and k-NN/RF recommender."""

from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from backend.color_science import delta_e_2000, rgb_to_lab
from backend.extractor import extract_garment_colors
from backend.recommender import WadaRecommender


def test_ciede2000_sharma_reference_pairs() -> None:
    # Sharma, Wu, Dalal (2005) official CIEDE2000 test pairs
    assert abs(delta_e_2000((50.0, 2.6772, -79.7751), (50.0, 0.0, -82.7485)) - 2.0425) < 1e-3
    assert abs(delta_e_2000((50.0, 3.1571, -77.2803), (50.0, 0.0, -82.7485)) - 2.8615) < 1e-3
    assert delta_e_2000((60.0, 10.0, 20.0), (60.0, 10.0, 20.0)) == 0.0
    l_val, a_val, b_val = rgb_to_lab((27, 42, 74))
    assert 15.0 < l_val < 22.0 and b_val < -15.0


def test_garment_extractor_center_weighting() -> None:
    # Synthetic studio photo: cream backdrop (#F6F1E7) with a burgundy garment (#6B2737) centered
    img = Image.new("RGB", (180, 180), (246, 241, 231))
    draw = ImageDraw.Draw(img)
    draw.rectangle([42, 28, 138, 152], fill=(107, 39, 55))
    buf = io.BytesIO()
    img.save(buf, format="PNG")

    result = extract_garment_colors(buf.getvalue())
    dom_lab = result["dominant"]["lab"]
    target_lab = list(rgb_to_lab((107, 39, 55)))
    assert delta_e_2000(dom_lab, target_lab) < 8.0, f"Unexpected dominant lab {dom_lab}"


def test_recommender_sizes_and_scores() -> None:
    rec = WadaRecommender()
    out = rec.recommend("#1B2A4A", limit_per_size=3)
    for sz in ("2", "3", "4"):
        items = out["recommendations"][sz]
        assert len(items) == 3
        for item in items:
            assert len(item["colors"]) == int(sz)
            assert 0.0 <= item["harmony_score"] <= 100.0


if __name__ == "__main__":
    test_ciede2000_sharma_reference_pairs()
    test_garment_extractor_center_weighting()
    test_recommender_sizes_and_scores()
    print("All Python ML pipeline tests passed.")
