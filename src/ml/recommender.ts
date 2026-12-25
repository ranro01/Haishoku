import wadaDatasetJson from '../data/wada_palettes.json';
import type {
  ExtractionResult,
  LAB,
  RecommendationResponse,
  RecommendedPalette,
  WadaDataset,
  WadaPaletteRecord,
  WadaSwatch,
} from '../types/haishoku';
import { deltaE2000, hexToRgb, rgbToLab, wcagContrastRatio } from './colorScience';
import { extractGarmentColorsFromRgba } from './extractor';
import { scorePaletteHarmony } from './harmonyModel';

const dataset = wadaDatasetJson as WadaDataset;

const palettesBySwatch = new Map<number, WadaPaletteRecord[]>();
for (const palette of dataset.palettes) {
  for (const cid of palette.color_ids) {
    const list = palettesBySwatch.get(cid);
    if (list) list.push(palette);
    else palettesBySwatch.set(cid, [palette]);
  }
}

export function getAllSwatches(): WadaSwatch[] {
  return dataset.swatches;
}

export function getDatasetSummary() {
  return {
    source: dataset.source,
    colorCount: dataset.color_count,
    paletteCount: dataset.palette_count,
  };
}

/**
 * k-NN search in CIELAB space refined by exact CIEDE2000 (Delta E 2000),
 * returning top 2-, 3-, and 4-color Sanzo Wada pairings with Random Forest harmony scores.
 */
export function recommendWadaPalettes(
  hexColor: string,
  limitPerSize = 4
): RecommendationResponse {
  const rgb = hexToRgb(hexColor);
  const queryLab = rgbToLab(rgb);

  // Evaluate CIEDE2000 across all 159 Wada pigments (fast: <0.2ms in JS)
  const rankedSwatches = dataset.swatches
    .map((swatch) => ({
      swatch,
      deltaE: deltaE2000(queryLab, swatch.lab),
    }))
    .sort((a, b) => a.deltaE - b.deltaE);

  const anchor = rankedSwatches[0];
  const grouped: Record<2 | 3 | 4, RecommendedPalette[]> = { 2: [], 3: [], 4: [] };
  const seenPalettes = new Set<number>();

  for (const candidate of rankedSwatches.slice(0, 14)) {
    const candidatePalettes = palettesBySwatch.get(candidate.swatch.id) ?? [];
    for (const pal of candidatePalettes) {
      if (seenPalettes.has(pal.id)) continue;
      seenPalettes.add(pal.id);

      const colors = pal.color_ids.map((cid) => dataset.swatches[cid]);
      const labs: LAB[] = colors.map((c) => c.lab);
      const harmonyScore = scorePaletteHarmony(labs);
      const ls = labs.map((l) => l[0]);
      const lightnessSpan = Math.round((Math.max(...ls) - Math.min(...ls)) * 10) / 10;

      let maxWcag = 1;
      for (let i = 0; i < colors.length; i++) {
        for (let j = i + 1; j < colors.length; j++) {
          const ratio = wcagContrastRatio(colors[i].rgb, colors[j].rgb);
          if (ratio > maxWcag) maxWcag = ratio;
        }
      }

      grouped[pal.size].push({
        id: pal.id,
        size: pal.size,
        anchor_delta_e: Math.round(candidate.deltaE * 100) / 100,
        matched_swatch: candidate.swatch.name,
        harmony_score: harmonyScore,
        lightness_span: lightnessSpan,
        max_wcag_contrast: Math.round(maxWcag * 100) / 100,
        families: pal.families,
        colors: colors.map((c) => ({
          id: c.id,
          name: c.name,
          hex: c.hex,
          rgb: c.rgb,
          lab: [
            Math.round(c.lab[0] * 10) / 10,
            Math.round(c.lab[1] * 10) / 10,
            Math.round(c.lab[2] * 10) / 10,
          ],
        })),
      });
    }
  }

  for (const sz of [2, 3, 4] as const) {
    grouped[sz].sort(
      (a, b) => a.anchor_delta_e * 1.4 - a.harmony_score * 0.15 - (b.anchor_delta_e * 1.4 - b.harmony_score * 0.15)
    );
    grouped[sz] = grouped[sz].slice(0, limitPerSize);
  }

  return {
    query: {
      hex: hexColor.toLowerCase(),
      rgb,
      lab: [
        Math.round(queryLab[0] * 100) / 100,
        Math.round(queryLab[1] * 100) / 100,
        Math.round(queryLab[2] * 100) / 100,
      ],
    },
    nearest_anchor: {
      name: anchor.swatch.name,
      hex: anchor.swatch.hex,
      delta_e: Math.round(anchor.deltaE * 100) / 100,
    },
    recommendations: {
      '2': grouped[2],
      '3': grouped[3],
      '4': grouped[4],
    },
  };
}

export interface ArchivePaletteItem {
  id: number;
  size: 2 | 3 | 4;
  families: string[];
  harmony_score: number;
  lightness_span: number;
  colors: {
    id: number;
    name: string;
    hex: string;
    lab: LAB;
  }[];
}

let cachedArchive: ArchivePaletteItem[] | null = null;

export function getArchivePalettes(): ArchivePaletteItem[] {
  if (cachedArchive) return cachedArchive;
  cachedArchive = dataset.palettes.map((pal) => {
    const colors = pal.color_ids.map((cid) => dataset.swatches[cid]);
    const labs: LAB[] = colors.map((c) => c.lab);
    const ls = labs.map((l) => l[0]);
    return {
      id: pal.id,
      size: pal.size,
      families: pal.families,
      harmony_score: scorePaletteHarmony(labs),
      lightness_span: Math.round((Math.max(...ls) - Math.min(...ls)) * 10) / 10,
      colors: colors.map((c) => ({
        id: c.id,
        name: c.name,
        hex: c.hex,
        lab: [
          Math.round(c.lab[0] * 10) / 10,
          Math.round(c.lab[1] * 10) / 10,
          Math.round(c.lab[2] * 10) / 10,
        ],
      })),
    };
  });
  return cachedArchive;
}

let workerSeq = 0;

/**
 * Downsamples an uploaded image onto an offscreen canvas and runs
 * center-weighted K-Means + GMM in a Web Worker (with automatic main-thread fallback).
 */
export async function extractGarmentFromFile(file: File): Promise<{
  extraction: ExtractionResult;
  previewUrl: string;
}> {
  const previewUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode garment image'));
    el.src = previewUrl;
  });

  const maxDim = 160;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(16, Math.round(img.width * scale));
  const height = Math.max(16, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  if (typeof Worker !== 'undefined') {
    try {
      const extraction = await new Promise<ExtractionResult>((resolve, reject) => {
        const worker = new Worker(new URL('./extractor.worker.ts', import.meta.url), {
          type: 'module',
        });
        const id = ++workerSeq;
        worker.onmessage = (e) => {
          worker.terminate();
          if (e.data?.ok) resolve(e.data.result as ExtractionResult);
          else reject(new Error(e.data?.error || 'Worker extraction error'));
        };
        worker.onerror = (err) => {
          worker.terminate();
          reject(err);
        };
        worker.postMessage({ id, rgba: imageData.data, width, height, clusterCount: 4 });
      });
      return { extraction, previewUrl };
    } catch {
      // Fall through cleanly to synchronous extraction if Worker blocked
    }
  }

  return {
    extraction: extractGarmentColorsFromRgba(imageData.data, width, height, 4),
    previewUrl,
  };
}
