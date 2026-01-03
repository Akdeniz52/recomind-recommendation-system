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

# --- AYARLAR ---
load_dotenv()
TMDB_API_KEY = os.getenv("TMDB_API_KEY")
OMDB_API_KEY = os.getenv("OMDB_API_KEY")
DATABASE_URL = os.getenv("DATABASE_URL")

try:
    conn = psycopg2.connect(DATABASE_URL)
    register_vector(conn)
    cur = conn.cursor()
    session = requests.Session()
    print("Veritabanı bağlantısı başarılı.")
except Exception as e:
    print(f"Veritabanı bağlantı hatası: {e}")
    exit()

try:
    model = SentenceTransformer(r"C:\models\all-MiniLM-L6-v2")
    print("Embedding modeli yüklendi.")
except Exception as e:
    print(f"Model yüklenemedi! Hata: {e}")
    exit()

BASE_IMAGE_URL = "https://image.tmdb.org/t/p/original"
person_cache = {}


# --- METİN ÇEVİRİ ---
def translate_if_needed(text):
    if not text or not text.strip():
        return text
    if len(text.split()) < 2:
        return text
    try:
        return GoogleTranslator(source='en', target='tr').translate(text)
    except Exception:
        return text


# --- KİŞİ KAYDET ---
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
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (person_id) DO UPDATE
            SET name = EXCLUDED.name,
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

        char_name = character_name or ""
        cur.execute("""
            INSERT INTO content_people (content_id, person_id, role, character_name)
            VALUES (%s,%s,%s,%s)
            ON CONFLICT DO NOTHING
        """, (str(content_id), pid, role, char_name))
        conn.commit()

    except Exception as e:
        print(f"❌ save_person hata: {e} (ID: {p.get('id')})")
        conn.rollback()



