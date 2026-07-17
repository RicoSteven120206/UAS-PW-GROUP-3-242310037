"""Memuat data dari MySQL menjadi DataFrame untuk diproses model ML."""
import logging
import pandas as pd

from .database import engine

logger = logging.getLogger("ml.data_loader")


def load_contents() -> pd.DataFrame:
    """Ambil seluruh materi + nama subject (untuk fitur content-based)."""
    sql = """
        SELECT
            c.id,
            c.subject_id,
            c.title,
            c.description,
            c.content_type,
            c.education_level,
            c.grade,
            c.difficulty,
            s.name AS subject_name
        FROM contents c
        LEFT JOIN subjects s ON s.id = c.subject_id
    """
    df = pd.read_sql(sql, engine)
    df["description"] = df["description"].fillna("")
    df["subject_name"] = df["subject_name"].fillna("")
    logger.info("Loaded %d contents", len(df))
    return df


def load_interactions() -> pd.DataFrame:
    """Ambil seluruh interaksi user (untuk collaborative filtering)."""
    sql = """
        SELECT user_id, content_id, interaction_type, rating
        FROM user_interactions
    """
    df = pd.read_sql(sql, engine)
    logger.info("Loaded %d interactions", len(df))
    return df
