import type { ExtractedTone, ExtractionResult, LAB } from '../types/haishoku';
import { deltaE2000, labToRgb, rgbToHex, rgbToLab } from './colorScience';

function sqDistLab(a: LAB, b: LAB): number {
  const dL = a[0] - b[0];
  const da = a[1] - b[1];
  const db = a[2] - b[2];
  return dL * dL + da * da + db * db;
}

/**
 * Deterministic K-Means++ initialization + weighted K-Means clustering in CIELAB.
 */
function runWeightedKMeans(points: LAB[], weights: number[], k: number, maxIter = 20): LAB[] {
  const n = points.length;
  const centers: LAB[] = [];

  // First center: highest-weight point
  let bestIdx = 0;
  for (let i = 1; i < n; i++) {
    if (weights[i] > weights[bestIdx]) bestIdx = i;
  }
  centers.push([...points[bestIdx]]);

  // K-Means++ deterministic farthest-weighted seeding
  const minDist = new Float64Array(n).fill(Infinity);
  for (let c = 1; c < k; c++) {
    let maxScore = -1;
    let nextIdx = 0;
    const prevCenter = centers[c - 1];
    for (let i = 0; i < n; i++) {
      const d = sqDistLab(points[i], prevCenter);
      if (d < minDist[i]) minDist[i] = d;
      const score = minDist[i] * weights[i];
      if (score > maxScore) {
        maxScore = score;
        nextIdx = i;
      }
    }
    centers.push([...points[nextIdx]]);
  }

  const assignments = new Int32Array(n);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = sqDistLab(points[i], centers[c]);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
    }

    const sumL = new Float64Array(k);
    const sumA = new Float64Array(k);
    const sumB = new Float64Array(k);
    const sumW = new Float64Array(k);

    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      const w = weights[i];
      sumL[c] += points[i][0] * w;
      sumA[c] += points[i][1] * w;
      sumB[c] += points[i][2] * w;
      sumW[c] += w;
    }

    for (let c = 0; c < k; c++) {
      if (sumW[c] > 1e-8) {
        centers[c] = [sumL[c] / sumW[c], sumA[c] / sumW[c], sumB[c] / sumW[c]];
      }
    }
    if (!changed) break;
  }

  return centers;
}

/**
 * Diagonal-covariance Gaussian Mixture Model (EM) initialized by K-Means in CIELAB.
 * Cleanly separates dominant garment dye from shadow folds and specular highlights.
 */
function runWeightedGMM(
  points: LAB[],
  weights: number[],
  initMeans: LAB[],
  maxIter = 24
): { means: LAB[]; mixWeights: number[] } {
  const n = points.length;
  const k = initMeans.length;
  const means: LAB[] = initMeans.map((m) => [...m]);
  const vars: LAB[] = Array.from({ length: k }, () => [80, 80, 80]);
  const pis = new Float64Array(k).fill(1 / k);

  const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;
  const resp: Float64Array[] = Array.from({ length: k }, () => new Float64Array(n));

  for (let iter = 0; iter < maxIter; iter++) {
    // E-step in log-space for numerical stability
    for (let i = 0; i < n; i++) {
      const [L, a, b] = points[i];
      let maxLog = -Infinity;
      const logs = new Float64Array(k);

      for (let c = 0; c < k; c++) {
        const [mL, mA, mB] = means[c];
        const [vL, vA, vB] = vars[c];
        const logDet = Math.log(vL * vA * vB);
        const quad =
          ((L - mL) * (L - mL)) / vL +
          ((a - mA) * (a - mA)) / vA +
          ((b - mB) * (b - mB)) / vB;
        const lp = Math.log(Math.max(pis[c], 1e-8)) - 0.5 * (logDet + quad);
        logs[c] = lp;
        if (lp > maxLog) maxLog = lp;
      }

      let denom = 0;
      for (let c = 0; c < k; c++) {
        const e = Math.exp(logs[c] - maxLog);
        resp[c][i] = e;
        denom += e;
      }
      for (let c = 0; c < k; c++) {
        resp[c][i] /= denom || 1;
      }
    }

    // M-step
    for (let c = 0; c < k; c++) {
      let nk = 0;
      let mL = 0;
      let mA = 0;
      let mB = 0;
      for (let i = 0; i < n; i++) {
        const rw = weights[i] * resp[c][i];
        nk += rw;
        mL += rw * points[i][0];
        mA += rw * points[i][1];
        mB += rw * points[i][2];
      }
      if (nk < 1e-6) continue;
      means[c] = [mL / nk, mA / nk, mB / nk];
      pis[c] = nk / totalWeight;

      let vL = 0;
      let vA = 0;
      let vB = 0;
      for (let i = 0; i < n; i++) {
        const rw = weights[i] * resp[c][i];
        vL += rw * (points[i][0] - means[c][0]) ** 2;
        vA += rw * (points[i][1] - means[c][1]) ** 2;
        vB += rw * (points[i][2] - means[c][2]) ** 2;
      }
      const reg = 12.0; // Variance floor prevents singular components on solid fabrics
      vars[c] = [vL / nk + reg, vA / nk + reg, vB / nk + reg];
    }
  }

  return { means, mixWeights: Array.from(pis) };
}

