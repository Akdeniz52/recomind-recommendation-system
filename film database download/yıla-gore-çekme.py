import os
import requests
import psycopg2
from datetime import datetime
from sentence_transformers import SentenceTransformer
from deep_translator import GoogleTranslator
import time
from dotenv import load_dotenv
from pgvector.psycopg2 import register_vector
import numpy as np


load_dotenv()
TMDB_API_KEY = os.getenv("TMDB_API_KEY")
OMDB_API_KEY = os.getenv("OMDB_API_KEY")
DATABASE_URL = os.getenv("DATABASE_URL")

# DB Bağlantısı
conn = psycopg2.connect(DATABASE_URL)
register_vector(conn)
cur = conn.cursor()
session = requests.Session()
print("Veritabanı bağlantısı başarılı.")

# Model
model = SentenceTransformer(r"C:\models\all-MiniLM-L6-v2")
print("Embedding modeli yüklendi.")

BASE_IMAGE_URL = "https://image.tmdb.org/t/p/original"
person_cache = {}


def normalize(v):
    v = np.array(v)
    return (v / np.linalg.norm(v)).tolist()


def translate_if_needed(text):
    if not text or not text.strip():
        return text
    try:
        return GoogleTranslator(source='en', target='tr').translate(text)
    except:
        return text


def save_person(p, role, content_id, character_name=None):
    try:
        pid = str(p["id"])

        if pid not in person_cache:
            resp = session.get(
                f"https://api.themoviedb.org/3/person/{pid}?api_key={TMDB_API_KEY}&language=en-US",
                timeout=5
            )
            if not resp.ok:
                person_cache[pid] = None
                return
            person_cache[pid] = resp.json()

        person_detail = person_cache[pid]
        if person_detail is None:
            return

        biography = translate_if_needed(person_detail.get("biography", ""))

        cur.execute("""
            INSERT INTO people (person_id, name, biography, birthday, deathday, birthplace, profile_url)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (person_id) DO UPDATE SET
                name = EXCLUDED.name,
                biography = EXCLUDED.biography,
                birthday = EXCLUDED.birthday,
                deathday = EXCLUDED.deathday,
                birthplace = EXCLUDED.birthplace,
                profile_url = EXCLUDED.profile_url
        """, (
            pid,
            person_detail.get("name") or p.get("name"),
            biography,
            person_detail.get("birthday"),
            person_detail.get("deathday"),
            person_detail.get("place_of_birth"),
            f"{BASE_IMAGE_URL}{person_detail.get('profile_path')}" if person_detail.get("profile_path") else None
        ))

        cur.execute("""
            INSERT INTO content_people (content_id, person_id, role, character_name)
            VALUES (%s,%s,%s,%s)
            ON CONFLICT DO NOTHING
        """, (str(content_id), pid, role, character_name or ""))

        conn.commit()

    except Exception as e:
        print(f"❌ save_person hata: {e}")
        conn.rollback()


