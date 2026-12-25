"""
FastAPI backend for Haishoku (optional ML server; frontend also ships a full
client-side TypeScript/Worker fallback for static Vercel deployments).
"""

from __future__ import annotations

from typing import Optional

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.extractor import extract_garment_colors
from backend.recommender import WadaRecommender

app = FastAPI(
    title="Haishoku Editorial Color Harmony API",
    description="Classical ML & CIELAB/CIEDE2000 color engine inspired by Sanzo Wada.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

recommender = WadaRecommender()


class RecommendRequest(BaseModel):
    hex: str
    limit_per_size: int = 4


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "swatches": len(recommender.swatches),
        "palettes": len(recommender.palettes),
        "model": recommender.forest["model"],
        "cv_roc_auc": recommender.forest["cv_roc_auc"],
    }


@app.post("/api/extract")
async def extract(file: UploadFile = File(...)) -> dict:
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty image upload")
    extracted = extract_garment_colors(content)
    recs = recommender.recommend(extracted["dominant"]["hex"])
    return {
        "extraction": extracted,
        "recommendations": recs,
    }


@app.post("/api/recommend")
def recommend(body: RecommendRequest) -> dict:
    try:
        return recommender.recommend(body.hex, limit_per_size=body.limit_per_size)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/palettes")
def list_palettes(
    family: Optional[str] = Query(default=None),
    size: Optional[int] = Query(default=None),
    limit: int = Query(default=36, ge=1, le=348),
) -> dict:
    items = recommender.palettes
    if family and family.lower() != "all":
        items = [p for p in items if family.lower() in [f.lower() for f in p["families"]]]
    if size in (2, 3, 4):
        items = [p for p in items if p["size"] == size]

    enriched = []
    for p in items[:limit]:
        colors = [recommender.swatches[cid] for cid in p["color_ids"]]
        harmony = recommender.score_harmony([c["lab"] for c in colors])
        enriched.append(
            {
                "id": p["id"],
                "size": p["size"],
                "families": p["families"],
                "harmony_score": harmony,
                "colors": [
                    {
                        "id": c["id"],
                        "name": c["name"],
                        "hex": c["hex"],
                        "lab": [round(v, 1) for v in c["lab"]],
                    }
                    for c in colors
                ],
            }
        )
    return {"total": len(items), "items": enriched}
