"""Skema request & response (kontrak dengan backend Express)."""
from typing import Any, Literal
from pydantic import BaseModel, Field


# ───────────── REQUEST ─────────────

class Scores(BaseModel):
    text: float = 0
    image: float = 0
    video: float = 0


class RuleBasedRequest(BaseModel):
    education_level: Literal["SD", "SMP", "SMA"]
    grade: int
    scores: Scores = Field(default_factory=Scores)
    preferred_content_type: Literal["text", "image", "video"] | None = None
    favorite_subject: str | None = None
    difficulty: Literal["easy", "medium", "hard"] | None = None
    user_id: int | None = None
    limit: int = 10


class ContentBasedRequest(BaseModel):
    content_id: int
    user_id: int | None = None
    interaction_type: Literal["view", "like", "complete"] = "view"
    subject_id: int | None = None
    education_level: Literal["SD", "SMP", "SMA"] | None = None
    grade: int | None = None
    limit: int = 10


class CollaborativeRequest(BaseModel):
    user_id: int
    limit: int = 10


class TrainRequest(BaseModel):
    # placeholder; bisa diperluas (mis. retrain sebagian)
    force: bool = True


# ───────────── RESPONSE ─────────────

class RecommendationItem(BaseModel):
    content_id: int
    score: float


class RecommendationResponse(BaseModel):
    recommendations: list[RecommendationItem]
    strategy: str
    meta: dict[str, Any] = Field(default_factory=dict)


class TrainResponse(BaseModel):
    success: bool
    message: str
    meta: dict[str, Any] = Field(default_factory=dict)
