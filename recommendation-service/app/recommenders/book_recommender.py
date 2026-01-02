import numpy as np

# ------------------------------
# COSINE SIMILARITY
# ------------------------------
def cosine(a, b):
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
# ------------------------------
# ---------------------------------
# POPULAR FALLBACK (COLD-START FIX)
# ---------------------------------
def get_popular_books(cur, selected_genre=None, limit=30):
    if selected_genre:
        pattern = f"%{selected_genre.lower()}%"
        cur.execute("""
            SELECT book_id, title, authors, popularity
            FROM books
            WHERE EXISTS (
                SELECT 1 FROM unnest(categories) AS cat
                WHERE LOWER(cat) LIKE %s
            )
            ORDER BY popularity DESC NULLS LAST
            LIMIT %s
        """, (pattern, limit))
    else:
        cur.execute("""
            SELECT book_id, title, authors, popularity
            FROM books
            ORDER BY popularity DESC NULLS LAST
            LIMIT %s
        """, (limit,))

    rows = cur.fetchall()
    if not rows:
        return []

    max_pop = max((row[3] or 0) for row in rows) or 1

    return [
        {
            "book_id": b,
            "title": t,
            "authors": a,
            "score": round((pop or 0) / max_pop, 4)
        }
        for b, t, a, pop in rows
    ]

# ---------------------------------
# ANA ÖNERİ MOTORU
# ---------------------------------
def recommend_books(user_id: int, cur, genre: str | None, limit: int):
    # 1) Kullanıcının ratingli kitapları
    print(f"[DEBUG] Book recommendation - user_id: {user_id}, type: {type(user_id)}")
    
    try:
        cur.execute("""
            SELECT b.book_id, b.categories, b.embedding, ub.rating
            FROM user_books ub
            JOIN books b ON b.book_id = ub.book_id
            WHERE ub.user_id = %s
              AND ub.rating > 0
        """, (user_id,))
        liked = cur.fetchall()
        print(f"[DEBUG] Bulunan liked kitaplar sayısı: {len(liked)}")
        if len(liked) > 0:
            print(f"[DEBUG] İlk liked kitap örneği: book_id={liked[0][0]}, categories={liked[0][1]}, rating={liked[0][3]}")
        
        # Veritabanında bu user_id için toplam kaç review var kontrol et
        cur.execute("""
            SELECT COUNT(*) FROM user_books WHERE user_id = %s
        """, (user_id,))
        total_reviews = cur.fetchone()[0]
        print(f"[DEBUG] Bu user_id için toplam kitap review sayısı: {total_reviews}")
        
        # Rating > 0 olan review sayısı
        cur.execute("""
            SELECT COUNT(*) FROM user_books WHERE user_id = %s AND rating > 0
        """, (user_id,))
        rated_books = cur.fetchone()[0]
        print(f"[DEBUG] Bu user_id için puan verilmiş kitap sayısı (rating > 0): {rated_books}")
        
    except Exception as e:
        # Sorgu hatası durumunda boş liste döndür
        print(f"[ERROR] Book recommendation sorgu hatası: {type(e).__name__}: {str(e)}")
        import traceback
        print(f"[ERROR] Traceback: {traceback.format_exc()}")
        liked = []

    # -------------------------------
    # COLD-START
    # -------------------------------
    if not liked:
        return get_popular_books(cur, genre, limit)

    liked_ids = [row[0] for row in liked]

    # 2) USER VECTOR
    vectors, weights = [], []
    for row in liked:
        if len(row) != 4:
            continue
        
        _, _, emb, rating = row
        
        # Embedding kontrolü
        if emb is None or (isinstance(emb, str) and (emb.strip() == '' or emb.strip() == '[]')):
            continue
        
        try:
            emb_array = np.array(emb, dtype=float)
            if len(emb_array) == 0:
                continue
        except (ValueError, TypeError):
            continue
        
        vectors.append(emb_array)
        weights.append(min(max(float(rating) / 10, 0.05), 1))

    user_vec = np.average(vectors, axis=0, weights=weights)

    # 3) Aday kitaplar
    try:
        if genre:
            pattern = f"%{genre.lower()}%"
            cur.execute("""
                SELECT book_id, title, authors, categories, embedding
                FROM books
                WHERE book_id <> ALL(%s)
                  AND EXISTS (
                      SELECT 1 FROM unnest(categories) AS cat
                      WHERE LOWER(cat) LIKE %s
                  )
            """, (liked_ids, pattern))
        else:
            cur.execute("""
                SELECT book_id, title, authors, categories, embedding
                FROM books
                WHERE book_id <> ALL(%s)
            """, (liked_ids,))

        candidates = cur.fetchall()
    except Exception as e:
        # Sorgu hatası durumunda boş liste döndür
        candidates = []

    # Kullanıcı genre profili
    user_genres = set()
    for _, cats, _, _ in liked:
        if cats:
            user_genres.update(cats)

    # 4) Skorlama
    results = []
    for row in candidates:
        if len(row) != 5:
            continue  # Geçersiz satırları atla
        
        bid, title, authors, cats, emb = row
        
        # Veri tipi kontrolü ve düzeltme
        if not isinstance(title, str):
            if isinstance(title, list):
                title = ', '.join(str(t) for t in title) if title else "Unknown"
            else:
                title = str(title) if title else "Unknown"
        
        if not isinstance(authors, str):
            if isinstance(authors, list):
                authors = ', '.join(str(a) for a in authors) if authors else "Unknown"
            elif hasattr(authors, 'tolist'):  # numpy array
                continue  # Bu satırı atla, embedding yanlış yerde
            else:
                authors = str(authors) if authors else "Unknown"
        
        # Embedding kontrolü
        if emb is None or (hasattr(emb, 'tolist') and len(emb) == 0):
            continue
        
        try:
            emb_array = np.array(emb, dtype=float)
            if len(emb_array) == 0:
                continue
        except (ValueError, TypeError):
            continue
        
        sim = cosine(user_vec, emb_array)
        overlap = len(set(cats or []) & user_genres) if isinstance(cats, (list, tuple)) else 0
        score = sim * (1 + overlap * 0.05)

        results.append({
            "book_id": str(bid) if bid else "",
            "title": str(title),
            "authors": str(authors),
            "score": round(score, 4)
        })

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:limit]
