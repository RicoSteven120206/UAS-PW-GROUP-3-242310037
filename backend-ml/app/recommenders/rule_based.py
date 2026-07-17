"""
RULE-BASED FILTERING
────────────────────
Dipakai saat user mengisi kuisioner (guest maupun login).

Aturan utama:
  1. Materi WAJIB sesuai jenjang (education_level) & kelas (grade).
  2. Materi dgn content_type == preferred_content_type (skor tertinggi user)
     diberi skor lebih tinggi.
  3. Kecocokan difficulty & favorite_subject menambah skor.

Tidak butuh training — murni filtering + scoring deterministik.
"""
import pandas as pd


# Bobot tiap aturan (silakan tuning)
W_CONTENT_TYPE = 0.50   # cocok dgn tipe konten favorit
W_DIFFICULTY = 0.25     # cocok dgn tingkat kesulitan pilihan
W_SUBJECT = 0.25        # cocok dgn mapel favorit


def recommend(
    contents: pd.DataFrame,
    education_level: str,
    grade: int,
    preferred_content_type: str | None = None,
    difficulty: str | None = None,
    favorite_subject: str | None = None,
    limit: int = 10,
) -> list[dict]:
    if contents.empty:
        return []

    # 1) Filter keras: jenjang + kelas
    df = contents[
        (contents["education_level"] == education_level)
        & (contents["grade"] == grade)
    ].copy()

    if df.empty:
        return []

    # 2) Skoring lunak
    score = pd.Series(0.0, index=df.index)

    if preferred_content_type:
        score += (df["content_type"] == preferred_content_type).astype(float) * W_CONTENT_TYPE

    if difficulty:
        score += (df["difficulty"] == difficulty).astype(float) * W_DIFFICULTY

    if favorite_subject:
        fav = favorite_subject.strip().lower()
        score += df["subject_name"].str.lower().eq(fav).astype(float) * W_SUBJECT

    df["score"] = score

    # Materi non-quiz didahulukan sedikit (materi belajar dulu, baru quiz)
    df.loc[df["content_type"] == "quiz", "score"] -= 0.05

    df = df.sort_values("score", ascending=False).head(limit)

    return [
        {"content_id": int(r.id), "score": round(float(r.score), 4)}
        for r in df.itertuples()
    ]
