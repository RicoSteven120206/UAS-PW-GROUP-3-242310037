"""
Engine pusat: memuat data, melatih model content-based & collaborative,
lalu menyimpannya di memori agar request rekomendasi cepat.
Rule-based tidak butuh training (live filtering).
"""
import logging
import threading
from datetime import datetime, timezone

from ..config import get_settings
from ..data_loader import load_contents, load_interactions
from . import rule_based
from .content_based import ContentBasedModel
from .collaborative import CollaborativeModel

logger = logging.getLogger("ml.engine")


class RecommenderEngine:
    def __init__(self):
        self.settings = get_settings()
        self.contents = None
        self.interactions = None
        self.content_model = ContentBasedModel()
        self.collab_model = CollaborativeModel(self.settings.interaction_weights)
        self.last_trained_at: str | None = None
        self._lock = threading.Lock()

    # ── Training ──
    def fit(self) -> dict:
        with self._lock:
            self.contents = load_contents()
            self.interactions = load_interactions()

            self.content_model.fit(self.contents)
            self.collab_model.fit(self.interactions)

            self.last_trained_at = datetime.now(timezone.utc).isoformat()
            meta = {
                "n_contents": int(len(self.contents)),
                "n_interactions": int(len(self.interactions)),
                "trained_at": self.last_trained_at,
            }
            logger.info("Engine trained: %s", meta)
            return meta

    def ensure_ready(self):
        if self.contents is None:
            self.fit()

    # ── Inference ──
    def rule_based(self, req) -> list[dict]:
        self.ensure_ready()
        return rule_based.recommend(
            self.contents,
            education_level=req.education_level,
            grade=req.grade,
            preferred_content_type=req.preferred_content_type,
            difficulty=req.difficulty,
            favorite_subject=req.favorite_subject,
            limit=req.limit,
        )

    def content_based(self, req) -> list[dict]:
        self.ensure_ready()
        return self.content_model.recommend(
            content_id=req.content_id,
            interaction_type=req.interaction_type,
            limit=req.limit,
        )

    def collaborative(self, req) -> tuple[list[dict], bool]:
        self.ensure_ready()
        return self.collab_model.recommend(user_id=req.user_id, limit=req.limit)


# Singleton global
engine = RecommenderEngine()
