"""Endpoint rekomendasi — kontrak dengan backend Express."""
import logging
from fastapi import APIRouter, Depends, Header, HTTPException

from ..config import get_settings
from ..schemas import (
    RuleBasedRequest,
    ContentBasedRequest,
    CollaborativeRequest,
    TrainRequest,
    RecommendationResponse,
    TrainResponse,
)
from ..recommenders import engine
from ..database import get_mongo

logger = logging.getLogger("ml.router")
router = APIRouter()
settings = get_settings()


# ── Proteksi API key opsional (samakan dgn ML_API_KEY di Express) ──
def verify_api_key(x_api_key: str | None = Header(default=None)):
    if settings.ml_api_key and x_api_key != settings.ml_api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")


def _cache_to_mongo(user_id: int | None, items: list[dict]):
    """Simpan cache rekomendasi ke Mongo (best-effort, tidak fatal bila gagal)."""
    if not user_id:
        return
    db = get_mongo()
    if db is None:
        return
    try:
        db["recommendations"].update_one(
            {"userId": int(user_id)},
            {"$set": {
                "userId": int(user_id),
                "generatedAt": __import__("datetime").datetime.utcnow(),
                "items": [{"contentId": it["content_id"], "score": it["score"]} for it in items],
            }},
            upsert=True,
        )
    except Exception as exc:  # noqa: BLE001
        logger.warning("Gagal cache ke Mongo: %s", exc)


@router.post("/recommendations/rule-based", response_model=RecommendationResponse)
def rule_based(req: RuleBasedRequest, _=Depends(verify_api_key)):
    items = engine.rule_based(req)
    return RecommendationResponse(
        recommendations=items,
        strategy="rule-based",
        meta={
            "education_level": req.education_level,
            "grade": req.grade,
            "preferred_content_type": req.preferred_content_type,
            "count": len(items),
        },
    )


@router.post("/recommendations/content-based", response_model=RecommendationResponse)
def content_based(req: ContentBasedRequest, _=Depends(verify_api_key)):
    items = engine.content_based(req)
    return RecommendationResponse(
        recommendations=items,
        strategy="content-based",
        meta={
            "seed_content_id": req.content_id,
            "interaction_type": req.interaction_type,
            "count": len(items),
        },
    )


@router.post("/recommendations/collaborative", response_model=RecommendationResponse)
def collaborative(req: CollaborativeRequest, _=Depends(verify_api_key)):
    items, is_fallback = engine.collaborative(req)
    _cache_to_mongo(req.user_id, items)
    return RecommendationResponse(
        recommendations=items,
        strategy="collaborative",
        meta={
            "user_id": req.user_id,
            "fallback": is_fallback,  # True = cold start (pakai popularitas)
            "count": len(items),
        },
    )


@router.post("/train", response_model=TrainResponse)
def train(req: TrainRequest, _=Depends(verify_api_key)):
    meta = engine.fit()
    return TrainResponse(success=True, message="Model berhasil dilatih ulang", meta=meta)
