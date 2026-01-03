import psycopg2
import numpy as np
from dotenv import load_dotenv
import requests
import hashlib
import os
import re
from sentence_transformers import SentenceTransformer
from deep_translator import GoogleTranslator


load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
GOOGLE_API_KEY = os.getenv("GOOGLE_BOOKS_API_KEY")

conn = psycopg2.connect(DATABASE_URL)
cur = conn.cursor()

model = SentenceTransformer("all-MiniLM-L6-v2")


def generate_person_id(name):
    return hashlib.sha1(name.encode("utf-8")).hexdigest()[:12]


def extract_author_details(volume_info):
    biography = volume_info.get("description")
    image_links = volume_info.get("imageLinks", {})
    profile_url = image_links.get("thumbnail")

    text_meta = (
        (volume_info.get("subtitle") or "") + " " +
        (volume_info.get("description") or "")
    ).lower()

    birthday = None
    deathday = None
    birthplace = None

    if (m := re.search(r"born\s+(\d{4})", text_meta)):
        birthday = f"{m.group(1)}-01-01"

    if (m := re.search(r"died\s+(\d{4})", text_meta)):
        deathday = f"{m.group(1)}-01-01"

    if (m := re.search(r"born in ([a-zA-Z\s,]+)", text_meta)):
        birthplace = m.group(1).strip()

    return {
        "biography": biography,
        "birthday": birthday,
        "deathday": deathday,
        "birthplace": birthplace,
        "profile_url": profile_url
    }


def save_author_to_people(name, author_info):
    person_id = generate_person_id(name)

    cur.execute("SELECT 1 FROM people WHERE person_id = %s", (person_id,))
    if cur.fetchone():
        return person_id

    cur.execute("""
        INSERT INTO people (person_id, name, biography, birthday, deathday, birthplace, profile_url)
        VALUES (%s,%s,%s,%s,%s,%s,%s)
        ON CONFLICT DO NOTHING
    """, (
        person_id,
        name,
        author_info["biography"],
        author_info["birthday"],
        author_info["deathday"],
        author_info["birthplace"],
        author_info["profile_url"]
    ))

    conn.commit()
    return person_id



def extract_book_metadata(volume_info):
    title = volume_info.get("title")
    authors = volume_info.get("authors", ["Unknown"])
    categories = volume_info.get("categories", [])

   
    raw_year = volume_info.get("publishedDate", "")
    year = None
    if raw_year and len(raw_year) >= 4 and raw_year[:4].isdigit():
        year = int(raw_year[:4])

    
    pages = volume_info.get("pageCount")
    if isinstance(pages, str):
        pages = int(pages) if pages.isdigit() else None

    
    popularity = volume_info.get("ratingsCount", 0)
    average_rating = volume_info.get("averageRating")  # ⭐ yeni alan

    description = volume_info.get("description", "")

    # TR description
    try:
        description_tr = GoogleTranslator(source="auto", target="tr").translate(description)
    except:
        description_tr = None

    # Cover
    image_links = volume_info.get("imageLinks", {})
    cover_url = image_links.get("thumbnail") or image_links.get("smallThumbnail")

    return {
        "title": title,
        "authors": authors[0],
        "categories": categories,
        "year": year,
        "pages": pages,
        "popularity": popularity,
        "average_rating": average_rating,   # ⭐ yeni
        "description": description,
        "description_tr": description_tr,
        "cover_url": cover_url
    }


def generate_book_embedding(meta):
    text = (
        f"Book title: {meta['title']}. "
        f"Author: {meta['authors']}. "
        f"Categories: {', '.join(meta['categories'])}. "
        f"Description: {meta['description']}."
    )

    v = model.encode(text)
    v = v / np.linalg.norm(v)
    return v.tolist()


def save_book_to_db(book_id, meta, embedding):

    cur.execute("SELECT 1 FROM books WHERE book_id = %s", (book_id,))
    exists = cur.fetchone()

    if exists:
        print(f"🔁 Zaten var → atlandı: {meta['title']}")
        return

    cur.execute("""
        INSERT INTO books (
            book_id, title, authors, categories, year, pages, popularity,
            average_rating, description, description_tr, cover_url, embedding
        )
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (
        book_id,
        meta["title"],
        meta["authors"],
        meta["categories"],
        meta["year"],
        meta["pages"],
        meta["popularity"],
        meta["average_rating"],  # ⭐ rating DB’ye kaydediliyor
        meta["description"],
        meta["description_tr"],
        meta["cover_url"],
        embedding
    ))

    conn.commit()


def link_book_author(book_id, person_id):
    cur.execute("""
        INSERT INTO books_people (book_id, person_id, role)
        VALUES (%s,%s,'Author')
        ON CONFLICT DO NOTHING
    """, (book_id, person_id))

    conn.commit()


CATEGORIES = [
    "fiction",
    "science",
    "history",
    "business",
    "technology",
    "psychology",
    "self-help",
    "philosophy",
    "romance",
    "fantasy",
    "horror",
    "science-fiction",
    "biography"
]

def import_books_category_based(total_per_category=100):

    for category in CATEGORIES:
        print(f"\n===== 📌 KATEGORİ: {category.upper()} =====")

        collected = 0
        start = 0
        per_request = 40

        while collected < total_per_category:
            url = (
                f"https://www.googleapis.com/books/v1/volumes?"
                f"q=subject:{category}"
                f"&orderBy=relevance"
                f"&startIndex={start}"
                f"&maxResults={per_request}"
                f"&key={GOOGLE_API_KEY}"
            )

            data = requests.get(url).json()
            items = data.get("items", [])

            if not items:
                print("⚠ Daha fazla sonuç yok.")
                break

            print(f"🔎 {len(items)} kitap bulundu (startIndex={start})")

            for item in items:
                book_id = item["id"]
                info = item.get("volumeInfo", {})

                meta = extract_book_metadata(info)
                embedding = generate_book_embedding(meta)
                author_info = extract_author_details(info)

                save_book_to_db(book_id, meta, embedding)

                person_id = save_author_to_people(meta["authors"], author_info)
                link_book_author(book_id, person_id)

                print(f"✅ Kaydedildi: {meta['title']}")

            collected += len(items)
            start += per_request

        print(f"📌 {category} → {collected} kitap eklendi")

    print("\n🎉 TÜM KATEGORİLERDEN KITAPLAR BAŞARIYLA TOPLANDI!")


if __name__ == "__main__":
    import_books_category_based(total_per_category=100)
