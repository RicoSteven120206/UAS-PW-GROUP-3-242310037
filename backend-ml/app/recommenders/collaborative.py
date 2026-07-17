"""
COLLABORATIVE FILTERING
───────────────────────
Merekomendasikan materi berdasarkan KEMIRIPAN POLA INTERAKSI antar user.
"User yang mirip dengan kamu juga menyukai materi ini."

Pendekatan: ITEM-BASED collaborative filtering.
  1. Bangun matriks User × Item dari tabel user_interactions.
     Nilai sel = bobot interaksi (view/like/complete) + rating bila ada.
  2. Hitung kemiripan antar ITEM (cosine) dari kolom matriks.
  3. Untuk user target: skor sebuah item = Σ (kemiripan item itu dgn
     item-item yg sudah disukai user) × bobot interaksi user.
  4. Item yang sudah pernah diinteraksi user di-exclude.

Cold start (user/data terlalu sedikit) → fallback ke item terpopuler.
"""
import numpy as np
import pandas as pd
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity


class CollaborativeModel:
    def __init__(self, weights: dict[str, float]):
        self.weights = weights
        self.item_sim: np.ndarray | None = None
        self.matrix: csr_matrix | None = None          # users × items (bobot)
        self.user_to_idx: dict[int, int] = {}
        self.item_to_idx: dict[int, int] = {}
        self.idx_to_item: dict[int, int] = {}
        self.popularity: list[tuple[int, float]] = []  # untuk fallback

    def fit(self, interactions: pd.DataFrame) -> None:
        if interactions.empty:
            self.item_sim = None
            return

        df = interactions.copy()

        # Bobot dasar dari tipe interaksi
        df["w"] = df["interaction_type"].map(self.weights).fillna(1.0)
        # Tambah pengaruh rating (jika ada): rating 1..5 → faktor 0.2..1.0
        df["w"] = df.apply(
            lambda r: r["w"] + (float(r["rating"]) if pd.notna(r["rating"]) else 0.0),
            axis=1,
        )

        # Agregasi bila user berinteraksi dgn item yg sama berkali-kali
        df = df.groupby(["user_id", "content_id"], as_index=False)["w"].sum()

        users = df["user_id"].unique()
        items = df["content_id"].unique()
        self.user_to_idx = {int(u): i for i, u in enumerate(users)}
        self.item_to_idx = {int(c): i for i, c in enumerate(items)}
        self.idx_to_item = {i: int(c) for c, i in self.item_to_idx.items()}

        rows = df["user_id"].map(self.user_to_idx).to_numpy()
        cols = df["content_id"].map(self.item_to_idx).to_numpy()
        vals = df["w"].to_numpy(dtype=float)

        self.matrix = csr_matrix(
            (vals, (rows, cols)),
            shape=(len(users), len(items)),
        )

        # Kemiripan antar item = cosine antar kolom (item × item)
        self.item_sim = cosine_similarity(self.matrix.T, dense_output=True)
        np.fill_diagonal(self.item_sim, 0.0)

        # Popularitas (total bobot per item) untuk cold start
        col_sums = np.asarray(self.matrix.sum(axis=0)).ravel()
        pop = sorted(
            ((self.idx_to_item[i], float(col_sums[i])) for i in range(len(items))),
            key=lambda x: x[1],
            reverse=True,
        )
        self.popularity = pop

    def _popular(self, exclude: set[int], limit: int) -> list[dict]:
        out = []
        max_w = self.popularity[0][1] if self.popularity else 1.0
        for cid, w in self.popularity:
            if cid in exclude:
                continue
            out.append({"content_id": cid, "score": round(w / (max_w or 1.0), 4)})
            if len(out) >= limit:
                break
        return out

    def recommend(self, user_id: int, limit: int = 10) -> tuple[list[dict], bool]:
        """Return (rekomendasi, is_fallback)."""
        if self.item_sim is None:
            return [], True

        # User belum pernah berinteraksi → cold start → popular items
        if user_id not in self.user_to_idx:
            return self._popular(set(), limit), True

        u = self.user_to_idx[user_id]
        user_vec = self.matrix.getrow(u).toarray().ravel()  # bobot user thd tiap item
        interacted = set(np.nonzero(user_vec)[0].tolist())

        # Skor prediksi = Σ_j similarity(i, j) * bobot_user(j)
        scores = self.item_sim @ user_vec  # vektor sepanjang jumlah item

        # Buang item yang sudah diinteraksi
        for j in interacted:
            scores[j] = -1.0

        order = np.argsort(scores)[::-1]
        out: list[dict] = []
        for j in order:
            s = float(scores[j])
            if s <= 0:
                break
            out.append({"content_id": self.idx_to_item[int(j)], "score": round(s, 4)})
            if len(out) >= limit:
                break

        if not out:
            # user ada tapi tetangga tak menghasilkan apa-apa → popular
            exclude = {self.idx_to_item[j] for j in interacted}
            return self._popular(exclude, limit), True

        return out, False
