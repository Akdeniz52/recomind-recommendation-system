import os
import requests
import psycopg2
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv
from pgvector.psycopg2 import register_vector
import numpy as np
import time


load_dotenv()

TMDB_API_KEY = os.getenv("TMDB_API_KEY")
OMDB_API_KEY = os.getenv("OMDB_API_KEY")
DATABASE_URL = os.getenv("DATABASE_URL")

conn = psycopg2.connect(DATABASE_URL)
register_vector(conn)
cur = conn.cursor()
session = requests.Session()

print("✅ Veritabanı bağlantısı başarılı.")

model = SentenceTransformer(r"C:\models\all-MiniLM-L6-v2")
print("🧠 Embedding modeli yüklendi.")

BASE_IMAGE_URL = "https://image.tmdb.org/t/p/original"


def normalize(v):
    v = np.array(v)
    return (v / np.linalg.norm(v)).tolist()


def update_embedding(tmdb_id, content_type="movie"):
    try:
    
        url_en = f"https://api.themoviedb.org/3/{content_type}/{tmdb_id}?api_key={TMDB_API_KEY}&language=en-US&append_to_response=credits,external_ids"

        res = session.get(url_en, timeout=10)
        if not res.ok:
            print(f"⚠️ API hata: {tmdb_id}, status={res.status_code}")
            return

        data = res.json()

        title_en = data.get("title") or data.get("name")
        overview_en = data.get("overview") or ""

        genres = [g["name"] for g in data.get("genres", [])]

        tmdb_rating = data.get("vote_average")
        imdb_id = data.get("external_ids", {}).get("imdb_id")

     
        imdb_rating = None
        if imdb_id:
            try:
                om = session.get(f"http://www.omdbapi.com/?i={imdb_id}&apikey={OMDB_API_KEY}", timeout=5).json()
                if om.get("Response") == "True" and om.get("imdbRating") not in ["N/A", None]:
                    imdb_rating = float(om["imdbRating"])
            except:
                pass

        credits = data.get("credits", {})
        directors = [c["name"] for c in credits.get("crew", []) if c.get("job") == "Director"][:2]
        cast_names = [c["name"] for c in credits.get("cast", [])[:3]]

    
        combined_text = (
            f"{title_en}. Genres: {', '.join(genres)}. "
            f"Overview: {overview_en}. "
            f"Directors: {', '.join(directors)}. "
            f"Cast: {', '.join(cast_names)}. "
            f"TMDB Rating: {tmdb_rating}. IMDb Rating: {imdb_rating}."
        )

        new_embedding = normalize(model.encode(combined_text).tolist())

       
        cur.execute("""
            UPDATE contents
            SET embedding = %s
            WHERE tmdb_id = %s
        """, (new_embedding, str(tmdb_id)))

        conn.commit()

        print(f"🔄 Embedding güncellendi: {title_en}")

    except Exception as e:
        print(f"❌ update_embedding hata: {e} (ID={tmdb_id})")
        conn.rollback()



print("\n🚀 1000 film için EMBEDDING UPDATE başlıyor...\n")

for page in range(1, 51):
    try:
        url = f"https://api.themoviedb.org/3/discover/movie?api_key={TMDB_API_KEY}&language=en-US&sort_by=vote_count.desc&page={page}"
        movies = session.get(url, timeout=10).json().get("results", [])

        for film in movies:
            update_embedding(film["id"])

        time.sleep(0.2)

    except Exception as e:
        print(f"⚠️ Sayfa {page} hata: {e}")
        time.sleep(2)

print("\n🎉 Embedding update tamamlandı!")

cur.close()
conn.close()
print("✨ Bağlantı kapatıldı.")
