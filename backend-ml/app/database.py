"""Koneksi database: MySQL (read-only untuk ML) & MongoDB (cache)."""
import logging
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from pymongo import MongoClient

from .config import get_settings

logger = logging.getLogger("ml.database")
settings = get_settings()

# ── MySQL ──
# pool_pre_ping mencegah error koneksi mati (idle) saat retrain berkala.
engine: Engine = create_engine(
    settings.mysql_url,
    pool_pre_ping=True,
    pool_recycle=1800,
    future=True,
)

# ── MongoDB (opsional) ──
_mongo_client: MongoClient | None = None


def get_mongo():
    """Mengembalikan Database Mongo, atau None jika tidak tersedia."""
    global _mongo_client
    if _mongo_client is None:
        try:
            _mongo_client = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=3000)
            _mongo_client.admin.command("ping")
            logger.info("MongoDB terhubung")
        except Exception as exc:  # noqa: BLE001
            logger.warning("MongoDB tidak tersedia: %s", exc)
            _mongo_client = None
            return None
    return _mongo_client[settings.mongo_db]