def save_content(tmdb_id, content_type="tv"):
    try:
        url_en = f"https://api.themoviedb.org/3/{content_type}/{tmdb_id}?api_key={TMDB_API_KEY}&language=en-US&append_to_response=credits,external_ids"
        url_tr = f"https://api.themoviedb.org/3/{content_type}/{tmdb_id}?api_key={TMDB_API_KEY}&language=tr-TR"

        en_data_resp = session.get(url_en, timeout=10)
        tr_data_resp = session.get(url_tr, timeout=10)

        if not en_data_resp.ok:
            print(f"API Hatası (EN): {en_data_resp.status_code} - {tmdb_id}")
            return

        en_data = en_data_resp.json()
        tr_data = tr_data_resp.json() if tr_data_resp.ok else {}

        # --- Temel Bilgiler ---
        title_en = en_data.get("name") or en_data.get("title")
        overview_en = en_data.get("overview", "")
        title_tr = tr_data.get("name") or tr_data.get("title") or title_en
        overview_tr = tr_data.get("overview") or translate_if_needed(overview_en)

        release_date_str = en_data.get("first_air_date") or en_data.get("release_date")
        release_year = int(release_date_str[:4]) if release_date_str else None

        genres = [g["name"] for g in en_data.get("genres", [])]

        imdb_id = en_data.get("external_ids", {}).get("imdb_id")
        popularity = en_data.get("popularity")
        backdrop_url = f"{BASE_IMAGE_URL}{en_data.get('backdrop_path')}" if en_data.get("backdrop_path") else None

        tagline_en = en_data.get("tagline", "")
        tagline_tr = tr_data.get("tagline") or translate_if_needed(tagline_en)

        status = en_data.get("status")

        number_of_seasons = en_data.get("number_of_seasons")
        number_of_episodes = en_data.get("number_of_episodes")

        # --- IMDb Rating ---
        imdb_rating = None
        if imdb_id and OMDB_API_KEY:
            try:
                omdb_resp = session.get(
                    f"http://www.omdbapi.com/?i={imdb_id}&apikey={OMDB_API_KEY}",
                    timeout=5
                ).json()

                if omdb_resp.get("Response") == "True" and omdb_resp.get("imdbRating") not in ["N/A", None]:
                    imdb_rating = float(omdb_resp["imdbRating"])
            except:
                pass

       
        cast_names = [c["name"] for c in en_data.get("credits", {}).get("cast", [])[:3]]
        creators = [c["name"] for c in en_data.get("created_by", [])[:2]]
        tmdb_rating = en_data.get("vote_average")

        combined_text = (
            f"{title_en}. Genres: {', '.join(genres)}. "
            f"Overview: {overview_en}. "
            f"Creators: {', '.join(creators)}. "
            f"Cast: {', '.join(cast_names)}. "
            f"TMDB Rating: {tmdb_rating}. IMDb Rating: {imdb_rating}."
        )

        embedding = None
        try:
            raw_vec = model.encode(combined_text).tolist()
            embedding = (np.array(raw_vec) / np.linalg.norm(raw_vec)).tolist()
        except:
            embedding = None
        

        cur.execute("""
            INSERT INTO contents (
                tmdb_id, content_type, title, title_en, overview, overview_en, 
                embedding, rating, vote_count, release_year, image_url, 
                genres, runtime, original_language,
                imdb_id, imdb_rating, popularity, backdrop_url, tagline, status,
                number_of_seasons, number_of_episodes
            )
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (tmdb_id) DO UPDATE SET
                content_type = EXCLUDED.content_type,
                title = EXCLUDED.title,
                title_en = EXCLUDED.title_en,
                overview = EXCLUDED.overview,
                overview_en = EXCLUDED.overview_en,
                embedding = EXCLUDED.embedding,
                rating = EXCLUDED.rating,
                vote_count = EXCLUDED.vote_count,
                release_year = EXCLUDED.release_year,
                image_url = EXCLUDED.image_url,
                genres = EXCLUDED.genres,
                runtime = EXCLUDED.runtime,
                original_language = EXCLUDED.original_language,
                imdb_id = EXCLUDED.imdb_id,
                imdb_rating = EXCLUDED.imdb_rating,
                popularity = EXCLUDED.popularity,
                backdrop_url = EXCLUDED.backdrop_url,
                tagline = EXCLUDED.tagline,
                status = EXCLUDED.status,
                number_of_seasons = EXCLUDED.number_of_seasons,
                number_of_episodes = EXCLUDED.number_of_episodes
        """, (
            str(tmdb_id), content_type, title_tr, title_en, overview_tr, overview_en,
            embedding,
            en_data.get("vote_average"), en_data.get("vote_count"), release_year,
            f"{BASE_IMAGE_URL}{en_data.get('poster_path')}" if en_data.get("poster_path") else None,
            genres, en_data.get("runtime"), en_data.get("original_language"),
            imdb_id, imdb_rating, popularity, backdrop_url, tagline_tr, status,
            number_of_seasons, number_of_episodes
        ))
        conn.commit()

        # --- Oyuncular ---
        credits = en_data.get("credits", {})
        for crew in credits.get("crew", [])[:10]:
            if crew.get("id") and crew.get("job") in ["Director", "Writer", "Creator"]:
                save_person(crew, crew.get("job"), tmdb_id)

        for cast in credits.get("cast", [])[:20]:
            if cast.get("id"):
                save_person(cast, "Actor", tmdb_id, cast.get("character"))

        print(f"✅ {title_tr} ({release_year}) kaydedildi.")
        time.sleep(0.3)

    except Exception as e:
        print(f"❌ Ana Hata: {e} -- {tmdb_id} ({content_type})")
        conn.rollback()



YEAR = 2013    

print(f"📺 {YEAR} YILINDA çıkan diziler çekiliyor...\n")

for page in range(1, 3):
    url = (
        f"https://api.themoviedb.org/3/discover/tv"
        f"?api_key={TMDB_API_KEY}"
        f"&language=en-US"
        f"&sort_by=vote_count.desc"
        f"&first_air_date.gte={YEAR}-01-01"
        f"&first_air_date.lte={YEAR}-12-31"
        f"&page={page}"
    )

    try:
        results = session.get(url, timeout=10).json().get("results", [])
        if not results:
            print(f"⚠️ Sayfa {page} boş geldi, durduruluyor.")
            break

        for s in results:
            save_content(s["id"], "tv")

    except Exception as e:
        print(f"⚠️ Sayfa hatası {page}: {e}")
        time.sleep(2)

print(f"🎉 {YEAR} yılına ait diziler tamamlandı!")

cur.close()
conn.close()
print("✨ Bağlantı kapatıldı.")
