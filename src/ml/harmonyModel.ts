import harmonyForestJson from '../data/harmony_forest.json';
import type { HarmonyForestModel, LAB } from '../types/haishoku';
import { deltaE2000 } from './colorScience';

const forest = harmonyForestJson as HarmonyForestModel;

function std(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / values.length;
  return Math.sqrt(variance);
}

export function extractPaletteFeatures(labs: LAB[]): number[] {
  const n = labs.length;
  if (n < 2) {
    throw new Error('Palette must contain at least 2 colors');
  }

  const ls = labs.map((c) => c[0]);
  const aVals = labs.map((c) => c[1]);
  const bVals = labs.map((c) => c[2]);
  const chromas = labs.map((c) => Math.hypot(c[1], c[2]));

  const lRange = Math.max(...ls) - Math.min(...ls);
  const lStd = std(ls);
  const lMean = ls.reduce((s, v) => s + v, 0) / n;

  const chromaMean = chromas.reduce((s, v) => s + v, 0) / n;
  const chromaStd = std(chromas);
  const chromaMax = Math.max(...chromas);

  const hues = labs.map((c) => {
    const deg = (Math.atan2(c[2], c[1]) * 180) / Math.PI;
    return (deg + 360) % 360;
  });

  const pairDes: number[] = [];
  const hueDiffs: number[] = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      pairDes.push(deltaE2000(labs[i], labs[j]));
      const rawDh = Math.abs(hues[i] - hues[j]);
      const dh = Math.min(rawDh, 360 - rawDh);
      const weight = Math.sqrt(Math.max(chromas[i], 1) * Math.max(chromas[j], 1)) / 50;
      hueDiffs.push(dh * Math.min(weight, 1.5));
    }
  }

  const minDe2000 = Math.min(...pairDes);
  const meanDe2000 = pairDes.reduce((s, v) => s + v, 0) / pairDes.length;
  const maxDe2000 = Math.max(...pairDes);
  const hueDispersion = hueDiffs.reduce((s, v) => s + v, 0) / hueDiffs.length;

  const neutralRatio = chromas.filter((c) => c < 20).length / n;
  const warmRatio = aVals.filter((a, i) => a + bVals[i] > 0).length / n;

  return [
    n,
    lRange,
    lStd,
    lMean,
    chromaMean,
    chromaStd,
    chromaMax,
    minDe2000,
    meanDe2000,
    maxDe2000,
    hueDispersion,
    neutralRatio,
    warmRatio,
  ];
}

export function scorePaletteHarmony(labs: LAB[]): number {
  const feats = extractPaletteFeatures(labs);
  let probSum = 0;

  for (const tree of forest.trees) {
    let node = 0;
    while (tree.children_left[node] !== -1) {
      const fIdx = tree.feature[node];
      node = feats[fIdx] <= tree.threshold[node] ? tree.children_left[node] : tree.children_right[node];
    }
    probSum += tree.value[node];
  }

  return Math.round((probSum / forest.trees.length) * 1000) / 10;
}

export function getForestMetadata() {
  return {
    nEstimators: forest.n_estimators,
    cvRocAuc: forest.cv_roc_auc,
    cvAccuracy: forest.cv_accuracy,
  };
}
