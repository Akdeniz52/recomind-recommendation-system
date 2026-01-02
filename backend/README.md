# RecoMind - İçerik Öneri Sistemi Backend API

## 📋 Proje Hakkında

RecoMind, film, dizi ve kitap içeriklerini keşfetmek, favorilere eklemek, değerlendirmek ve kişiselleştirilmiş öneriler almak için geliştirilmiş bir Django REST Framework tabanlı web API projesidir. Bu proje, bitirme ödevi kapsamında geliştirilmiş olup aktif olarak geliştirilmeye devam etmektedir.

## 🎯 Özellikler

- **Kullanıcı Yönetimi**: Kayıt, giriş, profil yönetimi, kendi yorumlarını görüntüleme
- **İçerik Keşfi**: Film, dizi ve kitap listeleme, detay görüntüleme
- **Filtreleme**: Tür/kategori bazlı içerik filtreleme
- **Favori Sistemi**: Film, dizi ve kitap favorilerine ekleme/çıkarma
- **Değerlendirme Sistemi**: İçeriklere 1-10 arası puan verme ve yorum yapma
- **Arama**: Film, dizi ve kitap arama özelliği
- **Arkadaşlık Sistemi**: Kullanıcı arama, arkadaşlık istekleri, arkadaş listesi
- **Kişiselleştirilmiş Öneriler**: Kullanıcıya özel film, dizi ve kitap önerileri
- **JWT Authentication**: Güvenli token tabanlı kimlik doğrulama

## 🛠️ Teknolojiler

- **Django 5.2.1** - Web framework
- **Django REST Framework** - RESTful API geliştirme
- **PostgreSQL** - Veritabanı
- **JWT (JSON Web Token)** - Kimlik doğrulama
- **Django CORS Headers** - Cross-origin resource sharing
- **scikit-learn** - Makine öğrenmesi (öneri sistemi için)
- **pgvector** - Vektör veritabanı desteği

## 📚 API Endpoints

### Kimlik Doğrulama
- `POST /register/` - Kullanıcı kaydı
- `POST /login/` - Kullanıcı girişi
- `POST /token/refresh/` - Token yenileme

### Profil
- `GET /profile/` - Profil bilgilerini getir
- `PATCH /profile/` - Profil bilgilerini güncelle
- `GET /profile/my-reviews/` - Kullanıcının puanları ve yorumları

### İçerikler (Film/Dizi)
- `GET /movies/` - Tüm filmleri listele (sayfalama destekler)
- `GET /movies/by-genre/?genre=Action&genre=Drama` - Tür bazlı film filtreleme
- `GET /tv/` - Tüm dizileri listele (sayfalama destekler)
- `GET /tv/by-genre/?genre=Comedy` - Tür bazlı dizi filtreleme
- `GET /contents/<tmdb_id>/` - İçerik detaylarını getir
- `GET /contents/<tmdb_id>/cast/` - Oyuncu/kadro bilgileri
- `GET /genres/?content_type=movie|tv` - Tür listesi
- `GET /search/?q=inception&content_type=movie` - İçerik arama

### Kitaplar
- `GET /books/` - Tüm kitapları listele (sayfalama destekler)
- `GET /books/by-category/?category=Fiction&category=Science Fiction` - Kategoriye göre kitap filtreleme
- `GET /books/categories/` - Kitap kategorileri listesi
- `GET /books/<book_id>/` - Kitap detayı
- `GET /books/<book_id>/authors/` - Yazar bilgileri

### Favoriler
- `GET /favorites/` - Kullanıcının film/dizi favorilerini listele
- `POST /favorites/` - Favorilere içerik ekle
- `DELETE /favorites/<content>/` - Favorilerden içerik çıkar
- `GET /contents/<tmdb_id>/is-favorite/` - İçeriğin favoride olup olmadığını kontrol et
- `GET /book-favorites/` - Kullanıcının kitap favorilerini listele
- `POST /book-favorites/` - Favorilere kitap ekle
- `DELETE /book-favorites/<book>/` - Favorilerden kitap çıkar
- `GET /books/<book_id>/is-favorite/` - Kitabın favoride olup olmadığını kontrol et