export function extractGarmentColorsFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  clusterCount = 4
): ExtractionResult {
  const totalPixels = width * height;
  const pointsLab: LAB[] = new Array(totalPixels);
  const centerWeights: number[] = new Array(totalPixels);
  const borderLabs: LAB[] = [];

  const borderX = Math.max(2, Math.floor(width * 0.1));
  const borderY = Math.max(2, Math.floor(height * 0.1));

  for (let y = 0; y < height; y++) {
    const ny = (y - (height - 1) / 2) / Math.max(height / 2, 1);
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const off = idx * 4;
      const lab = rgbToLab([rgba[off], rgba[off + 1], rgba[off + 2]]);
      pointsLab[idx] = lab;

      const nx = (x - (width - 1) / 2) / Math.max(width / 2, 1);
      const dist2 = (nx / 0.72) ** 2 + (ny / 0.85) ** 2;
      centerWeights[idx] = Math.exp(-0.5 * dist2);

      if (x < borderX || x >= width - borderX || y < borderY || y >= height - borderY) {
        borderLabs.push(lab);
      }
    }
  }

  // Median border LAB approximates backdrop color for soft foreground segmentation
  const medianOf = (arr: number[]) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? 0;
  };
  const bgLab: LAB = [
    medianOf(borderLabs.map((c) => c[0])),
    medianOf(borderLabs.map((c) => c[1])),
    medianOf(borderLabs.map((c) => c[2])),
  ];

  const combinedWeights = new Array<number>(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const bgDist = Math.sqrt(sqDistLab(pointsLab[i], bgLab));
    const fgProb = 1 / (1 + Math.exp(-(bgDist - 14) / 5));
    combinedWeights[i] = centerWeights[i] * (0.25 + 0.75 * fgProb);
  }

  const k = Math.max(2, Math.min(clusterCount, 5));
  const initMeans = runWeightedKMeans(pointsLab, combinedWeights, k);
  const { means, mixWeights } = runWeightedGMM(pointsLab, combinedWeights, initMeans);

  const scored = means.map((lab, idx) => {
    const weight = mixWeights[idx];
    const chroma = Math.hypot(lab[1], lab[2]);
    const bgSep = deltaE2000(lab, bgLab);
    const salience =
      weight * (0.7 + 0.3 * Math.min(bgSep / 30, 1)) * (0.85 + 0.15 * Math.min(chroma / 40, 1));
    const rgb = labToRgb(lab);
    return {
      salience,
      tone: {
        hex: rgbToHex(rgb),
        rgb,
        lab: [
          Math.round(lab[0] * 10) / 10,
          Math.round(lab[1] * 10) / 10,
          Math.round(lab[2] * 10) / 10,
        ] as LAB,
        proportion: Math.round(weight * 1000) / 1000,
      },
    };
  });

  scored.sort((a, b) => b.salience - a.salience);

  const tones: ExtractedTone[] = scored.map((entry, idx) => ({
    ...entry.tone,
    role: idx === 0 ? 'dominant' : idx === 1 ? 'fabric_tone' : 'shadow_accent',
  }));

  return {
    dominant: tones[0],
    tones,
    method: 'Center-weighted segmentation + K-Means++ + CIELAB Gaussian Mixture Model',
    sampleCount: totalPixels,
  };
}
