"""
CONTENT-BASED FILTERING
───────────────────────
Dipakai saat user MEMBUKA / MENYELESAIKAN sebuah materi.
Merekomendasikan materi yang MIRIP dengan materi seed (content_id).

Cara kerja:
  - Bangun representasi tiap materi dari teks (judul + deskripsi + mapel)
    via TF-IDF, digabung fitur kategorikal (tipe, difficulty, jenjang, kelas).
  - Hitung cosine similarity antar materi → matriks kemiripan.
  - Saat diminta, ambil materi paling mirip dgn seed.
  - interaction_type "complete" dianggap sinyal minat lebih kuat dibanding "view"
    sehingga skornya di-boost.
"""
import numpy as np
import pandas as pd
from scipy.sparse import hstack, csr_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import OneHotEncoder
from sklearn.metrics.pairwise import cosine_similarity


# Boost berdasarkan kuat-tidaknya sinyal interaksi pada materi seed
INTERACTION_BOOST = {"view": 1.0, "like": 1.15, "complete": 1.3}


class ContentBasedModel:
    def __init__(self):
        self.sim_matrix: np.ndarray | None = None
        self.id_to_idx: dict[int, int] = {}
        self.idx_to_id: dict[int, int] = {}
        self.contents: pd.DataFrame | None = None

    def fit(self, contents: pd.DataFrame) -> None:
        if contents.empty:
            self.sim_matrix = None
            return

        self.contents = contents.reset_index(drop=True)

        # Gabungan teks
        corpus = (
            self.contents["title"].fillna("") + " "
            + self.contents["description"].fillna("") + " "
            + self.contents["subject_name"].fillna("")
        )

        tfidf = TfidfVectorizer(
            max_features=5000,
            ngram_range=(1, 2),
            min_df=1,
        )
        text_matrix = tfidf.fit_transform(corpus)

        # Fitur kategorikal: tipe, difficulty, jenjang
        cat = self.contents[["content_type", "difficulty", "education_level"]].astype(str)
        ohe = OneHotEncoder(handle_unknown="ignore")
        cat_matrix = ohe.fit_transform(cat)

        # Kelas (grade) dinormalisasi sbg fitur numerik ringan
        grade = self.contents["grade"].fillna(0).astype(float).to_numpy().reshape(-1, 1)
        grade = grade / (grade.max() or 1.0)
        grade_matrix = csr_matrix(grade)

        # Gabung semua fitur (teks dominan, kategorikal sbg penegas)
        features = hstack([text_matrix, cat_matrix.multiply(0.5), grade_matrix.multiply(0.3)])

        self.sim_matrix = cosine_similarity(features, dense_output=True)

        self.id_to_idx = {int(cid): i for i, cid in enumerate(self.contents["id"])}
        self.idx_to_id = {i: int(cid) for cid, i in self.id_to_idx.items()}

    def recommend(
        self,
        content_id: int,
        interaction_type: str = "view",
        exclude_ids: set[int] | None = None,
        limit: int = 10,
    ) -> list[dict]:
        if self.sim_matrix is None or content_id not in self.id_to_idx:
            return []

        idx = self.id_to_idx[content_id]
        sims = self.sim_matrix[idx].copy()
        sims[idx] = -1.0  # jangan rekomendasikan dirinya sendiri

        boost = INTERACTION_BOOST.get(interaction_type, 1.0)
        exclude_ids = exclude_ids or set()

        order = np.argsort(sims)[::-1]
        out: list[dict] = []
        for j in order:
            cid = self.idx_to_id[int(j)]
            if cid in exclude_ids or cid == content_id:
                continue
            score = float(sims[j])
            if score <= 0:
                break
            out.append({"content_id": cid, "score": round(score * boost, 4)})
            if len(out) >= limit:
                break
        return out
