import numpy as np
import ast
from decimal import Decimal
from sklearn.cluster import KMeans

# ------------------------------
def cosine_similarity(a, b):
    #movie recommender için cosine similarity hesaplama
    # None veya boş array kontrol
    if a is None or b is None:
        return 0.0
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    
    # Boş array kontrolü
    if len(a) == 0 or len(b) == 0:
        return 0.0
    
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    
    # Sıfır norm kontrolü (division by zero)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    
    return float(np.dot(a, b) / (norm_a * norm_b))


# =====================================================
# MOVIE RECOMMENDATION (API – SAME LOGIC + GENRE COLD-START FIX)
# =====================================================
def recommend_movies_api(
    user_id: int,
    cur,
    selected_genre: str | None = None,
    limit: int = 30
):
    # -----------------------------------------
    # 1) KULLANICININ PUAN VERDİĞİ FİLMLER
    # -----------------------------------------
    print(f"[DEBUG] Movie recommendation - user_id: {user_id}, type: {type(user_id)}")
    
    try:
        if selected_genre:
            print(f"[DEBUG] Genre filtresi ile sorgu: {selected_genre}")
            cur.execute("""
                SELECT c.tmdb_id, c.genres, c.embedding, r.rating
                FROM reviews r
                JOIN contents c ON c.tmdb_id = r.content_id
                WHERE r.user_id = %s
                  AND c.content_type = 'movie'
                  AND %s = ANY(c.genres)
            """, (user_id, selected_genre))
        else:
            print(f"[DEBUG] Genre filtresi olmadan sorgu")
            cur.execute("""
                SELECT c.tmdb_id, c.genres, c.embedding, r.rating
                FROM reviews r
                JOIN contents c ON c.tmdb_id = r.content_id
                WHERE r.user_id = %s
                  AND c.content_type = 'movie'
            """, (user_id,))

        liked_rows = cur.fetchall()
        print(f"[DEBUG] Bulunan liked_rows sayısı: {len(liked_rows)}")
        if len(liked_rows) > 0:
            print(f"[DEBUG] İlk liked_row örneği: tmdb_id={liked_rows[0][0]}, genres={liked_rows[0][1]}, rating={liked_rows[0][3]}")
        
        # Veritabanında bu user_id için toplam kaç review var kontrol et
        cur.execute("""
            SELECT COUNT(*) FROM reviews WHERE user_id = %s
        """, (user_id,))
        total_reviews = cur.fetchone()[0]
        print(f"[DEBUG] Bu user_id için toplam review sayısı (tüm içerikler): {total_reviews}")
        
        # Film review sayısı
        cur.execute("""
            SELECT COUNT(*) 
            FROM reviews r
            JOIN contents c ON c.tmdb_id = r.content_id
            WHERE r.user_id = %s AND c.content_type = 'movie'
        """, (user_id,))
        movie_reviews = cur.fetchone()[0]
        print(f"[DEBUG] Bu user_id için film review sayısı: {movie_reviews}")
        
    except Exception as e:
        # Sorgu hatası durumunda boş liste döndür
        print(f"[ERROR] Movie recommendation sorgu hatası: {type(e).__name__}: {str(e)}")
        import traceback
        print(f"[ERROR] Traceback: {traceback.format_exc()}")
        liked_rows = []

    # -----------------------------------------
    # 🔥 GENRE-SPECIFIC COLD-START (AYNI)
    # -----------------------------------------
    if selected_genre and len(liked_rows) == 0:
        cur.execute("""
            SELECT tmdb_id, title, rating
            FROM contents
            WHERE content_type = 'movie'
              AND %s = ANY(genres)
              AND rating IS NOT NULL
            ORDER BY rating DESC
            LIMIT %s
        """, (selected_genre, limit))

        return [
            {
                "tmdb_id": tid,
                "title": title,
                "score": float(r) / 10.0
            }
            for tid, title, r in cur.fetchall()
        ]

    # -----------------------------------------
    # GENEL COLD-START (AYNI)
    # -----------------------------------------
    if not liked_rows:
        cur.execute("""
            SELECT tmdb_id, title, rating
            FROM contents
            WHERE content_type = 'movie'
              AND rating IS NOT NULL
            ORDER BY rating DESC
            LIMIT %s
        """, (limit,))

        return [
            {
                "tmdb_id": tid,
                "title": title,
                "score": float(r) / 10.0
            }
            for tid, title, r in cur.fetchall()
        ]

    liked_ids = [row[0] for row in liked_rows]

    # -----------------------------------------
    # 2) GENRE WEIGHTS (AYNI)
    # -----------------------------------------
    user_genre_count = {}
    animation_liked_count = 0

    for _, genres, _, _ in liked_rows:
        for g in genres:
            user_genre_count[g] = user_genre_count.get(g, 0) + 1
            if g == "Animation":
                animation_liked_count += 1

    total_genres = max(1, sum(user_genre_count.values()))
    genre_weights = {g: 1 + (c / total_genres) for g, c in user_genre_count.items()}
    HARD_PENALTIES = {"Horror": 0.93, "Thriller": 0.95, "Mystery": 0.96}

    animation_ratio = animation_liked_count / len(liked_rows)
    animation_factor = (
        0.75 if animation_ratio < 0.10 else
        0.88 if animation_ratio < 0.30 else
        0.93 if animation_ratio < 0.60 else
        1.10
    )

    # -----------------------------------------
    # 3) USER VECTOR (AYNI)
    # -----------------------------------------
    liked_embeddings, weights = [], []

    for _, _, emb, rating in liked_rows:
        # Embedding None veya boş kontrolü
        if emb is None or (isinstance(emb, str) and (emb.strip() == '' or emb.strip() == '[]')):
            continue
        
        try:
            emb = ast.literal_eval(emb) if isinstance(emb, str) else emb
            emb = np.array(emb, dtype=float)
            
            # Boş array kontrolü
            if len(emb) == 0:
                continue
        except (ValueError, SyntaxError, TypeError):
            continue  # Parse hatası varsa bu satırı atla
        
        rating = float(rating) if isinstance(rating, Decimal) else rating
        w = max(0.05, min(rating / 10.0, 1.0))

        liked_embeddings.append(emb)
        weights.append(w)

    if len(liked_embeddings) == 0:
        # Eğer hiç geçerli embedding yoksa, cold-start döndür
        cur.execute("""
            SELECT tmdb_id, title, rating
            FROM contents
            WHERE content_type = 'movie'
              AND rating IS NOT NULL
            ORDER BY rating DESC
            LIMIT %s
        """, (limit,))

        return [
            {
                "tmdb_id": tid,
                "title": title,
                "score": float(r) / 10.0
            }
            for tid, title, r in cur.fetchall()
        ]

    liked_embeddings = np.array(liked_embeddings)
    weights = np.array(weights)
    user_vector = np.average(liked_embeddings, axis=0, weights=weights)

    # -----------------------------------------
    # 4) CLUSTERING (AYNI)
    # -----------------------------------------
    k = min(3, len(liked_embeddings))
    kmeans = KMeans(n_clusters=k, random_state=42)
    kmeans.fit(liked_embeddings, sample_weight=weights)
    cluster_centers = kmeans.cluster_centers_

    # -----------------------------------------
    # 5) ADAY FİLMLER (AYNI)
    # -----------------------------------------
    cur.execute("""
        SELECT tmdb_id, title, genres, embedding, rating
        FROM contents
        WHERE content_type = 'movie'
          AND tmdb_id <> ALL(%s)
    """, (liked_ids,))

    candidates = cur.fetchall()
    candidate_ids = [row[0] for row in candidates]

    # -----------------------------------------
    # 🔥 COLLAB SCORE (AYNI – TEK SQL)
    # -----------------------------------------
    cur.execute("""
        SELECT content_id, AVG(rating)
        FROM reviews
        WHERE content_id = ANY(%s)
        GROUP BY content_id
    """, (candidate_ids,))
    collab_map = {cid: float(avg) for cid, avg in cur.fetchall()}

    # -----------------------------------------
    # 🔥 DIVERSITY MAP (AYNI)
    # -----------------------------------------
    cur.execute("""
        SELECT tmdb_id, genres
        FROM contents
        WHERE tmdb_id = ANY(%s)
    """, (liked_ids,))
    liked_genre_map = {tid: g for tid, g in cur.fetchall()}

    # -----------------------------------------
    # 6) SCORING (BİREBİR AYNI)
    # -----------------------------------------
    alpha, beta, gamma = 0.55, 0.35, 0.10
    results = []

    for row in candidates:
        # Güvenli unpacking
        if len(row) != 5:
            continue  # Geçersiz satırları atla
        
        tmdb_id, title, genres, emb, base_rating = row
        
        # Embedding None veya boş kontrolü
        if emb is None or (isinstance(emb, str) and (emb.strip() == '' or emb.strip() == '[]')):
            continue
        
        try:
            emb = ast.literal_eval(emb) if isinstance(emb, str) else emb
            emb = np.array(emb, dtype=float)
            
            # Boş array kontrolü
            if len(emb) == 0:
                continue
        except (ValueError, SyntaxError, TypeError):
            continue  # Parse hatası varsa bu adayı atla

        sim_cluster = max(cosine_similarity(c, emb) for c in cluster_centers)
        sim_user = cosine_similarity(user_vector, emb)
        content_score = (sim_cluster + sim_user) / 2

        if "Animation" in genres:
            content_score *= animation_factor

        rating_score = (base_rating / 10.0) if base_rating else 0.0
        collab_score = (collab_map.get(tmdb_id, 0.0) / 10.0)

        overlap = sum(
            len(set(genres) & set(liked_genre_map.get(lid, [])))
            for lid in liked_ids
        )
        diversity_penalty = max(0.70, 1 - overlap / 12)

        genre_factor = 1.0
        for g in genres:
            if g in genre_weights:
                genre_factor *= genre_weights[g]
            if g in HARD_PENALTIES:
                genre_factor *= HARD_PENALTIES[g]
            if g == "Animation":
                genre_factor *= animation_factor

        total_score = (
            alpha * content_score +
            beta * rating_score +
            gamma * collab_score
        ) * diversity_penalty * genre_factor

        results.append({
            "tmdb_id": tmdb_id,
            "title": title,
            "score": float(total_score)
        })

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:limit]
