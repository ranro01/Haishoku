import type { LAB, RGB } from '../types/haishoku';

export function hexToRgb(hex: string): RGB {
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbToHex(rgb: RGB | number[]): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(rgb[0]), clamp(rgb[1]), clamp(rgb[2])]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function rgbToLab(rgb: RGB | number[]): LAB {
  const invGamma = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const r = invGamma(rgb[0]);
  const g = invGamma(rgb[1]);
  const b = invGamma(rgb[2]);

  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.072175) / 1.0;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function labToRgb(lab: LAB | number[]): RGB {
  const [L, a, b] = lab;
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const invF = (t: number) => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
  const x = invF(fx) * 0.95047;
  const y = invF(fy) * 1.0;
  const z = invF(fz) * 1.08883;

  const rLin = x * 3.2404542 - y * 1.5371385 - z * 0.4985314;
  const gLin = -x * 0.969266 + y * 1.8760108 + z * 0.041556;
  const bLin = x * 0.0556434 - y * 0.2040259 + z * 1.0572252;

  const gamma = (u: number) => {
    const clamped = Math.max(0, Math.min(1, u));
    const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(255, s * 255)));
  };

  return [gamma(rLin), gamma(gLin), gamma(bLin)];
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const POW_25_7 = Math.pow(25, 7);

/**
 * Exact CIEDE2000 (Delta E 2000) perceptual color difference (Sharma, Wu, Dalal 2005).
 */
export function deltaE2000(
  lab1: LAB | number[],
  lab2: LAB | number[],
  kL = 1,
  kC = 1,
  kH = 1
): number {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;

  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const CBar = 0.5 * (C1 + C2);
  const CBar7 = Math.pow(CBar, 7);
  const G = 0.5 * (1 - Math.sqrt(CBar7 / (CBar7 + POW_25_7)));

  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);

  const hueAngle = (bVal: number, ap: number) => {
    if (bVal === 0 && ap === 0) return 0;
    const deg = Math.atan2(bVal, ap) * RAD_TO_DEG;
    return deg < 0 ? deg + 360 : deg;
  };

  const h1p = hueAngle(b1, a1p);
  const h2p = hueAngle(b2, a2p);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) dhp = diff;
    else if (diff > 180) dhp = diff - 360;
    else dhp = diff + 360;
  }

  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * 0.5 * DEG_TO_RAD);

  const LBarp = 0.5 * (L1 + L2);
  const CBarp = 0.5 * (C1p + C2p);

  let hBarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hBarp = 0.5 * (h1p + h2p);
    else if (h1p + h2p < 360) hBarp = 0.5 * (h1p + h2p + 360);
    else hBarp = 0.5 * (h1p + h2p - 360);
  }

  const T =
    1 -
    0.17 * Math.cos((hBarp - 30) * DEG_TO_RAD) +
    0.24 * Math.cos(2 * hBarp * DEG_TO_RAD) +
    0.32 * Math.cos((3 * hBarp + 6) * DEG_TO_RAD) -
    0.2 * Math.cos((4 * hBarp - 63) * DEG_TO_RAD);

  const dTheta = 30 * Math.exp(-Math.pow((hBarp - 275) / 25, 2));
  const CBarp7 = Math.pow(CBarp, 7);
  const RC = 2 * Math.sqrt(CBarp7 / (CBarp7 + POW_25_7));
  const lTerm = Math.pow(LBarp - 50, 2);
  const SL = 1 + (0.015 * lTerm) / Math.sqrt(20 + lTerm);
  const SC = 1 + 0.045 * CBarp;
  const SH = 1 + 0.015 * CBarp * T;
  const RT = -Math.sin(2 * dTheta * DEG_TO_RAD) * RC;

  const tL = dLp / (kL * SL);
  const tC = dCp / (kC * SC);
  const tH = dHp / (kH * SH);

  return Math.sqrt(tL * tL + tC * tC + tH * tH + RT * tC * tH);
}

export function relativeLuminance(rgb: RGB | number[]): number {
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]);
}

export function wcagContrastRatio(rgb1: RGB | number[], rgb2: RGB | number[]): number {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function getReadableInkColor(hexOrRgb: string | RGB): string {
  const rgb = typeof hexOrRgb === 'string' ? hexToRgb(hexOrRgb) : hexOrRgb;
  return relativeLuminance(rgb) > 0.36 ? '#1C1B1A' : '#F6F1E7';
}
