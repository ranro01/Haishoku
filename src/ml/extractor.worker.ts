import { extractGarmentColorsFromRgba } from './extractor';

export interface WorkerRequest {
  id: number;
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  clusterCount?: number;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, rgba, width, height, clusterCount } = event.data;
  try {
    const result = extractGarmentColorsFromRgba(rgba, width, height, clusterCount ?? 4);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Extraction failed',
    });
  }
};
