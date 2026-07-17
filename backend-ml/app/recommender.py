import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session
from app.models import UserInteraction
from app.config import mongo_db
import datetime

class RecommenderEngine:
    
    @staticmethod
    def map_implicit_rating(interaction_type: str) -> int:
        """Mengubah progress (implicit) menjadi rating (1-5) untuk ML"""
        if interaction_type == 'view': return 1
        elif interaction_type == 'like': return 4
        elif interaction_type == 'complete': return 5
        return 0

    @staticmethod
    async def calculate_collaborative_filtering(db: Session):
        print("Mulai mengambil data dari MySQL...")
        
        # 1. Ambil data interaksi dari MySQL
        query = db.query(UserInteraction).all()
        if not query:
            return {"status": "error", "message": "Tidak ada data interaksi di database"}

        # 2. Ubah data ke Pandas DataFrame
        data = [{
            "user_id": item.user_id,
            "content_id": item.content_id,
            # Gunakan implicit mapping jika rating eksplisit kosong
            "rating": item.rating if item.rating else RecommenderEngine.map_implicit_rating(item.interaction_type)
        } for item in query]
        
        df = pd.DataFrame(data)

        # Jika satu user klik 'view' lalu 'complete' materi yang sama, ambil rating tertingginya
        df = df.groupby(['user_id', 'content_id'], as_index=False)['rating'].max()

        print("Membangun User-Item Matrix...")
        # 3. Buat User-Item Pivot Matrix (Baris: User, Kolom: Content, Value: Rating)
        user_item_matrix = df.pivot(index='user_id', columns='content_id', values='rating').fillna(0)
        
        if len(user_item_matrix) < 2:
            return {"status": "info", "message": "Pengguna belum cukup untuk CF"}

        print("Menghitung Cosine Similarity...")
        # 4. Hitung Kemiripan Antar Pengguna (User-Based Collaborative Filtering)
        user_similarity = cosine_similarity(user_item_matrix)
        user_similarity_df = pd.DataFrame(user_similarity, index=user_item_matrix.index, columns=user_item_matrix.index)

        print("Menyusun Rekomendasi ke MongoDB...")
        # 5. Prediksi dan Simpan ke MongoDB
        recommendations_collection = mongo_db["recommendations"]
        users = user_item_matrix.index
        
        for user_id in users:
            # Cari user yang paling mirip (kecuali dirinya sendiri)
            similar_users = user_similarity_df[user_id].sort_values(ascending=False).index[1:]
            
            # Konten yang sudah dilihat user ini
            user_seen_contents = set(df[df['user_id'] == user_id]['content_id'])
            
            recommended_items = []
            
            for sim_user in similar_users:
                # Konten yang disukai user mirip (rating >= 4), tapi belum dilihat user ini
                sim_user_likes = df[(df['user_id'] == sim_user) & (df['rating'] >= 4)]
                
                for _, row in sim_user_likes.iterrows():
                    if row['content_id'] not in user_seen_contents:
                        # Masukkan ke kandidat rekomendasi
                        # Score bisa digabung dengan bobot kemiripan pengguna
                        similarity_score = user_similarity_df[user_id][sim_user]
                        final_score = row['rating'] * similarity_score
                        
                        recommended_items.append({
                            "contentId": int(row['content_id']),
                            "title": f"Materi #{row['content_id']}", # Idealnya di-join dengan tabel Content
                            "score": round(float(final_score), 2)
                        })
                
                # Cukup ambil dari beberapa user teratas saja, stop jika sudah > 5 materi
                if len(recommended_items) >= 5:
                    break
            
            # Urutkan berdasarkan skor tertinggi dan potong top 5
            recommended_items = sorted(recommended_items, key=lambda x: x['score'], reverse=True)[:5]
            
            # 6. Upsert (Update/Insert) ke MongoDB (Sebagai Cache)
            await recommendations_collection.update_one(
                {"userId": int(user_id)},
                {
                    "$set": {
                        "userId": int(user_id),
                        "items": recommended_items,
                        "generatedAt": datetime.datetime.utcnow()
                    }
                },
                upsert=True
            )

        print("Proses Selesai!")
        return {"status": "success", "message": "Collaborative filtering matrix berhasil dihitung dan disimpan di MongoDB"}