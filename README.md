# Haishoku (配色)

*Inspired by Sanzo Wada.*

An editorial fashion color-harmony studio that digitizes the spirit of Sanzo Wada’s *A Dictionary of Color Combinations* and pairs it with classical machine learning and perceptual color physics: no paid APIs, no LLMs, fully self-contained.

## Architecture & Classical ML Pipeline

- **Sanzo Wada Archive (`data/wada_palettes.json`)**: 159 named pigments and 348 authentic 2-, 3-, and 4-color combinations normalized from `mattdesl/dictionary-of-colour-combinations`, fetched via `scripts/fetch_wada_data.py`.
- **Perceptual Color Engine (`CIELAB` & $\Delta E_{2000}$)**: Implements the exact Sharma-Wu-Dalal (2005) CIEDE2000 distance formula (`src/ml/colorScience.ts` & `backend/color_science.py`) so matching reflects human visual perception.
- **Garment Color Extraction (`K-Means++` + `GMM`)**: Center-weighted Gaussian foreground segmentation + border backdrop suppression + K-Means++ initialization + Gaussian Mixture Model (EM) in CIELAB space (`src/ml/extractor.ts` + Web Worker `src/ml/extractor.worker.ts` & `backend/extractor.py`).
- **Palette Recommender (`k-NN`) & Harmony Scorer (`Random Forest`)**: Retrieves nearest Wada anchor swatches in CIELAB space and scores 2-, 3-, and 4-color outfit combinations using a 48-tree Random Forest trained offline (`scripts/train_harmony_model.py`, 5-fold CV ROC-AUC `0.9758`).

## Local Setup

### Frontend (React + TypeScript + Vite + Tailwind + Framer Motion)

```bash
npm install
npm run dev
```

Runs the full interactive Color Studio and Lookbook locally with Web Worker ML inference (works identically on static hosting with zero backend dependency).

### Dataset & Model Training (Python)

```bash
python scripts/fetch_wada_data.py
python scripts/train_harmony_model.py
```

### Optional FastAPI ML Backend

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

## Verification

```bash
npm test
npm run build
python tests/test_ml_pipeline.py
```

## Deploying to Vercel

1. Push this repository to GitHub (or connect directly via Vercel CLI: `npx vercel`).
2. Vercel auto-detects Vite (`vercel.json` sets `npm run build` → `dist/`).
3. No environment variables or API keys are required.
