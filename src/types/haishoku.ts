export type RGB = [number, number, number];
export type LAB = [number, number, number];

export interface WadaSwatch {
  id: number;
  name: string;
  hex: string;
  rgb: RGB;
  cmyk: number[];
  lab: LAB;
  book_lab?: LAB;
  swatch_group: number;
  combinations: number[];
  families: string[];
}

export interface WadaPaletteRecord {
  id: number;
  size: 2 | 3 | 4;
  color_ids: number[];
  families: string[];
}

export interface WadaDataset {
  source: string;
  color_count: number;
  palette_count: number;
  swatches: WadaSwatch[];
  palettes: WadaPaletteRecord[];
}

export interface ExtractedTone {
  hex: string;
  rgb: RGB;
  lab: LAB;
  proportion: number;
  role: 'dominant' | 'fabric_tone' | 'shadow_accent';
}

export interface ExtractionResult {
  dominant: ExtractedTone;
  tones: ExtractedTone[];
  method: string;
  sampleCount: number;
}

export interface PaletteColorItem {
  id: number;
  name: string;
  hex: string;
  rgb: RGB;
  lab: LAB;
}

export interface RecommendedPalette {
  id: number;
  size: 2 | 3 | 4;
  anchor_delta_e: number;
  matched_swatch: string;
  harmony_score: number;
  lightness_span: number;
  max_wcag_contrast: number;
  families: string[];
  colors: PaletteColorItem[];
}

export interface RecommendationResponse {
  query: {
    hex: string;
    rgb: RGB;
    lab: LAB;
  };
  nearest_anchor: {
    name: string;
    hex: string;
    delta_e: number;
  };
  recommendations: {
    '2': RecommendedPalette[];
    '3': RecommendedPalette[];
    '4': RecommendedPalette[];
  };
}

export interface HarmonyTree {
  children_left: number[];
  children_right: number[];
  feature: number[];
  threshold: number[];
  value: number[];
}

export interface HarmonyForestModel {
  model: string;
  n_estimators: number;
  feature_names: string[];
  cv_roc_auc: number;
  cv_accuracy: number;
  trees: HarmonyTree[];
}
