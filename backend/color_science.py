"""
Perceptual Color Science Engine: sRGB <-> CIELAB (D65) and CIEDE2000 (Delta E 2000).

Implements the exact Sharma, Wu, and Dalal (2005) CIEDE2000 formula so that
perceptual color matching and harmony scoring reflect human visual sensitivity.
"""

from __future__ import annotations

import math
from typing import Iterable


def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    cleaned = hex_color.strip().lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(ch * 2 for ch in cleaned)
    if len(cleaned) != 6:
        raise ValueError(f"Invalid hex color: {hex_color}")
    return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))


def rgb_to_hex(rgb: Iterable[float]) -> str:
    r, g, b = (max(0, min(255, int(round(c)))) for c in rgb)
    return f"#{r:02x}{g:02x}{b:02x}"


def rgb_to_lab(rgb: Iterable[float]) -> tuple[float, float, float]:
    """Convert sRGB [0..255] to CIE L*a*b* under D65 illuminant (2 deg observer)."""
    def inv_gamma(c: float) -> float:
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r_in, g_in, b_in = (inv_gamma(float(v)) for v in rgb)
    x = (r_in * 0.4124564 + g_in * 0.3575761 + b_in * 0.1804375) / 0.95047
    y = (r_in * 0.2126729 + g_in * 0.7151522 + b_in * 0.0721750) / 1.00000
    z = (r_in * 0.0193339 + g_in * 0.1191920 + b_in * 0.9503041) / 1.08883

    def f(t: float) -> float:
        return t ** (1.0 / 3.0) if t > 0.008856 else (7.787 * t) + (16.0 / 116.0)

    fx, fy, fz = f(x), f(y), f(z)
    L = 116.0 * fy - 16.0
    a = 500.0 * (fx - fy)
    b = 200.0 * (fy - fz)
    return (L, a, b)


def delta_e_2000(
    lab1: tuple[float, float, float] | list[float],
    lab2: tuple[float, float, float] | list[float],
    kL: float = 1.0,
    kC: float = 1.0,
    kH: float = 1.0,
) -> float:
    """Compute exact CIEDE2000 (Delta E 2000) perceptual distance between two CIELAB colors."""
    L1, a1, b1 = float(lab1[0]), float(lab1[1]), float(lab1[2])
    L2, a2, b2 = float(lab2[0]), float(lab2[1]), float(lab2[2])

    C1 = math.hypot(a1, b1)
    C2 = math.hypot(a2, b2)
    C_bar = 0.5 * (C1 + C2)
    C_bar7 = C_bar ** 7
    pow25_7 = 25.0 ** 7
    G = 0.5 * (1.0 - math.sqrt(C_bar7 / (C_bar7 + pow25_7)))

    a1_p = (1.0 + G) * a1
    a2_p = (1.0 + G) * a2
    C1_p = math.hypot(a1_p, b1)
    C2_p = math.hypot(a2_p, b2)

    def hue_angle(b_val: float, a_p: float) -> float:
        if b_val == 0.0 and a_p == 0.0:
            return 0.0
        angle = math.degrees(math.atan2(b_val, a_p))
        return angle + 360.0 if angle < 0.0 else angle

    h1_p = hue_angle(b1, a1_p)
    h2_p = hue_angle(b2, a2_p)

    dL_p = L2 - L1
    dC_p = C2_p - C1_p

    if C1_p * C2_p == 0.0:
        dh_p = 0.0
    else:
        diff = h2_p - h1_p
        if abs(diff) <= 180.0:
            dh_p = diff
        elif diff > 180.0:
            dh_p = diff - 360.0
        else:
            dh_p = diff + 360.0

    dH_p = 2.0 * math.sqrt(C1_p * C2_p) * math.sin(math.radians(dh_p * 0.5))

    L_bar_p = 0.5 * (L1 + L2)
    C_bar_p = 0.5 * (C1_p + C2_p)

    if C1_p * C2_p == 0.0:
        h_bar_p = h1_p + h2_p
    else:
        h_sum = h1_p + h2_p
        if abs(h1_p - h2_p) <= 180.0:
            h_bar_p = 0.5 * h_sum
        elif h_sum < 360.0:
            h_bar_p = 0.5 * (h_sum + 360.0)
        else:
            h_bar_p = 0.5 * (h_sum - 360.0)

    T = (
        1.0
        - 0.17 * math.cos(math.radians(h_bar_p - 30.0))
        + 0.24 * math.cos(math.radians(2.0 * h_bar_p))
        + 0.32 * math.cos(math.radians(3.0 * h_bar_p + 6.0))
        - 0.20 * math.cos(math.radians(4.0 * h_bar_p - 63.0))
    )

    d_theta = 30.0 * math.exp(-(((h_bar_p - 275.0) / 25.0) ** 2))
    C_bar_p7 = C_bar_p ** 7
    R_C = 2.0 * math.sqrt(C_bar_p7 / (C_bar_p7 + pow25_7))
    L_term = (L_bar_p - 50.0) ** 2
    S_L = 1.0 + (0.015 * L_term) / math.sqrt(20.0 + L_term)
    S_C = 1.0 + 0.045 * C_bar_p
    S_H = 1.0 + 0.015 * C_bar_p * T
    R_T = -math.sin(math.radians(2.0 * d_theta)) * R_C

    term_L = dL_p / (kL * S_L)
    term_C = dC_p / (kC * S_C)
    term_H = dH_p / (kH * S_H)

    return math.sqrt(
        term_L * term_L
        + term_C * term_C
        + term_H * term_H
        + R_T * term_C * term_H
    )


def relative_luminance(rgb: Iterable[float]) -> float:
    """WCAG 2.1 relative luminance from sRGB [0..255]."""
    def channel(c: float) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(float(v)) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def wcag_contrast_ratio(rgb1: Iterable[float], rgb2: Iterable[float]) -> float:
    l1 = relative_luminance(rgb1)
    l2 = relative_luminance(rgb2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)