def save_content(tmdb_id, content_type="movie"):
    try:
        # EN + TR verileri
        url_en = f"https://api.themoviedb.org/3/{content_type}/{tmdb_id}?api_key={TMDB_API_KEY}&language=en-US&append_to_response=credits,external_ids"
        url_tr = f"https://api.themoviedb.org/3/{content_type}/{tmdb_id}?api_key={TMDB_API_KEY}&language=tr-TR"

        en_data = session.get(url_en, timeout=10).json()
        tr_data_resp = session.get(url_tr, timeout=10)
        tr_data = tr_data_resp.json() if tr_data_resp.ok else {}

        # Film adları ve özet
        title_en = en_data.get("title") or en_data.get("name")
        overview_en = en_data.get("overview") or ""

        title_tr = tr_data.get("title") or tr_data.get("name") or title_en
        overview_tr = tr_data.get("overview") or translate_if_needed(overview_en)

        # Yıl
        release_date_str = en_data.get("release_date") or en_data.get("first_air_date")
        release_year = int(release_date_str[:4]) if release_date_str else None

        # Türler
        genres = [g["name"] for g in en_data.get("genres", [])]

        # IMDb
        imdb_id = en_data.get("external_ids", {}).get("imdb_id")
        imdb_rating = None
        if imdb_id:
            omdb = session.get(f"http://www.omdbapi.com/?i={imdb_id}&apikey={OMDB_API_KEY}").json()
            if omdb.get("Response") == "True" and omdb.get("imdbRating") not in ["N/A", None]:
                imdb_rating = float(omdb["imdbRating"])

        # Cast + Director (embedding için)
        directors = [
            c["name"] for c in en_data.get("credits", {}).get("crew", [])
            if c.get("job") == "Director"
        ][:2]

        cast = [
            c["name"] for c in en_data.get("credits", {}).get("cast", [])[:3]
        ]

        combined_text = (
            f"{title_en}. Genres: {', '.join(genres)}. "
            f"Overview: {overview_en}. "
            f"Directors: {', '.join(directors)}. "
            f"Cast: {', '.join(cast)}. "
            f"TMDB Rating: {en_data.get('vote_average')}. "
            f"IMDb Rating: {imdb_rating}."
        )

        embedding = normalize(model.encode(combined_text).tolist())

        cur.execute("""
            INSERT INTO contents (
                tmdb_id, content_type, title, title_en, overview, overview_en,
                embedding, rating, vote_count, release_year, image_url,
                genres, runtime, original_language,
                imdb_id, imdb_rating, popularity, backdrop_url, tagline, status
            )
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (tmdb_id) DO UPDATE SET
                title = EXCLUDED.title,
                title_en = EXCLUDED.title_en,
                overview = EXCLUDED.overview,
                overview_en = EXCLUDED.overview_en,
                embedding = EXCLUDED.embedding
        """, (
            str(tmdb_id), content_type, title_tr, title_en, overview_tr, overview_en,
            embedding,
            en_data.get("vote_average"), en_data.get("vote_count"), release_year,
            f"{BASE_IMAGE_URL}{en_data.get('poster_path')}" if en_data.get("poster_path") else None,
            genres, en_data.get("runtime"), en_data.get("original_language"),
            imdb_id, imdb_rating, en_data.get("popularity"),
            f"{BASE_IMAGE_URL}{en_data.get('backdrop_path')}" if en_data.get("backdrop_path") else None,
            tr_data.get("tagline") or "", en_data.get("status")
        ))

        conn.commit()

        credits = en_data.get("credits", {})
        for crew in credits.get("crew", []):
            if crew.get("job") in ["Director", "Writer"]:
                save_person(crew, crew.get("job"), tmdb_id)

        for cast_item in credits.get("cast", [])[:15]:
            save_person(cast_item, "Actor", tmdb_id, cast_item.get("character"))

        print(f"✅ {title_tr} ({release_year}) işlendi.")

    except Exception as e:
        print(f"❌ Hata: {e} - {tmdb_id}")
        conn.rollback()





fetch_year = 2011# ← 2023 / 2022 / 2021 ne isterseniz


start_date = f"{fetch_year}-01-01"
end_date   = f"{fetch_year}-12-31"

print(f"\n🎬 {fetch_year} yılında çıkan popüler filmler çekiliyor...\n")

for page in range(1, 6):  # 5 sayfa × 20 = 100 film
    try:
        url = (
            f"https://api.themoviedb.org/3/discover/movie"
            f"?api_key={TMDB_API_KEY}"
            f"&language=en-US"
            f"&sort_by=popularity.desc"
            f"&primary_release_date.gte={start_date}"
            f"&primary_release_date.lte={end_date}"
            f"&page={page}"
        )

        movies = session.get(url, timeout=10).json().get("results", [])

        for m in movies:
            if m.get("id"):
                save_content(m["id"])

        time.sleep(0.3)

    except Exception as e:
        print(f"⚠️ Sayfa {page} hatası: {e}")
        time.sleep(2)

print(f"\n🎉 {fetch_year} yılı popüler 100 film işlendi!")

cur.close()
conn.close()
print("✨ Veritabanı kapatıldı.")