### Yorumlar ve Puanlar
- `GET /contents/<tmdb_id>/reviews/` - İçerik yorumlarını listele
- `POST /contents/<tmdb_id>/reviews/` - Yeni yorum ve puan ekle
- `PATCH /contents/<tmdb_id>/reviews/<pk>/` - Yorumu güncelle
- `DELETE /contents/<tmdb_id>/reviews/<pk>/` - Yorumu sil
- `GET /books/<book_id>/reviews/` - Kitap yorumlarını listele
- `POST /books/<book_id>/reviews/` - Kitap için yorum ve puan ekle
- `PATCH /books/<book_id>/reviews/<pk>/` - Kitap yorumunu güncelle
- `DELETE /books/<book_id>/reviews/<pk>/` - Kitap yorumunu sil

### Arkadaşlık
- `GET /friends/` - Arkadaş listesi
- `POST /friends/request/` - Arkadaşlık isteği gönderme
- `GET /friends/requests/` - Gelen arkadaşlık istekleri
- `PATCH /friends/requests/<pk>/accept/` - İstek kabul etme
- `PATCH /friends/requests/<pk>/reject/` - İstek reddetme
- `DELETE /friends/<pk>/` - Arkadaşlığı kaldırma
- `GET /users/search/?q=<query>` - Kullanıcı arama

### Öneriler
- `GET /recommendations/movies/?limit=30&genre=Action` - Film önerileri
- `GET /recommendations/tv/?limit=20&genre=Drama` - Dizi önerileri
- `GET /recommendations/books/?limit=30&genre=Fiction` - Kitap önerileri

## 🔐 Kimlik Doğrulama

API'yi kullanmak için JWT token gereklidir. Login endpoint'inden aldığınız `access` token'ı, isteklerinizde `Authorization` header'ında kullanın:

```
Authorization: Bearer <your_access_token>
```

Token süresi dolduğunda `refresh` token ile `/token/refresh/` endpoint'ini kullanarak yeni access token alabilirsiniz.

## 📦 Kurulum

### Gereksinimler
- Python 3.8+
- PostgreSQL 12+
- pip

### Adımlar

1. **Projeyi klonlayın:**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Sanal ortam oluşturun ve aktifleştirin:**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # Linux/Mac
   source venv/bin/activate
   ```

3. **Bağımlılıkları yükleyin:**
   ```bash
   pip install -r requirements.txt
   ```

4. **PostgreSQL veritabanını oluşturun ve `recomind/settings.py` dosyasındaki veritabanı ayarlarını güncelleyin:**
   ```python
   DATABASES = {
       'default': {
           'ENGINE': 'django.db.backends.postgresql',
           'NAME': 'your_database_name',
           'USER': 'your_username',
           'PASSWORD': 'your_password',
           'HOST': 'localhost',
           'PORT': '5432',
       }
   }
   ```

5. **Veritabanı migrasyonlarını çalıştırın:**
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   python manage.py createsuperuser
   ```

6. **Sunucuyu başlatın:**
   ```bash
   python manage.py runserver
   ```

API artık `http://localhost:8000/` adresinde çalışıyor olacaktır.

## 🏗️ Proje Yapısı

```
backend/
├── manage.py                 # Django yönetim scripti
├── requirements.txt          # Python bağımlılıkları
├── recomind/                # Django proje ayarları
│   ├── settings.py          # Proje ayarları
│   ├── urls.py              # Ana URL yapılandırması
│   ├── wsgi.py              # WSGI yapılandırması
│   └── asgi.py              # ASGI yapılandırması
└── reco_backend_app/        # Ana uygulama
    ├── models.py            # Veritabanı modelleri
    ├── views.py             # API view'ları
    ├── serializers.py       # DRF serializer'ları
    ├── urls.py              # API endpoint'leri
    ├── models_inspected.py  # İçerik modelleri (TMDB/Books)
    └── migrations/          # Veritabanı migrasyonları
```

## 📝 Notlar

- Bu proje bitirme ödevi kapsamında geliştirilmiştir
- Proje aktif olarak geliştirilmeye devam etmektedir
- Production ortamında kullanmadan önce güvenlik ayarlarını gözden geçirin
- CORS ayarları development için açıktır (`CORS_ALLOW_ALL_ORIGINS = True`)
- Secret key ve veritabanı bilgileri production'da environment variable olarak saklanmalıdır

---

**Geliştirme Tarihi**: Kasım 2025  
**Versiyon**: 0.1.0 (Beta)  
**Durum**: 🔄 Aktif Geliştirme Aşamasında  
**Proje Tipi**: Bitirme Ödevi
