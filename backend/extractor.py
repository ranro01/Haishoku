"""
Garment Color Extraction via Center-Weighted Segmentation, K-Means & GMM.

Processes an uploaded garment photo (dress, shirt, coat, outfit) in perceptual
CIELAB space:
  1. Downsamples and applies a smooth Gaussian center-prior weight mask so
     surrounding walls, hangers, and studio backdrops are suppressed.
  2. Suppresses near-white studio backgrounds and near-black shadow clipping
     when strongly off-center.
  3. Runs weighted K-Means clustering followed by a Gaussian Mixture Model (GMM)
     to separate the primary garment pigment from fabric folds, highlights, and
     secondary trim tones.
"""

from __future__ import annotations

import io
from typing import Any

import numpy as np
from PIL import Image
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture

from backend.color_science import delta_e_2000, rgb_to_hex, rgb_to_lab


def _rgb_array_to_lab(rgb_pixels: np.ndarray) -> np.ndarray:
    """Vectorized sRGB [0..255] -> CIELAB (D65) conversion."""
    s = rgb_pixels.astype(np.float64) / 255.0
    lin = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)

    x = (lin[:, 0] * 0.4124564 + lin[:, 1] * 0.3575761 + lin[:, 2] * 0.1804375) / 0.95047
    y = (lin[:, 0] * 0.2126729 + lin[:, 1] * 0.7151522 + lin[:, 2] * 0.0721750) / 1.00000
    z = (lin[:, 0] * 0.0193339 + lin[:, 1] * 0.1191920 + lin[:, 2] * 0.9503041) / 1.08883

    def f(t: np.ndarray) -> np.ndarray:
        return np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16.0 / 116.0)

    fx, fy, fz = f(x), f(y), f(z)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b = 200.0 * (fy - fz)
    return np.column_stack([L, a, b])


def _lab_to_rgb(lab: np.ndarray) -> list[int]:
    """Convert single CIELAB coordinate back to clipped sRGB [0..255]."""
    L, a, b = float(lab[0]), float(lab[1]), float(lab[2])
    fy = (L + 16.0) / 116.0
    fx = a / 500.0 + fy
    fz = fy - b / 200.0

    def inv_f(t: float) -> float:
        return t ** 3 if t ** 3 > 0.008856 else (t - 16.0 / 116.0) / 7.787

    x = inv_f(fx) * 0.95047
    y = inv_f(fy) * 1.00000
    z = inv_f(fz) * 1.08883

    r_lin = x * 3.2404542 - y * 1.5371385 - z * 0.4985314
    g_lin = -x * 0.9692660 + y * 1.8760108 + z * 0.0415560
    b_lin = x * 0.0556434 - y * 0.2040259 + z * 1.0572252

    def gamma(u: float) -> int:
        u = max(0.0, min(1.0, u))
        s = 12.92 * u if u <= 0.0031308 else 1.055 * (u ** (1.0 / 2.4)) - 0.055
        return int(round(max(0.0, min(255.0, s * 255.0))))

    return [gamma(r_lin), gamma(g_lin), gamma(b_lin)]


def extract_garment_colors(image_bytes: bytes, n_clusters: int = 4) -> dict[str, Any]:
    """Extract dominant garment tone and secondary fabric tones using K-Means + GMM."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img.thumbnail((160, 160), Image.Resampling.LANCZOS)
    arr = np.asarray(img, dtype=np.uint8)
    h, w, _ = arr.shape

    yy, xx = np.mgrid[0:h, 0:w]
    ny = (yy - (h - 1) / 2.0) / max(h / 2.0, 1.0)
    nx = (xx - (w - 1) / 2.0) / max(w / 2.0, 1.0)
    # Center-weighted elliptical garment prior
    dist2 = (nx / 0.72) ** 2 + (ny / 0.85) ** 2
    center_weights = np.exp(-0.5 * dist2)

    pixels_rgb = arr.reshape(-1, 3)
    weights = center_weights.reshape(-1)
    pixels_lab = _rgb_array_to_lab(pixels_rgb)

    # Estimate border background color to suppress uniform studio backdrop
    border_mask = np.zeros((h, w), dtype=bool)
    border_mask[0:max(2, h // 10), :] = True
    border_mask[-max(2, h // 10):, :] = True
    border_mask[:, 0:max(2, w // 10)] = True
    border_mask[:, -max(2, w // 10):] = True
    bg_lab = np.median(pixels_lab[border_mask.reshape(-1)], axis=0)

    # Soft background suppression based on perceptual distance from border median
    bg_dist = np.linalg.norm(pixels_lab - bg_lab, axis=1)
    fg_prob = 1.0 / (1.0 + np.exp(-(bg_dist - 14.0) / 5.0))
    combined_weights = weights * (0.25 + 0.75 * fg_prob)

    # Keep top salient pixels via weighted sampling for fast GMM + K-Means
    probs = combined_weights / np.sum(combined_weights)
    rng = np.random.default_rng(42)
    sample_size = min(3000, len(pixels_lab))
    sample_idx = rng.choice(len(pixels_lab), size=sample_size, replace=True, p=probs)
    sample_lab = pixels_lab[sample_idx]

    k = max(2, min(n_clusters, 5))
    kmeans = KMeans(n_clusters=k, n_init=8, random_state=42)
    kmeans.fit(sample_lab)

    gmm = GaussianMixture(
        n_components=k,
        covariance_type="full",
        means_init=kmeans.cluster_centers_,
        random_state=42,
        max_iter=150,
    )
    gmm.fit(sample_lab)

    # Score clusters by mixture weight + chromatic presence (to avoid picking background shadow)
    clusters: list[dict[str, Any]] = []
    for idx in range(k):
        mean_lab = gmm.means_[idx]
        weight = float(gmm.weights_[idx])
        rgb = _lab_to_rgb(mean_lab)
        chroma = float(np.hypot(mean_lab[1], mean_lab[2]))
        bg_sep = delta_e_2000(mean_lab.tolist(), bg_lab.tolist())
        salience = weight * (0.7 + 0.3 * min(bg_sep / 30.0, 1.0)) * (0.85 + 0.15 * min(chroma / 40.0, 1.0))
        clusters.append(
            {
                "hex": rgb_to_hex(rgb),
                "rgb": rgb,
                "lab": [round(float(v), 2) for v in mean_lab],
                "proportion": round(weight, 4),
                "salience": salience,
            }
        )

    clusters.sort(key=lambda c: c["salience"], reverse=True)
    for rank, item in enumerate(clusters):
        item["role"] = "dominant" if rank == 0 else ("fabric_tone" if rank == 1 else "shadow_accent")
        del item["salience"]

    return {
        "dominant": clusters[0],
        "tones": clusters,
        "method": "Center-weighted segmentation + K-Means initialization + Full-covariance CIELAB GMM",
    }
