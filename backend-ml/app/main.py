"""
ML Recommendation Service (FastAPI)
Dipanggil oleh backend Express untuk rule-based, content-based,
& collaborative filtering.

Jalankan:
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
"""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI

from .routers import recommendations
from .recommenders import engine

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ml.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Latih model saat service start (jangan jatuhkan service bila DB belum siap)
    try:
        engine.fit()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Gagal training saat startup (akan dicoba lagi saat request): %s", exc)
    yield


app = FastAPI(
    title="EduApp ML Recommendation Service",
    version="1.0.0",
    description="Rule-based, Content-based, dan Collaborative filtering.",
    lifespan=lifespan,
)

app.include_router(recommendations.router)


@app.get("/")
def root():
    return {
        "service": "EduApp ML Recommendation",
        "status": "ok",
        "endpoints": [
            "POST /recommendations/rule-based",
            "POST /recommendations/content-based",
            "POST /recommendations/collaborative",
            "POST /train",
        ],
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "trained": engine.contents is not None,
        "last_trained_at": engine.last_trained_at,
    }
