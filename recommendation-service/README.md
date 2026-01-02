# Recommendation Service

<div align="center">

![FastAPI](https://img.shields.io/badge/FastAPI-0.124+-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.8+-3776AB?logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-316192?logo=postgresql&logoColor=white)


**Gelişmiş makine öğrenmesi tabanlı içerik öneri servisi**

[Özellikler](#-özellikler) • [Kurulum](#-kurulum) • [API Dokümantasyonu](#-api-dokümantasyonu) • [Algoritma](#-algoritma) • [Geliştirme](#-geliştirme)

</div>

---

## 🎯 Hakkında

Recommendation Service, film, dizi ve kitap için kişiselleştirilmiş öneriler sunan yüksek performanslı bir REST API servisidir. Cosine similarity, K-means clustering ve collaborative filtering gibi gelişmiş makine öğrenmesi tekniklerini kullanarak kullanıcı tercihlerine göre içerik önerir.

## ✨ Özellikler

### 🎬 İçerik Türleri
- **Film Önerileri**: TMDB veritabanından film önerileri
- **Dizi Önerileri**: TV şovları için özelleştirilmiş öneriler
- **Kitap Önerileri**: Kategorize edilmiş kitap önerileri

### 🤖 Makine Öğrenmesi Teknikleri
- **Cosine Similarity**: İçerik benzerliği hesaplama.
- **K-means Clustering**: Kullanıcı tercih kümeleri.
- **Collaborative Filtering**: Kullanıcı bazlı filtreleme.
- **Content-based Filtering**: İçerik özelliklerine dayalı öneriler.
- **Vector Embeddings**: pgvector ile vektör benzerliği.

### 🎨 Gelişmiş Özellikler
- Genre bazlı filtreleme
- Cold-start problemi çözümü
- Çeşitlilik (diversity) optimizasyonu
- Kullanıcı profil ağırlıklı skorlama
- Animation içerikleri için özel faktörler

## 🛠️ Teknolojiler

- **Framework**: FastAPI 0.124+
- **Dil**: Python 3.8+
- **Veritabanı**: PostgreSQL (pgvector extension)
- **ML Kütüphaneleri**: 
  - scikit-learn 1.8.0
  - NumPy 2.3.5
  - SciPy 1.16.3
- **Veritabanı Bağlantısı**: psycopg2-binary, pgvector
- **Sunucu**: Uvicorn

## 📋 Gereksinimler

- Python 3.8 veya üzeri
- PostgreSQL 13+ (pgvector extension ile)
- pip (Python paket yöneticisi)

## 🚀 Kurulum

### 1. Projeyi Klonlayın

```bash
git clone <repository-url>
cd recommendation-service
```

### 2. Sanal Ortam Oluşturun

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Bağımlılıkları Yükleyin

```bash
pip install -r requirements.txt
```

### 4. PostgreSQL ve pgvector Kurulumu

PostgreSQL veritabanınızda pgvector extension'ını etkinleştirin:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 5. Ortam Değişkenlerini Yapılandırın

Proje kök dizininde `.env` dosyası oluşturun:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
```

### 6. Servisi Başlatın

```bash
# Geliştirme modu
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001

# Production modu
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

Servis `http://localhost:8001` adresinde çalışacaktır.

## 📖 API Dokümantasyonu

Servis başlatıldıktan sonra interaktif API dokümantasyonuna erişebilirsiniz:

- **Swagger UI**: `http://localhost:8001/docs`
- **ReDoc**: `http://localhost:8001/redoc`

### Endpoint'ler

#### Film Önerileri

```http
POST /recommend/movies
Content-Type: application/json
Authorization: Bearer <token>

{
  "genre": "Action",  # Opsiyonel
  "limit": 30
}
```

**Yanıt:**
```json
[
  {
    "tmdb_id": 12345,
    "title": "Movie Title",
    "score": 0.85
  }
]
```

#### Dizi Önerileri

```http
POST /recommend/tv
Content-Type: application/json
Authorization: Bearer <token>

{
  "genre": "Comedy",  # Opsiyonel
  "limit": 20
}
```

#### Kitap Önerileri

```http
POST /recommend/books
Content-Type: application/json
Authorization: Bearer <token>

{
  "genre": "Fiction",  # Opsiyonel
  "limit": 30
}
```

### Kimlik Doğrulama

Tüm endpoint'ler JWT token tabanlı kimlik doğrulama gerektirir. Token'ı `Authorization` header'ında gönderin:

```http
Authorization: Bearer <your_jwt_token>
```

## 🧠 Algoritma

### Öneri Algoritması

Öneri sistemi aşağıdaki adımları takip eder:

1. **Kullanıcı Profili Analizi**
   - Kullanıcının puan verdiği içerikler
   - Genre tercihleri
   - Rating ağırlıkları

2. **User Vector Hesaplama**
   - Kullanıcının beğendiği içeriklerin embedding'lerinin ağırlıklı ortalaması
   - Rating değerlerine göre ağırlıklandırma

3. **K-means Clustering**
   - Kullanıcı tercihlerini kümelere ayırma
   - Cluster merkezlerine göre benzerlik hesaplama

4. **Skorlama**
   - **Content Score (α=0.55)**: Cosine similarity ve cluster benzerliği
   - **Rating Score (β=0.35)**: İçeriğin genel puanı
   - **Collaborative Score (γ=0.10)**: Diğer kullanıcıların ortalaması

5. **Çeşitlilik Optimizasyonu**
   - Genre çeşitliliği için penalty faktörü
   - Animation içerikleri için özel faktörler
   - Genre ağırlıklandırma

### Cold-Start Problemi

Yeni kullanıcılar için:
- Genre seçilmişse: O genre'deki en popüler içerikler
- Genre seçilmemişse: Genel olarak en popüler içerikler

## 🏗️ Proje Yapısı

```
app/
├── main.py                    # FastAPI uygulama giriş noktası
├── database.py                # Veritabanı bağlantı yönetimi
├── auth/
│   └── dependencies.py        # JWT kimlik doğrulama
├── models/                    # Pydantic modelleri
│   ├── movie_models.py
│   ├── tv_models.py
│   └── book_models.py
├── routers/                   # API route'ları
│   ├── movie_router.py
│   ├── tv_router.py
│   └── book_router.py
└── recommenders/              # Öneri algoritmaları
    ├── movie_recommender.py
    ├── tv_recommender.py
    └── book_recommender.py
```







