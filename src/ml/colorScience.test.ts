import { describe, expect, it } from 'vitest';
import { deltaE2000, rgbToLab } from './colorScience';
import { extractGarmentColorsFromRgba } from './extractor';
import { recommendWadaPalettes } from './recommender';

describe('Haishoku CIELAB & ML Engine', () => {
  it('computes exact CIEDE2000 matching Sharma-Wu-Dalal reference pairs', () => {
    expect(deltaE2000([50.0, 2.6772, -79.7751], [50.0, 0.0, -82.7485])).toBeCloseTo(2.0425, 3);
    expect(deltaE2000([50.0, 3.1571, -77.2803], [50.0, 0.0, -82.7485])).toBeCloseTo(2.8615, 3);
    expect(deltaE2000([60, 10, 20], [60, 10, 20])).toBe(0);
  });

  it('extracts centered garment color over studio background via K-Means + GMM', () => {
    const w = 64;
    const h = 64;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const off = (y * w + x) * 4;
        const isGarment = x >= 16 && x <= 48 && y >= 12 && y <= 52;
        rgba[off] = isGarment ? 107 : 246;
        rgba[off + 1] = isGarment ? 39 : 241;
        rgba[off + 2] = isGarment ? 55 : 231;
        rgba[off + 3] = 255;
      }
    }
    const res = extractGarmentColorsFromRgba(rgba, w, h, 3);
    const targetLab = rgbToLab([107, 39, 55]);
    expect(deltaE2000(res.dominant.lab, targetLab)).toBeLessThan(6);
  });

  it('recommends 2-, 3-, and 4-color Wada pairings with Random Forest harmony scores', () => {
    const out = recommendWadaPalettes('#1B2A4A', 4);
    expect(out.nearest_anchor.name).toBeTruthy();
    for (const sz of ['2', '3', '4'] as const) {
      expect(out.recommendations[sz].length).toBeGreaterThan(0);
      for (const pal of out.recommendations[sz]) {
        expect(pal.colors.length).toBe(Number(sz));
        expect(pal.harmony_score).toBeGreaterThanOrEqual(0);
        expect(pal.harmony_score).toBeLessThanOrEqual(100);
      }
    }
  });
});
